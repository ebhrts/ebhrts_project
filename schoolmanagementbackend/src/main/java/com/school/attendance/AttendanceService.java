package com.school.attendance;

import com.school.attendance.dto.AssignedClassResponse;
import com.school.attendance.dto.AttendanceHistoryDto;
import com.school.attendance.dto.AttendanceRecordRequest;
import com.school.attendance.dto.MonthlyAttendanceReportDto;
import com.school.attendance.dto.MonthlyStudentReportDto;
import com.school.attendance.dto.SaveAttendanceRequest;
import com.school.attendance.dto.StudentAttendanceDto;
import com.school.common.exception.ResourceNotFoundException;
import com.school.student.Student;
import com.school.student.StudentRepository;
import com.school.teacher.Teacher;
import com.school.teacher.TeacherRepository;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AttendanceService {

    private static final Set<String> VALID_STATUSES = Set.of("PRESENT", "ABSENT", "NOT_MARKED");
    private static final Pattern CLASS_NUMBER_PATTERN =
            Pattern.compile("^(?:class\\s*)?(\\d+)(?:st|nd|rd|th)?(?:\\s*-?\\s*([a-z]))?$", Pattern.CASE_INSENSITIVE);
    static final String NO_ASSIGNED_CLASS_MSG =
            "No class has been assigned to your account. Please contact the administrator.";

    private final AttendanceRepository attendanceRepository;
    private final StudentRepository studentRepository;
    private final TeacherRepository teacherRepository;

    public AttendanceService(
            AttendanceRepository attendanceRepository,
            StudentRepository studentRepository,
            TeacherRepository teacherRepository) {
        this.attendanceRepository = attendanceRepository;
        this.studentRepository = studentRepository;
        this.teacherRepository = teacherRepository;
    }

    @Transactional(readOnly = true)
    public AssignedClassResponse getTeacherAssignedClass(Authentication authentication) {
        Teacher teacher = resolveAuthenticatedTeacher(authentication);
        String assignedClass = teacher.getClassTeacherFor() != null ? teacher.getClassTeacherFor().trim() : "";
        AssignedClassResponse response = new AssignedClassResponse();
        response.setTeacherId(teacher.getId());
        response.setTeacherName(teacher.getFullName());
        response.setAssignedClass(assignedClass);
        response.setHasAssignedClass(!assignedClass.isEmpty());
        response.setMessage(assignedClass.isEmpty() ? NO_ASSIGNED_CLASS_MSG : "Assigned class loaded.");
        return response;
    }

    @Transactional(readOnly = true)
    public List<StudentAttendanceDto> getClassAttendance(
            String className,
            LocalDate date,
            Authentication authentication) {
        String effectiveClass = resolveAuthorizedClass(className, authentication);
        LocalDate targetDate = date != null ? date : LocalDate.now();

        List<Student> classStudents = findStudentsByClass(effectiveClass);
        if (classStudents.isEmpty()) {
            return List.of();
        }

        List<Long> studentIds = classStudents.stream()
                .map(Student::getId)
                .toList();

        Map<Long, Attendance> dateAttendanceByStudentId = attendanceRepository
                .findByStudentIdInAndAttendanceDate(studentIds, targetDate)
                .stream()
                .collect(Collectors.toMap(a -> a.getStudent().getId(), Function.identity(), (a, b) -> a));

        Map<Long, List<Attendance>> allAttendanceByStudentId = attendanceRepository
                .findByStudentIdIn(studentIds)
                .stream()
                .collect(Collectors.groupingBy(a -> a.getStudent().getId()));

        return classStudents.stream()
                .map(student -> toStudentAttendanceDto(
                        student,
                        targetDate,
                        dateAttendanceByStudentId.get(student.getId()),
                        allAttendanceByStudentId.getOrDefault(student.getId(), List.of())))
                .toList();
    }

    @Transactional
    public int saveAttendance(SaveAttendanceRequest request, Authentication authentication) {
        if (hasRole(authentication, "STUDENT")) {
            throw new AttendanceForbiddenException("Students are not authorized to mark or modify attendance.");
        }

        LocalDate attendanceDate = request.getAttendanceDate();
        Teacher marker = null;
        String assignedClass = null;

        if (hasRole(authentication, "TEACHER")) {
            marker = resolveAuthenticatedTeacher(authentication);
            assignedClass = requireAssignedClass(marker);
        } else if (hasRole(authentication, "ADMIN")) {
            marker = resolveMarkerForAdmin(request.getMarkedBy(), authentication);
        } else {
            throw new AttendanceForbiddenException("You are not authorized to save attendance.");
        }

        List<Student> resolvedStudents = new java.util.ArrayList<>(request.getRecords().size());
        for (AttendanceRecordRequest record : request.getRecords()) {
            Student student = studentRepository.findById(record.getStudentId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Student not found with ID: " + record.getStudentId()));
            if (assignedClass != null && !classesMatch(student.getStudentClass(), assignedClass)) {
                throw new AttendanceForbiddenException(
                        "Access denied: Student " + buildFullName(student)
                                + " does not belong to your assigned class (" + assignedClass + ").");
            }
            resolvedStudents.add(student);
        }

        int savedCount = 0;
        for (int i = 0; i < request.getRecords().size(); i++) {
            AttendanceRecordRequest record = request.getRecords().get(i);
            Student student = resolvedStudents.get(i);
            String normalizedStatus = normalizeStatus(record.getStatus());

            Attendance attendance = attendanceRepository
                    .findByStudentIdAndAttendanceDate(student.getId(), attendanceDate)
                    .orElseGet(Attendance::new);

            attendance.setStudent(student);
            attendance.setAttendanceDate(attendanceDate);
            attendance.setStatus(normalizedStatus);
            if (marker != null) {
                attendance.setMarkedBy(marker);
            }

            attendanceRepository.save(attendance);
            savedCount++;
        }

        return savedCount;
    }

    @Transactional(readOnly = true)
    public List<AttendanceHistoryDto> getStudentAttendanceHistory(
            Long studentId,
            Authentication authentication) {
        Student targetStudent = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + studentId));

        if (hasRole(authentication, "STUDENT")) {
            Student currentStudent = resolveAuthenticatedStudent(authentication);
            if (!currentStudent.getId().equals(studentId)) {
                throw new AttendanceForbiddenException(
                        "Access denied: You can only view your own attendance records.");
            }
        } else if (hasRole(authentication, "TEACHER")) {
            Teacher teacher = resolveAuthenticatedTeacher(authentication);
            String assignedClass = requireAssignedClass(teacher);
            if (!classesMatch(targetStudent.getStudentClass(), assignedClass)) {
                throw new AttendanceForbiddenException(
                        "Access denied: You can only view attendance for your assigned class ("
                                + assignedClass + ").");
            }
        } else if (!hasRole(authentication, "ADMIN")) {
            throw new AttendanceForbiddenException("You are not authorized to view this attendance history.");
        }

        return attendanceRepository.findByStudentIdOrderByAttendanceDateDesc(studentId).stream()
                .filter(a -> "PRESENT".equals(a.getStatus()) || "ABSENT".equals(a.getStatus()))
                .map(a -> new AttendanceHistoryDto(
                        a.getId(),
                        a.getStudent().getId(),
                        a.getAttendanceDate().toString(),
                        a.getStatus(),
                        a.getMarkedBy() != null ? a.getMarkedBy().getId() : null))
                .toList();
    }

    @Transactional(readOnly = true)
    public MonthlyAttendanceReportDto getMonthlyAttendanceReport(
            String className,
            String month,
            Integer year,
            Authentication authentication) {
        String effectiveClass = resolveAuthorizedClass(className, authentication);
        YearMonth yearMonth = parseYearMonth(month, year);

        List<Student> classStudents = findStudentsByClass(effectiveClass);

        MonthlyAttendanceReportDto report = new MonthlyAttendanceReportDto();
        report.setClassName(effectiveClass);
        report.setMonth(yearMonth.toString());
        report.setTotalStudents(classStudents.size());

        if (classStudents.isEmpty()) {
            report.setTotalSchoolDays(0);
            report.setPresentRecords(0);
            report.setAbsentRecords(0);
            report.setAverageAttendance(0.0);
            report.setStudents(List.of());
            return report;
        }

        List<Long> studentIds = classStudents.stream()
                .map(Student::getId)
                .toList();

        LocalDate startDate = yearMonth.atDay(1);
        LocalDate endDate = yearMonth.atEndOfMonth();

        // Deduplicate by (studentId, attendanceDate) so totals can never be inflated
        Map<String, Attendance> uniqueRecords = new LinkedHashMap<>();
        for (Attendance record : attendanceRepository.findByStudentIdInAndAttendanceDateBetween(
                studentIds, startDate, endDate)) {
            if (!"PRESENT".equals(record.getStatus()) && !"ABSENT".equals(record.getStatus())) {
                continue;
            }
            String key = record.getStudent().getId() + "|" + record.getAttendanceDate();
            uniqueRecords.putIfAbsent(key, record);
        }

        List<Attendance> monthRecords = List.copyOf(uniqueRecords.values());
        Map<Long, List<Attendance>> recordsByStudentId = monthRecords.stream()
                .collect(Collectors.groupingBy(a -> a.getStudent().getId()));

        int presentCount = 0;
        int absentCount = 0;
        for (Attendance record : monthRecords) {
            if ("PRESENT".equals(record.getStatus())) {
                presentCount++;
            } else if ("ABSENT".equals(record.getStatus())) {
                absentCount++;
            }
        }

        int totalSchoolDays = (int) monthRecords.stream()
                .map(Attendance::getAttendanceDate)
                .distinct()
                .count();

        int totalMarked = presentCount + absentCount;
        double averageAttendance = totalMarked == 0
                ? 0.0
                : Math.round((presentCount * 10000.0) / totalMarked) / 100.0;

        List<MonthlyStudentReportDto> studentReports = classStudents.stream()
                .map(student -> {
                    List<Attendance> studentRecords =
                            recordsByStudentId.getOrDefault(student.getId(), List.of());
                    int studentPresent = 0;
                    int studentAbsent = 0;
                    for (Attendance record : studentRecords) {
                        if ("PRESENT".equals(record.getStatus())) {
                            studentPresent++;
                        } else if ("ABSENT".equals(record.getStatus())) {
                            studentAbsent++;
                        }
                    }
                    int markedDays = studentPresent + studentAbsent;
                    double percentage = markedDays == 0
                            ? 0.0
                            : Math.round((studentPresent * 10000.0) / markedDays) / 100.0;

                    MonthlyStudentReportDto studentDto = new MonthlyStudentReportDto();
                    studentDto.setStudentId(student.getId());
                    studentDto.setRollNo(resolveRollNo(student));
                    studentDto.setStudentName(buildFullName(student));
                    studentDto.setClassName(student.getStudentClass() != null ? student.getStudentClass() : "");
                    studentDto.setTotalWorkingDays(markedDays);
                    studentDto.setPresentDays(studentPresent);
                    studentDto.setAbsentDays(studentAbsent);
                    studentDto.setAttendancePercentage(percentage);
                    return studentDto;
                })
                .toList();

        report.setTotalSchoolDays(totalSchoolDays);
        report.setPresentRecords(presentCount);
        report.setAbsentRecords(absentCount);
        report.setAverageAttendance(averageAttendance);
        report.setStudents(studentReports);
        return report;
    }

    String resolveAuthorizedClass(String requestedClass, Authentication authentication) {
        if (hasRole(authentication, "TEACHER")) {
            Teacher teacher = resolveAuthenticatedTeacher(authentication);
            String assignedClass = requireAssignedClass(teacher);
            if (requestedClass != null && !requestedClass.isBlank()
                    && !classesMatch(requestedClass, assignedClass)) {
                throw new AttendanceForbiddenException(
                        "Access denied: You are only authorized to access attendance for " + assignedClass + ".");
            }
            return assignedClass;
        }
        if (hasRole(authentication, "ADMIN")) {
            String normalizedTarget = normalizeClassName(requestedClass);
            if (normalizedTarget.isEmpty()) {
                throw new IllegalArgumentException("Class name is required.");
            }
            return requestedClass.trim();
        }
        throw new AttendanceForbiddenException("You are not authorized to access class attendance.");
    }

    Teacher resolveAuthenticatedTeacher(Authentication authentication) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            throw new AttendanceForbiddenException("Authenticated teacher credentials are required.");
        }
        String identifier = authentication.getName().trim();
        return teacherRepository.findByEmployeeCodeIgnoreCase(identifier)
                .filter(t -> Boolean.TRUE.equals(t.getActive()))
                .or(() -> teacherRepository.findByEmailIgnoreCase(identifier)
                        .filter(t -> Boolean.TRUE.equals(t.getActive())))
                .orElseThrow(() -> new AttendanceForbiddenException(
                        "Authenticated teacher profile not found or inactive."));
    }

    String requireAssignedClass(Teacher teacher) {
        String assigned = teacher.getClassTeacherFor() != null ? teacher.getClassTeacherFor().trim() : "";
        if (assigned.isEmpty()) {
            throw new AttendanceForbiddenException(NO_ASSIGNED_CLASS_MSG);
        }
        return assigned;
    }

    Student resolveAuthenticatedStudent(Authentication authentication) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            throw new AttendanceForbiddenException("Authenticated student credentials are required.");
        }
        String identifier = authentication.getName().trim();
        return studentRepository.findByIdCardNumber(identifier)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Authenticated student record not found for ID: " + identifier));
    }

    List<Student> findStudentsByClass(String className) {
        return studentRepository.findAll().stream()
                .filter(student -> classesMatch(student.getStudentClass(), className))
                .sorted(Comparator
                        .comparing(AttendanceService::resolveRollNo, String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(Student::getId))
                .toList();
    }

    static boolean hasRole(Authentication authentication, String role) {
        if (authentication == null || authentication.getAuthorities() == null) {
            return false;
        }
        String expected = "ROLE_" + role.toUpperCase(Locale.ROOT);
        return authentication.getAuthorities().stream()
                .anyMatch(a -> expected.equalsIgnoreCase(a.getAuthority()));
    }

    private Teacher resolveMarkerForAdmin(Long markedById, Authentication authentication) {
        if (markedById != null) {
            return teacherRepository.findById(markedById).orElse(null);
        }
        if (authentication != null && authentication.getName() != null && !authentication.getName().isBlank()) {
            return teacherRepository.findByEmployeeCodeIgnoreCase(authentication.getName().trim()).orElse(null);
        }
        return null;
    }

    private YearMonth parseYearMonth(String month, Integer year) {
        String trimmedMonth = month != null ? month.trim() : "";
        if (year != null && !trimmedMonth.isEmpty() && trimmedMonth.matches("\\d{1,2}")) {
            int monthNum = Integer.parseInt(trimmedMonth);
            if (monthNum < 1 || monthNum > 12 || year < 1900 || year > 2100) {
                throw new IllegalArgumentException("Valid month (1-12) and year are required.");
            }
            return YearMonth.of(year, monthNum);
        }
        try {
            return YearMonth.parse(trimmedMonth);
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("Valid month in YYYY-MM format is required.");
        }
    }

    private StudentAttendanceDto toStudentAttendanceDto(
            Student student,
            LocalDate date,
            Attendance dateRecord,
            List<Attendance> history) {
        int presentDays = 0;
        int absentDays = 0;
        for (Attendance record : history) {
            if ("PRESENT".equals(record.getStatus())) {
                presentDays++;
            } else if ("ABSENT".equals(record.getStatus())) {
                absentDays++;
            }
        }
        int workingDays = presentDays + absentDays;
        double percentage = workingDays == 0
                ? 0.0
                : Math.round((presentDays * 10000.0) / workingDays) / 100.0;

        StudentAttendanceDto dto = new StudentAttendanceDto();
        dto.setId(student.getId());
        dto.setStudentId(student.getId());
        dto.setRollNo(resolveRollNo(student));
        dto.setStudentName(buildFullName(student));
        dto.setClassName(student.getStudentClass() != null ? student.getStudentClass() : "");
        dto.setAttendanceDate(date.toString());
        dto.setStatus(dateRecord != null ? dateRecord.getStatus() : "NOT_MARKED");
        dto.setAttendancePercentage(percentage);
        dto.setTotalWorkingDays(workingDays);
        dto.setPresentDays(presentDays);
        return dto;
    }

    static String resolveRollNo(Student student) {
        if (student.getIdCardNumber() != null && !student.getIdCardNumber().isBlank()) {
            return student.getIdCardNumber().trim();
        }
        return String.valueOf(student.getId());
    }

    static String buildFullName(Student student) {
        String first = student.getFirstName() != null ? student.getFirstName().trim() : "";
        String last = student.getLastName() != null ? student.getLastName().trim() : "";
        return (first + " " + last).trim();
    }

    private static String normalizeStatus(String status) {
        if (status == null) {
            throw new IllegalArgumentException("Attendance status is required.");
        }
        String normalized = status.trim().toUpperCase(Locale.ROOT);
        if (!VALID_STATUSES.contains(normalized)) {
            throw new IllegalArgumentException("Invalid attendance status: " + status);
        }
        return normalized;
    }

    static boolean classesMatch(String classA, String classB) {
        if (classA == null || classA.isBlank() || classB == null || classB.isBlank()) {
            return false;
        }
        String normA = classA.trim().replaceAll("\\s+", " ");
        String normB = classB.trim().replaceAll("\\s+", " ");

        Matcher matcherA = CLASS_NUMBER_PATTERN.matcher(normA);
        Matcher matcherB = CLASS_NUMBER_PATTERN.matcher(normB);
        if (matcherA.matches() && matcherB.matches()) {
            String gradeA = matcherA.group(1);
            String gradeB = matcherB.group(1);
            if (!gradeA.equals(gradeB)) {
                return false;
            }
            String suffixA = matcherA.group(2);
            String suffixB = matcherB.group(2);
            if (suffixA != null && suffixB != null) {
                return suffixA.equalsIgnoreCase(suffixB);
            }
            return true;
        }

        return normA.equalsIgnoreCase(normB);
    }

    static String normalizeClassName(String value) {
        if (value == null) {
            return "";
        }
        String trimmed = value.trim().replaceAll("\\s+", " ");
        if (trimmed.isEmpty()) {
            return "";
        }
        Matcher matcher = CLASS_NUMBER_PATTERN.matcher(trimmed);
        if (matcher.matches()) {
            String grade = matcher.group(1);
            String suffix = matcher.group(2);
            return suffix != null ? grade + suffix.toLowerCase(Locale.ROOT) : grade;
        }
        return trimmed.toLowerCase(Locale.ROOT);
    }
}
