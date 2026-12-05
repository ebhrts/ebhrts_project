package com.school.student;

import com.school.admission.Admission;
import com.school.admission.AdmissionRepository;
import com.school.auth.User;
import com.school.auth.UserRepository;
import com.school.common.exception.ResourceNotFoundException;
import com.school.student.dto.ChangePasswordRequest;
import com.school.student.dto.StudentProfileDto;
import java.util.Objects;
import java.util.Optional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StudentService {

    private final StudentRepository studentRepository;
    private final AdmissionRepository admissionRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public StudentService(
            StudentRepository studentRepository,
            AdmissionRepository admissionRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.studentRepository = studentRepository;
        this.admissionRepository = admissionRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public StudentProfileDto getCurrentStudentProfile(String username) {
        if (username == null || username.isBlank()) {
            throw new ResourceNotFoundException("Authenticated student username not found");
        }

        String identifier = username.trim();
        Student student = studentRepository.findByIdCardNumber(identifier)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Student record not found for ID: " + identifier + ". Please ensure the admission is approved."
                ));

        return fromStudent(student);
    }

    @Transactional
    public void changePassword(String username, ChangePasswordRequest request) {
        if (username == null || username.isBlank()) {
            throw new ResourceNotFoundException("Authenticated student username not found");
        }

        if (request == null
                || request.getCurrentPassword() == null || request.getCurrentPassword().isBlank()
                || request.getNewPassword() == null || request.getNewPassword().isBlank()
                || request.getConfirmPassword() == null || request.getConfirmPassword().isBlank()) {
            throw new IllegalArgumentException("All password fields are required.");
        }

        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new IllegalArgumentException("New password and re-entered password do not match.");
        }

        String identifier = username.trim();
        Optional<User> userOpt = userRepository.findByUsername(identifier);
        if (userOpt.isPresent() && !"STUDENT".equalsIgnoreCase(userOpt.get().getRole())) {
            throw new ResourceNotFoundException("Student account not found for: " + identifier);
        }

        Optional<Student> studentOpt = studentRepository.findByIdCardNumber(identifier);
        Optional<Admission> admissionOpt = studentOpt
                .map(Student::getAdmission)
                .or(() -> findAdmissionByIdCardNumber(identifier));

        if (userOpt.isEmpty() && studentOpt.isEmpty() && admissionOpt.isEmpty()) {
            throw new ResourceNotFoundException("Student record not found for: " + identifier);
        }

        boolean currentPasswordMatches;
        if (userOpt.isPresent()) {
            currentPasswordMatches = passwordEncoder.matches(
                    request.getCurrentPassword(),
                    userOpt.get().getPasswordHash()
            );
        } else if (studentOpt.isPresent()) {
            currentPasswordMatches = Objects.equals(
                    request.getCurrentPassword(),
                    studentOpt.get().getPassword()
            );
        } else {
            currentPasswordMatches = Objects.equals(
                    request.getCurrentPassword(),
                    admissionOpt.get().getPassword()
            );
        }

        if (!currentPasswordMatches) {
            throw new IllegalArgumentException("Current password is incorrect.");
        }

        if (studentOpt.isPresent()) {
            Student student = studentOpt.get();
            student.setPassword(request.getNewPassword());
            studentRepository.save(student);
        }

        if (admissionOpt.isPresent()) {
            Admission admission = admissionOpt.get();
            admission.setPassword(request.getNewPassword());
            admissionRepository.save(admission);
        }

        if (userOpt.isPresent()) {
            User user = userOpt.get();
            user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
            userRepository.save(user);
        }
    }

    private Optional<Admission> findAdmissionByIdCardNumber(String identifier) {
        return admissionRepository.findAll().stream()
                .filter(admission -> admission.getIdCardNumber() != null
                        && admission.getIdCardNumber().trim().equals(identifier))
                .findFirst();
    }

    private StudentProfileDto fromStudent(Student student) {
        StudentProfileDto dto = new StudentProfileDto();
        dto.setId(student.getId());
        dto.setAdmissionId(student.getAdmission() != null ? student.getAdmission().getId() : null);
        dto.setFirstName(nullSafe(student.getFirstName()));
        dto.setLastName(nullSafe(student.getLastName()));
        dto.setDob(student.getDateOfBirth() != null ? student.getDateOfBirth().toString() : "");
        dto.setGender(nullSafe(student.getGender()));
        dto.setFather(nullSafe(student.getFatherName()));
        dto.setMother(nullSafe(student.getMotherName()));
        dto.setPhone(nullSafe(student.getPhoneNumber()));
        dto.setAddress(nullSafe(student.getAddress()));
        dto.setIdNumber(nullSafe(student.getIdCardNumber()));
        dto.setStudentClass(nullSafe(student.getStudentClass()));
        return dto;
    }

    private static String nullSafe(String value) {
        return value != null ? value : "";
    }
}
