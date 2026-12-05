package com.school.admission;

import com.school.admission.dto.AdmissionRequestDto;
import com.school.admission.dto.AdmissionResponseDto;
import com.school.auth.User;
import com.school.auth.UserRepository;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdmissionService {

    private final AdmissionRepository admissionRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbcTemplate;

    public AdmissionService(
            AdmissionRepository admissionRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JdbcTemplate jdbcTemplate) {
        this.admissionRepository = admissionRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public AdmissionResponseDto createAdmission(AdmissionRequestDto request) {
        if (admissionRepository.existsByIdCardNumber(request.getIdCardNumber())) {
            throw new IllegalArgumentException("An admission with this ID card number already exists");
        }

        Admission admission = new Admission();
        admission.setFirstName(request.getFirstName().trim());
        admission.setLastName(request.getLastName().trim());
        admission.setFatherName(request.getFatherName().trim());
        admission.setMotherName(request.getMotherName().trim());
        admission.setDateOfBirth(request.getDateOfBirth());
        admission.setGender(request.getGender());
        admission.setIdCardNumber(request.getIdCardNumber());
        admission.setPassword(request.getPassword());
        admission.setPhoneNumber(request.getPhoneNumber());
        admission.setAddress(request.getAddress().trim());

        Admission saved = admissionRepository.save(admission);

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            User user = new User();
            user.setUsername(request.getIdCardNumber());
            user.setFullName(request.getFirstName().trim() + " " + request.getLastName().trim());
            user.setPhone(request.getPhoneNumber());
            user.setRole("STUDENT");
            user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
            userRepository.save(user);
        }

        return toResponseDto(saved);
    }

    @Transactional(readOnly = true)
    public List<AdmissionResponseDto> getAllAdmissions() {
        return admissionRepository.findAll()
                .stream()
                .map(this::toResponseDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public AdmissionResponseDto getAdmissionById(Long id) {
        Admission admission = admissionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Admission not found with id: " + id));
        return toResponseDto(admission);
    }

    @Transactional
    public AdmissionResponseDto updateAdmission(Long id, AdmissionRequestDto request) {
        Admission admission = admissionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Admission not found with id: " + id));

        admission.setFirstName(request.getFirstName().trim());
        admission.setLastName(request.getLastName().trim());
        admission.setFatherName(request.getFatherName().trim());
        admission.setMotherName(request.getMotherName().trim());
        admission.setDateOfBirth(request.getDateOfBirth());
        admission.setGender(request.getGender());
        admission.setIdCardNumber(request.getIdCardNumber());
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            admission.setPassword(request.getPassword());
        }
        admission.setPhoneNumber(request.getPhoneNumber());
        admission.setAddress(request.getAddress().trim());

        Admission saved = admissionRepository.save(admission);
        return toResponseDto(saved);
    }

    @Transactional
    public AdmissionResponseDto approveAdmission(Long id) {
        Admission admission = admissionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Admission not found with id: " + id));
        admission.setStatus("Approved");
        return toResponseDto(admissionRepository.save(admission));
    }

    @Transactional
    public void deleteAdmission(Long id) {
        admissionRepository.findById(id).ifPresent(admission -> {
            jdbcTemplate.update(
                    "DELETE FROM students WHERE admission_id = ? OR id_card_number = ?",
                    admission.getId(),
                    admission.getIdCardNumber()
            );
            userRepository.findByUsername(admission.getIdCardNumber())
                    .ifPresent(userRepository::delete);
            admissionRepository.delete(admission);
        });
    }

    private AdmissionResponseDto toResponseDto(Admission admission) {
        AdmissionResponseDto dto = new AdmissionResponseDto();
        dto.setId(admission.getId());
        dto.setFirstName(admission.getFirstName());
        dto.setLastName(admission.getLastName());
        dto.setFatherName(admission.getFatherName());
        dto.setMotherName(admission.getMotherName());
        dto.setDateOfBirth(admission.getDateOfBirth());
        dto.setGender(admission.getGender());
        dto.setIdCardNumber(admission.getIdCardNumber());
        dto.setPassword(admission.getPassword());
        dto.setPhoneNumber(admission.getPhoneNumber());
        dto.setAddress(admission.getAddress());
        dto.setStatus(admission.getStatus());
        return dto;
    }
}
