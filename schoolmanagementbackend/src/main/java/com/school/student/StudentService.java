package com.school.student;

import com.school.admission.Admission;
import com.school.admission.AdmissionRepository;
import com.school.admission.AdmissionService;
import com.school.admission.dto.AdmissionResponseDto;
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
    private final AdmissionService admissionService;
    private final AdmissionRepository admissionRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public StudentService(
            StudentRepository studentRepository,
            AdmissionService admissionService,
            AdmissionRepository admissionRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.studentRepository = studentRepository;
        this.admissionService = admissionService;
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
        Optional<User> userOpt = userRepository.findByUsername(identifier);

        Optional<Student> studentOpt = studentRepository.findByIdCardNumber(identifier)
                .or(() -> studentRepository.findByAdmissionNumber(identifier))
                .or(() -> userOpt.flatMap(user -> studentRepository.findByUserId(user.getId())));

        Optional<AdmissionResponseDto> admissionOpt = findAdmissionByIdentifier(
                identifier,
                studentOpt.map(Student::getAdmissionId).orElse(null)
        );

        if (studentOpt.isPresent()) {
            return fromStudent(studentOpt.get(), admissionOpt.orElse(null));
        }

        if (admissionOpt.isPresent()) {
            return fromAdmission(admissionOpt.get());
        }

        if (userOpt.isPresent() && "STUDENT".equalsIgnoreCase(userOpt.get().getRole())) {
            return fromUser(userOpt.get());
        }

        throw new ResourceNotFoundException("Student profile not found for: " + identifier);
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

        Optional<Student> studentOpt = studentRepository.findByIdCardNumber(identifier)
                .or(() -> studentRepository.findByAdmissionNumber(identifier))
                .or(() -> userOpt.flatMap(user -> studentRepository.findByUserId(user.getId())));

        Optional<Admission> admissionOpt = findAdmissionEntity(
                identifier,
                studentOpt.map(Student::getAdmissionId).orElse(null)
        );

        if (userOpt.isEmpty() && admissionOpt.isEmpty()) {
            throw new ResourceNotFoundException("Student record not found for: " + identifier);
        }

        boolean currentPasswordMatches;
        if (userOpt.isPresent()) {
            currentPasswordMatches = passwordEncoder.matches(
                    request.getCurrentPassword(),
                    userOpt.get().getPasswordHash()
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

    private Optional<Admission> findAdmissionEntity(String identifier, Long admissionId) {
        if (admissionId != null) {
            Optional<Admission> byId = admissionRepository.findById(admissionId);
            if (byId.isPresent()) {
                return byId;
            }
        }

        return admissionRepository.findAll().stream()
                .filter(admission -> admission.getIdCardNumber() != null
                        && admission.getIdCardNumber().trim().equals(identifier))
                .findFirst();
    }

    private Optional<AdmissionResponseDto> findAdmissionByIdentifier(String identifier, Long admissionId) {
        if (admissionId != null) {
            try {
                return Optional.ofNullable(admissionService.getAdmissionById(admissionId));
            } catch (IllegalArgumentException ignored) {
                // Fall back to matching by ID card number across admissions
            }
        }

        return admissionService.getAllAdmissions().stream()
                .filter(admission -> admission.getIdCardNumber() != null
                        && admission.getIdCardNumber().trim().equals(identifier))
                .findFirst();
    }

    private StudentProfileDto fromStudent(Student student, AdmissionResponseDto admission) {
        StudentProfileDto dto = new StudentProfileDto();
        dto.setId(student.getId());
        dto.setFirstName(nonBlankOrFallback(student.getFirstName(), admission != null ? admission.getFirstName() : ""));
        dto.setLastName(nonBlankOrFallback(student.getLastName(), admission != null ? admission.getLastName() : ""));
        dto.setDob(student.getDateOfBirth() != null
                ? student.getDateOfBirth().toString()
                : (admission != null && admission.getDateOfBirth() != null ? admission.getDateOfBirth().toString() : ""));
        dto.setGender(nonBlankOrFallback(student.getGender(), admission != null ? admission.getGender() : ""));
        dto.setFather(nonBlankOrFallback(student.getFatherName(), admission != null ? admission.getFatherName() : ""));
        dto.setMother(nonBlankOrFallback(student.getMotherName(), admission != null ? admission.getMotherName() : ""));
        dto.setPhone(nonBlankOrFallback(student.getPhone(), admission != null ? admission.getPhoneNumber() : ""));
        dto.setAddress(nonBlankOrFallback(student.getAddress(), admission != null ? admission.getAddress() : ""));
        dto.setIdNumber(nonBlankOrFallback(
                student.getIdCardNumber(),
                nonBlankOrFallback(student.getAdmissionNumber(), admission != null ? admission.getIdCardNumber() : "")
        ));
        return dto;
    }

    private StudentProfileDto fromAdmission(AdmissionResponseDto admission) {
        StudentProfileDto dto = new StudentProfileDto();
        dto.setId(admission.getId());
        dto.setFirstName(nullSafe(admission.getFirstName()));
        dto.setLastName(nullSafe(admission.getLastName()));
        dto.setDob(admission.getDateOfBirth() != null ? admission.getDateOfBirth().toString() : "");
        dto.setGender(nullSafe(admission.getGender()));
        dto.setFather(nullSafe(admission.getFatherName()));
        dto.setMother(nullSafe(admission.getMotherName()));
        dto.setPhone(nullSafe(admission.getPhoneNumber()));
        dto.setAddress(nullSafe(admission.getAddress()));
        dto.setIdNumber(nullSafe(admission.getIdCardNumber()));
        return dto;
    }

    private StudentProfileDto fromUser(User user) {
        StudentProfileDto dto = new StudentProfileDto();
        dto.setId(user.getId());
        String fullName = nullSafe(user.getFullName()).trim();
        if (!fullName.isEmpty()) {
            int spaceIdx = fullName.indexOf(' ');
            if (spaceIdx > 0) {
                dto.setFirstName(fullName.substring(0, spaceIdx));
                dto.setLastName(fullName.substring(spaceIdx + 1).trim());
            } else {
                dto.setFirstName(fullName);
                dto.setLastName("");
            }
        } else {
            dto.setFirstName("");
            dto.setLastName("");
        }
        dto.setDob("");
        dto.setGender("");
        dto.setFather("");
        dto.setMother("");
        dto.setPhone(nullSafe(user.getPhone()));
        dto.setAddress("");
        dto.setIdNumber(nullSafe(user.getUsername()));
        return dto;
    }

    private static String nullSafe(String value) {
        return value != null ? value : "";
    }

    private static String nonBlankOrFallback(String primary, String fallback) {
        if (primary != null && !primary.isBlank()) {
            return primary;
        }
        return fallback != null ? fallback : "";
    }
}
