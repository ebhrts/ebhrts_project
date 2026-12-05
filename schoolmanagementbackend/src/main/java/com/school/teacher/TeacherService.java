package com.school.teacher;

import com.school.auth.User;
import com.school.auth.UserRepository;
import java.util.List;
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
        if (teacherRepository.existsByEmployeeCode(teacher.getEmployeeCode())) {
            throw new IllegalArgumentException("A teacher with this employee code already exists");
        }
        if (teacherRepository.existsByEmail(teacher.getEmail())) {
            throw new IllegalArgumentException("A teacher with this email already exists");
        }
        Teacher saved = teacherRepository.save(teacher);

        if (teacher.getPassword() != null && !teacher.getPassword().isBlank()) {
            User user = new User();
            user.setUsername(teacher.getEmployeeCode());
            user.setFullName(teacher.getFullName());
            user.setEmail(teacher.getEmail());
            user.setPhone(teacher.getPhone());
            user.setRole("TEACHER");
            user.setPasswordHash(passwordEncoder.encode(teacher.getPassword()));
            userRepository.save(user);
        }

        return saved;
    }

    @Transactional(readOnly = true)
    public List<Teacher> getAllTeachers() {
        return teacherRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Teacher getTeacherByEmployeeCode(String employeeCode) {
        if (employeeCode == null || employeeCode.isBlank()) {
            return teacherRepository.findAll().stream().findFirst().orElse(null);
        }
        return teacherRepository.findByEmployeeCode(employeeCode)
                .orElseGet(() -> teacherRepository.findAll().stream().findFirst().orElse(null));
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

    @Transactional
    public void deleteTeacher(Long id) {
        teacherRepository.findById(id).ifPresent(teacher -> {
            userRepository.findByUsername(teacher.getEmployeeCode())
                    .ifPresent(userRepository::delete);
            teacherRepository.delete(teacher);
        });
    }
}
