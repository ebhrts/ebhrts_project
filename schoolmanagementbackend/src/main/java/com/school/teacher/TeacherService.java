package com.school.teacher;

import com.school.admission.Admission;
import com.school.admission.AdmissionRepository;
import com.school.auth.User;
import com.school.auth.UserRepository;
import com.school.common.exception.ResourceNotFoundException;
import com.school.student.Student;
import com.school.student.StudentRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import com.school.teacher.dto.TeacherResponseDto;
import com.school.teacher.dto.TeacherSummaryDto;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TeacherService {

    private final TeacherRepository teacherRepository;
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final PasswordEncoder passwordEncoder;
    private final ClassRepresentativeRepository classRepresentativeRepository;
    private final AdmissionRepository admissionRepository;
    private final JdbcTemplate jdbcTemplate;

    public TeacherService(
            TeacherRepository teacherRepository,
            UserRepository userRepository,
            StudentRepository studentRepository,
            PasswordEncoder passwordEncoder) {
        this(teacherRepository, userRepository, studentRepository, passwordEncoder, null, null, null);
    }

    @Autowired
    public TeacherService(
            TeacherRepository teacherRepository,
            UserRepository userRepository,
            StudentRepository studentRepository,
            PasswordEncoder passwordEncoder,
            ObjectProvider<ClassRepresentativeRepository> classRepresentativeRepositoryProvider,
            ObjectProvider<AdmissionRepository> admissionRepositoryProvider,
            ObjectProvider<JdbcTemplate> jdbcTemplateProvider) {
        this.teacherRepository = teacherRepository;
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.passwordEncoder = passwordEncoder;
        this.classRepresentativeRepository = classRepresentativeRepositoryProvider != null
                ? classRepresentativeRepositoryProvider.getIfAvailable()
                : null;
        this.admissionRepository = admissionRepositoryProvider != null
                ? admissionRepositoryProvider.getIfAvailable()
                : null;
        this.jdbcTemplate = jdbcTemplateProvider != null
                ? jdbcTemplateProvider.getIfAvailable()
                : null;
    }

    @Transactional
    public Teacher createTeacher(Teacher teacher) {
        String employeeCode = teacher.getEmployeeCode() != null ? teacher.getEmployeeCode().trim() : "";
        String email = teacher.getEmail() != null ? teacher.getEmail().trim() : "";
        teacher.setEmployeeCode(employeeCode);
        teacher.setEmail(email);
        teacher.setActive(true);

        if (teacherRepository.existsByEmployeeCodeIgnoreCase(employeeCode)) {
            throw new IllegalArgumentException("A teacher with this employee code already exists");
        }
        if (teacherRepository.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException("A teacher with this email already exists");
        }

        if (teacher.getPassword() != null && !teacher.getPassword().isBlank()) {
            Optional<User> existingUser = userRepository.findByUsername(employeeCode);
            if (existingUser.isPresent()) {
                throw new IllegalArgumentException("A login account with this employee code already exists");
            }
            User user = new User();
            user.setUsername(employeeCode);
            user.setFullName(teacher.getFullName());
            user.setEmail(email);
            user.setPhone(teacher.getPhone());
            user.setRole("TEACHER");
            user.setPasswordHash(passwordEncoder.encode(teacher.getPassword()));
            User savedUser = userRepository.save(user);
            teacher.setUserId(savedUser.getId());
        }

        return teacherRepository.save(teacher);
    }

    @Transactional(readOnly = true)
    public Page<TeacherSummaryDto> getTeachersPage(int page, int size, String search, Boolean classTeacherOnly) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.max(size, 1), Sort.by(Sort.Direction.ASC, "id"));
        return teacherRepository.findFiltered(search, classTeacherOnly, pageable)
                .map(this::toSummaryDto);
    }

    @Transactional(readOnly = true)
    public TeacherResponseDto getTeacherResponseById(Long id) {
        return toResponseDto(getTeacherById(id));
    }

    private TeacherSummaryDto toSummaryDto(Teacher teacher) {
        TeacherSummaryDto dto = new TeacherSummaryDto();
        dto.setId(teacher.getId());
        dto.setEmployeeCode(teacher.getEmployeeCode());
        dto.setFullName(teacher.getFullName());
        dto.setSubjects(teacher.getSubjects());
        dto.setClassTeacherFor(teacher.getClassTeacherFor());
        dto.setPhone(teacher.getPhone());
        return dto;
    }

    private TeacherResponseDto toResponseDto(Teacher teacher) {
        TeacherResponseDto dto = new TeacherResponseDto();
        dto.setId(teacher.getId());
        dto.setEmployeeCode(teacher.getEmployeeCode());
        dto.setFullName(teacher.getFullName());
        dto.setEmail(teacher.getEmail());
        dto.setPhone(teacher.getPhone());
        dto.setQualification(teacher.getQualification());
        dto.setSubjects(teacher.getSubjects());
        dto.setClassTeacherFor(teacher.getClassTeacherFor());
        dto.setActive(teacher.getActive());
        return dto;
    }

    @Transactional(readOnly = true)
    public List<Teacher> getAllTeachers() {
        return teacherRepository.findByActiveTrueOrderByIdAsc();
    }

    @Transactional(readOnly = true)
    public Teacher getTeacherById(Long id) {
        return teacherRepository.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Teacher not found with id: " + id));
    }

    /**
     * Resolves the currently logged-in teacher strictly from the authenticated username
     * (matching employee_code, linked users.id, or email) without falling back to unrelated rows.
     */
    @Transactional(readOnly = true)
    public Teacher getTeacherByEmployeeCode(String employeeCode) {
        if (employeeCode == null || employeeCode.isBlank()) {
            return null;
        }
        String trimmed = employeeCode.trim();

        Optional<Teacher> byCode = teacherRepository.findByEmployeeCodeIgnoreCase(trimmed);
        if (byCode.isPresent()) {
            Teacher teacher = byCode.get();
            return Boolean.TRUE.equals(teacher.getActive()) ? teacher : null;
        }

        Optional<User> userOpt = userRepository.findByUsername(trimmed);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            Optional<Teacher> byUserId = teacherRepository.findByUserId(user.getId());
            if (byUserId.isPresent()) {
                Teacher teacher = byUserId.get();
                return Boolean.TRUE.equals(teacher.getActive()) ? teacher : null;
            }
            if (user.getEmail() != null && !user.getEmail().isBlank()) {
                Optional<Teacher> byUserEmail = teacherRepository.findByEmailIgnoreCase(user.getEmail().trim());
                if (byUserEmail.isPresent()) {
                    Teacher teacher = byUserEmail.get();
                    return Boolean.TRUE.equals(teacher.getActive()) ? teacher : null;
                }
            }
        }

        if (trimmed.contains("@")) {
            return teacherRepository.findByEmailIgnoreCase(trimmed)
                    .filter(teacher -> Boolean.TRUE.equals(teacher.getActive()))
                    .orElse(null);
        }

        return null;
    }

    @Transactional(readOnly = true)
    public ClassStudentsResponse getClassStudentsForTeacher(String username) {
        Teacher teacher = getTeacherByEmployeeCode(username);
        if (teacher == null) {
            return null;
        }
        String assignedClass = teacher.getClassTeacherFor() != null ? teacher.getClassTeacherFor().trim() : "";
        if (assignedClass.isEmpty()) {
            return new ClassStudentsResponse("", List.of(), List.of());
        }

        List<Student> matchedStudents = studentRepository.findAll().stream()
                .filter(student -> matchesAssignedClass(student.getStudentClass(), assignedClass))
                .sorted(Comparator
                        .comparing((Student s) -> s.getFirstName() != null ? s.getFirstName().toLowerCase() : "")
                        .thenComparing(s -> s.getLastName() != null ? s.getLastName().toLowerCase() : "")
                        .thenComparing(s -> s.getId() != null ? s.getId() : 0L))
                .toList();

        List<Long> studentIds = matchedStudents.stream()
                .map(Student::getId)
                .filter(Objects::nonNull)
                .toList();

        Map<Long, AttendanceStats> attendanceStatsByStudent = loadAttendanceStats(studentIds);
        Map<Long, ExamStats> examStatsByStudent = loadExamStats(studentIds);

        List<ClassRepresentative> repRows = classRepresentativeRepository != null
                ? classRepresentativeRepository.findByClassNameIgnoreCase(assignedClass)
                : List.of();

        Map<Long, ClassRepresentative> repByStudentId = new HashMap<>();
        Map<String, ClassRepresentative> repByRole = new HashMap<>();
        for (ClassRepresentative rep : repRows) {
            repByStudentId.put(rep.getStudentId(), rep);
            repByRole.put(rep.getRoleType(), rep);
        }

        Map<Long, Student> studentById = new HashMap<>();
        for (Student s : matchedStudents) {
            if (s.getId() != null) {
                studentById.put(s.getId(), s);
            }
        }

        List<ClassStudentDto> students = matchedStudents.stream()
                .map(student -> toEnrichedStudentDto(
                        student,
                        attendanceStatsByStudent.get(student.getId()),
                        examStatsByStudent.get(student.getId()),
                        repByStudentId.get(student.getId())))
                .toList();

        List<ClassRepresentativeDto> representatives = Arrays.stream(RepresentativeRole.values())
                .map(role -> {
                    ClassRepresentative rep = repByRole.get(role.name());
                    Student holder = rep != null ? studentById.get(rep.getStudentId()) : null;
                    if (holder == null) {
                        return new ClassRepresentativeDto(
                                role.name(),
                                role.getLabel(),
                                null,
                                "",
                                ""
                        );
                    }
                    String first = holder.getFirstName() != null ? holder.getFirstName().trim() : "";
                    String last = holder.getLastName() != null ? holder.getLastName().trim() : "";
                    return new ClassRepresentativeDto(
                            role.name(),
                            role.getLabel(),
                            holder.getId(),
                            (first + " " + last).trim(),
                            holder.getIdCardNumber() != null ? holder.getIdCardNumber() : ""
                    );
                })
                .toList();

        return new ClassStudentsResponse(assignedClass, students, representatives);
    }

    @Transactional
    public ClassStudentDto updateClassStudent(
            String username,
            Long studentId,
            UpdateClassStudentRequest request) {
        Teacher teacher = getTeacherByEmployeeCode(username);
        if (teacher == null) {
            throw new ResourceNotFoundException("Teacher profile not found");
        }
        String assignedClass = teacher.getClassTeacherFor() != null ? teacher.getClassTeacherFor().trim() : "";
        if (assignedClass.isEmpty()) {
            throw new IllegalArgumentException("You are not assigned as a class teacher.");
        }
        if (request == null) {
            throw new IllegalArgumentException("Student details are required");
        }

        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));
        if (!matchesAssignedClass(student.getStudentClass(), assignedClass)) {
            throw new IllegalArgumentException(
                    "You can only edit students enrolled in your assigned class (" + assignedClass + ")");
        }

        String firstName = requireNonBlank(request.getFirstName(), "First name is required");
        String lastName = requireNonBlank(request.getLastName(), "Last name is required");
        String fatherName = requireNonBlank(request.getFatherName(), "Father name is required");
        String motherName = requireNonBlank(request.getMotherName(), "Mother name is required");
        String gender = requireNonBlank(request.getGender(), "Gender is required");
        String phoneNumber = requireNonBlank(request.getPhoneNumber(), "Phone number is required");
        String address = requireNonBlank(request.getAddress(), "Address is required");
        String dobRaw = requireNonBlank(request.getDateOfBirth(), "Date of birth is required");
        LocalDate dateOfBirth;
        try {
            dateOfBirth = LocalDate.parse(dobRaw);
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("Date of birth must be in YYYY-MM-DD format");
        }

        student.setFirstName(firstName);
        student.setLastName(lastName);
        student.setFatherName(fatherName);
        student.setMotherName(motherName);
        student.setGender(gender);
        student.setPhoneNumber(phoneNumber);
        student.setAddress(address);
        student.setDateOfBirth(dateOfBirth);
        Student savedStudent = studentRepository.save(student);

        if (admissionRepository != null && savedStudent.getAdmission() != null) {
            Admission admission = savedStudent.getAdmission();
            admission.setFirstName(firstName);
            admission.setLastName(lastName);
            admission.setFatherName(fatherName);
            admission.setMotherName(motherName);
            admission.setGender(gender);
            admission.setPhoneNumber(phoneNumber);
            admission.setAddress(address);
            admission.setDateOfBirth(dateOfBirth);
            admissionRepository.save(admission);
        }

        if (savedStudent.getIdCardNumber() != null && !savedStudent.getIdCardNumber().isBlank()) {
            userRepository.findByUsername(savedStudent.getIdCardNumber().trim()).ifPresent(user -> {
                user.setFullName((firstName + " " + lastName).trim());
                user.setPhone(phoneNumber);
                userRepository.save(user);
            });
        }

        Map<Long, AttendanceStats> attendanceStats = loadAttendanceStats(List.of(savedStudent.getId()));
        Map<Long, ExamStats> examStats = loadExamStats(List.of(savedStudent.getId()));
        ClassRepresentative rep = classRepresentativeRepository != null
                ? classRepresentativeRepository.findByClassNameIgnoreCase(assignedClass).stream()
                        .filter(r -> Objects.equals(r.getStudentId(), savedStudent.getId()))
                        .findFirst()
                        .orElse(null)
                : null;

        return toEnrichedStudentDto(
                savedStudent,
                attendanceStats.get(savedStudent.getId()),
                examStats.get(savedStudent.getId()),
                rep
        );
    }

    @Transactional
    public ClassStudentsResponse assignClassRepresentative(
            String username,
            AssignRepresentativeRequest request) {
        Teacher teacher = getTeacherByEmployeeCode(username);
        if (teacher == null) {
            throw new ResourceNotFoundException("Teacher profile not found");
        }
        String assignedClass = teacher.getClassTeacherFor() != null ? teacher.getClassTeacherFor().trim() : "";
        if (assignedClass.isEmpty()) {
            throw new IllegalArgumentException("You are not assigned as a class teacher.");
        }
        if (classRepresentativeRepository == null) {
            throw new IllegalStateException("Class representative repository is not available");
        }
        if (request == null) {
            throw new IllegalArgumentException("Representative assignment details are required");
        }

        RepresentativeRole role = RepresentativeRole.fromValue(request.getRoleType());

        List<ClassRepresentative> existingForClass = classRepresentativeRepository.findByClassNameIgnoreCase(assignedClass);
        ClassRepresentative currentHolderForRole = existingForClass.stream()
                .filter(existing -> role.name().equalsIgnoreCase(existing.getRoleType()))
                .findFirst()
                .orElse(null);

        if (request.getStudentId() != null) {
            Student student = studentRepository.findById(request.getStudentId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Student not found with id: " + request.getStudentId()));
            if (!matchesAssignedClass(student.getStudentClass(), assignedClass)) {
                throw new IllegalArgumentException(
                        "Student does not belong to your assigned class (" + assignedClass + ")");
            }

            // Block assigning a student who already holds a different representative role
            for (ClassRepresentative existing : existingForClass) {
                if (Objects.equals(student.getId(), existing.getStudentId())
                        && !role.name().equalsIgnoreCase(existing.getRoleType())) {
                    String studentName = ((student.getFirstName() != null ? student.getFirstName().trim() : "")
                            + " "
                            + (student.getLastName() != null ? student.getLastName().trim() : "")).trim();
                    String existingLabel;
                    try {
                        existingLabel = RepresentativeRole.fromValue(existing.getRoleType()).getLabel();
                    } catch (IllegalArgumentException ex) {
                        existingLabel = existing.getRoleType();
                    }
                    throw new IllegalArgumentException(
                            (studentName.isEmpty() ? "This student" : studentName)
                                    + " is already an assigned representative (" + existingLabel
                                    + "). Please choose another student.");
                }
            }

            if (currentHolderForRole != null
                    && Objects.equals(currentHolderForRole.getStudentId(), student.getId())) {
                return getClassStudentsForTeacher(username);
            }

            if (currentHolderForRole != null) {
                classRepresentativeRepository.deleteAll(List.of(currentHolderForRole));
                classRepresentativeRepository.flush();
            }

            ClassRepresentative created = new ClassRepresentative();
            created.setClassName(assignedClass);
            created.setRoleType(role.name());
            created.setStudentId(student.getId());
            created.setAssignedByTeacherId(teacher.getId());
            classRepresentativeRepository.save(created);
        } else if (currentHolderForRole != null) {
            classRepresentativeRepository.deleteAll(List.of(currentHolderForRole));
            classRepresentativeRepository.flush();
        }

        return getClassStudentsForTeacher(username);
    }

    private String requireNonBlank(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(message);
        }
        return value.trim();
    }

    private ClassStudentDto toEnrichedStudentDto(
            Student student,
            AttendanceStats attendanceStats,
            ExamStats examStats,
            ClassRepresentative rep) {
        ClassStudentDto dto = ClassStudentDto.fromStudent(student);
        if (attendanceStats != null && attendanceStats.totalDays() > 0) {
            double pct = Math.round((attendanceStats.presentDays() * 10000.0) / attendanceStats.totalDays()) / 100.0;
            dto.setAttendancePercentage(pct);
            dto.setAttendancePresentDays(attendanceStats.presentDays());
            dto.setAttendanceTotalDays(attendanceStats.totalDays());
        } else {
            dto.setAttendancePercentage(null);
            dto.setAttendancePresentDays(0);
            dto.setAttendanceTotalDays(0);
        }

        if (examStats != null && examStats.maxMarks().compareTo(BigDecimal.ZERO) > 0) {
            double pct = examStats.obtainedMarks()
                    .multiply(BigDecimal.valueOf(100))
                    .divide(examStats.maxMarks(), 2, RoundingMode.HALF_UP)
                    .doubleValue();
            dto.setExamPercentage(pct);
            dto.setExamCount(examStats.examCount());
        } else {
            dto.setExamPercentage(null);
            dto.setExamCount(0);
        }

        if (rep != null) {
            dto.setRepresentativeRole(rep.getRoleType());
            try {
                dto.setRepresentativeRoleLabel(RepresentativeRole.fromValue(rep.getRoleType()).getLabel());
            } catch (IllegalArgumentException ex) {
                dto.setRepresentativeRoleLabel(rep.getRoleType());
            }
        }
        return dto;
    }

    private Map<Long, AttendanceStats> loadAttendanceStats(List<Long> studentIds) {
        if (jdbcTemplate == null || studentIds == null || studentIds.isEmpty()) {
            return Map.of();
        }
        String placeholders = String.join(",", studentIds.stream().map(id -> "?").toList());
        String sql = "SELECT student_id, "
                + "SUM(CASE WHEN status = 'PRESENT' THEN 1 ELSE 0 END) AS present_days, "
                + "COUNT(*) AS total_days "
                + "FROM attendance "
                + "WHERE status IN ('PRESENT', 'ABSENT') AND student_id IN (" + placeholders + ") "
                + "GROUP BY student_id";
        Map<Long, AttendanceStats> map = new HashMap<>();
        jdbcTemplate.query(sql, ps -> {
            for (int i = 0; i < studentIds.size(); i++) {
                ps.setLong(i + 1, studentIds.get(i));
            }
        }, rs -> {
            long studentId = rs.getLong("student_id");
            int present = rs.getInt("present_days");
            int total = rs.getInt("total_days");
            map.put(studentId, new AttendanceStats(present, total));
        });
        return map;
    }

    private Map<Long, ExamStats> loadExamStats(List<Long> studentIds) {
        if (jdbcTemplate == null || studentIds == null || studentIds.isEmpty()) {
            return Map.of();
        }
        String placeholders = String.join(",", studentIds.stream().map(id -> "?").toList());
        String sql = "SELECT student_id, "
                + "COALESCE(SUM(marks_obtained), 0) AS obtained_marks, "
                + "COALESCE(SUM(total_marks), 0) AS max_marks, "
                + "COUNT(DISTINCT exam_id) AS exam_count "
                + "FROM exam_marks "
                + "WHERE student_id IN (" + placeholders + ") "
                + "GROUP BY student_id";
        Map<Long, ExamStats> map = new HashMap<>();
        jdbcTemplate.query(sql, ps -> {
            for (int i = 0; i < studentIds.size(); i++) {
                ps.setLong(i + 1, studentIds.get(i));
            }
        }, rs -> {
            long studentId = rs.getLong("student_id");
            BigDecimal obtained = rs.getBigDecimal("obtained_marks");
            BigDecimal max = rs.getBigDecimal("max_marks");
            int examCount = rs.getInt("exam_count");
            map.put(studentId, new ExamStats(
                    obtained != null ? obtained : BigDecimal.ZERO,
                    max != null ? max : BigDecimal.ZERO,
                    examCount
            ));
        });
        return map;
    }

    private record AttendanceStats(int presentDays, int totalDays) {}

    private record ExamStats(BigDecimal obtainedMarks, BigDecimal maxMarks, int examCount) {}

    /**
     * Matches student class strings against the teacher's assigned class.
     * Supports formats such as "6th", "6th A", "6th Class - A", and "6th Section B"
     * without cross-matching explicit differing sections.
     */
    private boolean matchesAssignedClass(String studentClass, String assignedClass) {
        return ClassAssignmentMatcher.matchesAssignedClass(studentClass, assignedClass);
    }

    @Transactional
    public Teacher updateCurrentTeacher(String username, TeacherSelfUpdateRequest request) {
        Teacher existing = getTeacherByEmployeeCode(username);
        if (existing == null) {
            throw new ResourceNotFoundException("Teacher profile not found");
        }

        String email = request.getEmail() != null ? request.getEmail().trim() : "";
        String phone = request.getPhone() != null ? request.getPhone().trim() : "";
        String qualification = request.getQualification() != null ? request.getQualification().trim() : "";
        String newPassword = request.getNewPassword() != null ? request.getNewPassword() : "";

        if (email.isEmpty()) {
            throw new IllegalArgumentException("Email address is required");
        }
        if (phone.isEmpty()) {
            throw new IllegalArgumentException("Phone number is required");
        }
        if (qualification.isEmpty()) {
            throw new IllegalArgumentException("Qualification is required");
        }
        if (!newPassword.isBlank() && newPassword.length() < 8) {
            throw new IllegalArgumentException("New password must be at least 8 characters");
        }
        if (teacherRepository.existsByEmailIgnoreCaseAndIdNot(email, existing.getId())) {
            throw new IllegalArgumentException("Another teacher with this email already exists");
        }

        existing.setEmail(email);
        existing.setPhone(phone);
        existing.setQualification(qualification);

        findLinkedUser(existing, existing.getEmployeeCode()).ifPresent(user -> {
            user.setEmail(email);
            user.setPhone(phone);
            if (!newPassword.isBlank()) {
                user.setPasswordHash(passwordEncoder.encode(newPassword));
            }
            userRepository.save(user);
            if (existing.getUserId() == null) {
                existing.setUserId(user.getId());
            }
        });

        return teacherRepository.save(existing);
    }

    @Transactional
    public Teacher updateTeacher(Long id, Teacher updated) {
        Teacher existing = teacherRepository.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Teacher not found with id: " + id));

        String employeeCode = updated.getEmployeeCode() != null ? updated.getEmployeeCode().trim() : "";
        String email = updated.getEmail() != null ? updated.getEmail().trim() : "";
        if (teacherRepository.existsByEmployeeCodeIgnoreCaseAndIdNot(employeeCode, id)) {
            throw new IllegalArgumentException("Another teacher with this employee code already exists");
        }
        if (teacherRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new IllegalArgumentException("Another teacher with this email already exists");
        }

        String previousCode = existing.getEmployeeCode();
        existing.setEmployeeCode(employeeCode);
        existing.setFullName(updated.getFullName() != null ? updated.getFullName().trim() : "");
        existing.setEmail(email);
        existing.setPhone(updated.getPhone() != null ? updated.getPhone().trim() : "");
        existing.setQualification(updated.getQualification() != null ? updated.getQualification().trim() : "");
        existing.setSubjects(updated.getSubjects());
        existing.setClassTeacherFor(updated.getClassTeacherFor());

        findLinkedUser(existing, previousCode).ifPresent(user -> {
            if (!employeeCode.equalsIgnoreCase(user.getUsername())
                    && userRepository.findByUsername(employeeCode).isPresent()) {
                throw new IllegalArgumentException("A login account with this employee code already exists");
            }
            user.setUsername(employeeCode);
            user.setFullName(existing.getFullName());
            user.setEmail(existing.getEmail());
            user.setPhone(existing.getPhone());
            if (updated.getPassword() != null && !updated.getPassword().isBlank()) {
                user.setPasswordHash(passwordEncoder.encode(updated.getPassword()));
            }
            userRepository.save(user);
            if (existing.getUserId() == null) {
                existing.setUserId(user.getId());
            }
        });

        return teacherRepository.save(existing);
    }

    @Transactional
    public void softDeleteTeacher(Long id) {
        Teacher existing = teacherRepository.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Teacher not found with id: " + id));

        existing.setActive(false);
        teacherRepository.save(existing);

        findLinkedUser(existing, existing.getEmployeeCode()).ifPresent(user -> {
            user.setActive(false);
            userRepository.save(user);
        });
    }

    private Optional<User> findLinkedUser(Teacher teacher, String fallbackUsername) {
        if (teacher.getUserId() != null) {
            Optional<User> byId = userRepository.findById(teacher.getUserId());
            if (byId.isPresent()) {
                return byId;
            }
        }
        if (fallbackUsername != null && !fallbackUsername.isBlank()) {
            return userRepository.findByUsername(fallbackUsername.trim());
        }
        return Optional.empty();
    }
}
