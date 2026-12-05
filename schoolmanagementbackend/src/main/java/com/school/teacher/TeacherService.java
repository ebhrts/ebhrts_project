package com.school.teacher;

import com.school.auth.User;
import com.school.auth.UserRepository;
import java.util.List;
import java.util.Optional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TeacherService {

    private final TeacherRepository teacherRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public TeacherService(
            TeacherRepository teacherRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.teacherRepository = teacherRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public Teacher createTeacher(Teacher teacher) {
        String employeeCode = teacher.getEmployeeCode() != null ? teacher.getEmployeeCode().trim() : "";
        String email = teacher.getEmail() != null ? teacher.getEmail().trim() : "";
        teacher.setEmployeeCode(employeeCode);
        teacher.setEmail(email);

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
        return teacherRepository.findAll();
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
            return byCode.get();
        }

        Optional<User> userOpt = userRepository.findByUsername(trimmed);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            Optional<Teacher> byUserId = teacherRepository.findByUserId(user.getId());
            if (byUserId.isPresent()) {
                return byUserId.get();
            }
            if (user.getEmail() != null && !user.getEmail().isBlank()) {
                Optional<Teacher> byUserEmail = teacherRepository.findByEmailIgnoreCase(user.getEmail().trim());
                if (byUserEmail.isPresent()) {
                    return byUserEmail.get();
                }
            }
        }

        if (trimmed.contains("@")) {
            return teacherRepository.findByEmailIgnoreCase(trimmed).orElse(null);
        }

        return null;
    }

    @Transactional
    public Teacher updateTeacher(Long id, Teacher updated) {
        Teacher existing = teacherRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Teacher not found with id: " + id));
        existing.setEmployeeCode(updated.getEmployeeCode());
        existing.setFullName(updated.getFullName());
        existing.setEmail(updated.getEmail());
        existing.setPhone(updated.getPhone());
        existing.setQualification(updated.getQualification());
        existing.setSubjects(updated.getSubjects());
        existing.setClassTeacherFor(updated.getClassTeacherFor());
        return teacherRepository.save(existing);
    }
}
