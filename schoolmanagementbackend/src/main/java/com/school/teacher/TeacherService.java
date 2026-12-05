package com.school.teacher;

import com.school.auth.User;
import com.school.auth.UserRepository;
import com.school.common.exception.ResourceNotFoundException;
import com.school.student.Student;
import com.school.student.StudentRepository;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TeacherService {

    private static final Pattern CLASS_PATTERN =
            Pattern.compile("^(?:class\\s*)?(\\d+)(?:st|nd|rd|th)?(?:\\s*-?\\s*([a-z]))?$", Pattern.CASE_INSENSITIVE);

    private final TeacherRepository teacherRepository;
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final PasswordEncoder passwordEncoder;

    public TeacherService(
            TeacherRepository teacherRepository,
            UserRepository userRepository,
            StudentRepository studentRepository,
            PasswordEncoder passwordEncoder) {
        this.teacherRepository = teacherRepository;
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.passwordEncoder = passwordEncoder;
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
            return new ClassStudentsResponse("", List.of());
        }

        List<ClassStudentDto> students = studentRepository.findAll().stream()
                .filter(student -> matchesAssignedClass(student.getStudentClass(), assignedClass))
                .sorted(Comparator
                        .comparing((Student s) -> s.getFirstName() != null ? s.getFirstName().toLowerCase() : "")
                        .thenComparing(s -> s.getLastName() != null ? s.getLastName().toLowerCase() : "")
                        .thenComparing(s -> s.getId() != null ? s.getId() : 0L))
                .map(ClassStudentDto::fromStudent)
                .toList();

        return new ClassStudentsResponse(assignedClass, students);
    }

    /**
     * Matches student class strings against the teacher's assigned class.
     * Supports both "9th" (AdmissionForm format) and "9th A" (Teacher section format)
     * without cross-matching explicit different sections like "9th B".
     */
    private boolean matchesAssignedClass(String studentClass, String assignedClass) {
        if (studentClass == null || studentClass.isBlank() || assignedClass == null || assignedClass.isBlank()) {
            return false;
        }
        String normStudent = studentClass.trim().replaceAll("\\s+", " ");
        String normAssigned = assignedClass.trim().replaceAll("\\s+", " ");

        Matcher studentMatcher = CLASS_PATTERN.matcher(normStudent);
        Matcher assignedMatcher = CLASS_PATTERN.matcher(normAssigned);
        if (studentMatcher.matches() && assignedMatcher.matches()) {
            String studentGrade = studentMatcher.group(1);
            String assignedGrade = assignedMatcher.group(1);
            if (!studentGrade.equals(assignedGrade)) {
                return false;
            }
            String studentSection = studentMatcher.group(2);
            String assignedSection = assignedMatcher.group(2);
            if (studentSection != null && assignedSection != null) {
                return studentSection.equalsIgnoreCase(assignedSection);
            }
            return true;
        }

        return normStudent.equalsIgnoreCase(normAssigned);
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
