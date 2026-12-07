package com.school.attendance;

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
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AttendanceService {

    private static final Set<String> VALID_STATUSES = Set.of("PRESENT", "ABSENT", "NOT_MARKED");
    private static final Pattern CLASS_NUMBER_PATTERN =
            Pattern.compile("^(?:class\\s*)?(\\d+)(?:st|nd|rd|th)?$", Pattern.CASE_INSENSITIVE);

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
    public List<StudentAttendanceDto> getClassAttendance(String className, LocalDate date) {
        String normalizedTarget = normalizeClassName(className);
        if (normalizedTarget.isEmpty()) {
            throw new IllegalArgumentException("Class name is required.");
        }

        LocalDate targetDate = date != null ? date : LocalDate.now();

        List<Student> classStudents = studentRepository.findAll().stream()
                .filter(student -> normalizeClassName(student.getStudentClass()).equals(normalizedTarget))
                .sorted(Comparator
                        .comparing(AttendanceService::resolveRollNo, String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(Student::getId))
                .toList();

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
    public int saveAttendance(SaveAttendanceRequest request, String authenticatedUsername) {
        LocalDate attendanceDate = request.getAttendanceDate();
        Teacher marker = resolveMarker(request.getMarkedBy(), authenticatedUsername);

        int savedCount = 0;
        for (AttendanceRecordRequest record : request.getRecords()) {
            String normalizedStatus = normalizeStatus(record.getStatus());

            Student student = studentRepository.findById(record.getStudentId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Student not found with ID: " + record.getStudentId()));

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
    public List<AttendanceHistoryDto> getStudentAttendanceHistory(Long studentId) {
        if (!studentRepository.existsById(studentId)) {
            throw new ResourceNotFoundException("Student not found with ID: " + studentId);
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
    public MonthlyAttendanceReportDto getMonthlyAttendanceReport(String className, String month) {
        String normalizedTarget = normalizeClassName(className);
        if (normalizedTarget.isEmpty()) {
            throw new IllegalArgumentException("Class name is required.");
        }

        YearMonth yearMonth;
        try {
            yearMonth = YearMonth.parse(month != null ? month.trim() : "");
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("Valid month in YYYY-MM format is required.");
        }

        List<Student> classStudents = studentRepository.findAll().stream()
                .filter(student -> normalizeClassName(student.getStudentClass()).equals(normalizedTarget))
                .sorted(Comparator
                        .comparing(AttendanceService::resolveRollNo, String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(Student::getId))
                .toList();

        MonthlyAttendanceReportDto report = new MonthlyAttendanceReportDto();
        report.setClassName(className.trim());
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

        List<Attendance> monthRecords = attendanceRepository
                .findByStudentIdInAndAttendanceDateBetween(studentIds, startDate, endDate)
                .stream()
                .filter(a -> "PRESENT".equals(a.getStatus()) || "ABSENT".equals(a.getStatus()))
                .toList();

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
                    int workingDays = studentPresent + studentAbsent;
                    double percentage = workingDays == 0
                            ? 0.0
                            : Math.round((studentPresent * 10000.0) / workingDays) / 100.0;

                    MonthlyStudentReportDto studentDto = new MonthlyStudentReportDto();
                    studentDto.setStudentId(student.getId());
                    studentDto.setRollNo(resolveRollNo(student));
                    studentDto.setStudentName(buildFullName(student));
                    studentDto.setClassName(student.getStudentClass() != null ? student.getStudentClass() : "");
                    studentDto.setTotalWorkingDays(workingDays);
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

    private Teacher resolveMarker(Long markedById, String authenticatedUsername) {
        if (markedById != null) {
            return teacherRepository.findById(markedById).orElse(null);
        }
        if (authenticatedUsername != null && !authenticatedUsername.isBlank()) {
            return teacherRepository.findByEmployeeCode(authenticatedUsername.trim()).orElse(null);
        }
        return null;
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

    private static String resolveRollNo(Student student) {
        if (student.getIdCardNumber() != null && !student.getIdCardNumber().isBlank()) {
            return student.getIdCardNumber().trim();
        }
        return String.valueOf(student.getId());
    }

    private static String buildFullName(Student student) {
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

    static String normalizeClassName(String value) {
        if (value == null) {
            return "";
        }
        String trimmed = value.trim();
        if (trimmed.isEmpty()) {
            return "";
        }
        Matcher matcher = CLASS_NUMBER_PATTERN.matcher(trimmed);
        if (matcher.matches()) {
            return matcher.group(1);
        }
        return trimmed.toLowerCase(Locale.ROOT);
    }
}
