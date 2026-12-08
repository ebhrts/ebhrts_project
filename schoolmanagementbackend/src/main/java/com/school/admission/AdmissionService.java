package com.school.admission;

import com.school.admission.dto.AdmissionRequestDto;
import com.school.admission.dto.AdmissionResponseDto;
import com.school.admission.dto.AdmissionSummaryDto;
import com.school.auth.User;
import com.school.auth.UserRepository;
import com.school.common.exception.ResourceNotFoundException;
import com.school.student.Student;
import com.school.student.StudentRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdmissionService {

    private static final String STATUS_PENDING = "Pending";
    private static final String STATUS_APPROVED = "Approved";

    private final AdmissionRepository admissionRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbcTemplate;

    public AdmissionService(
            AdmissionRepository admissionRepository,
            StudentRepository studentRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JdbcTemplate jdbcTemplate) {
        this.admissionRepository = admissionRepository;
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public AdmissionResponseDto createAdmission(AdmissionRequestDto request) {
        String idCardNumber = request.getIdCardNumber().trim();
        if (admissionRepository.existsByIdCardNumber(idCardNumber)) {
            throw new IllegalArgumentException("An admission with this ID card number already exists");
        }

        Admission admission = new Admission();
        admission.setFirstName(request.getFirstName().trim());
        admission.setLastName(request.getLastName().trim());
        admission.setFatherName(request.getFatherName().trim());
        admission.setMotherName(request.getMotherName().trim());
        admission.setDateOfBirth(request.getDateOfBirth());
        admission.setGender(request.getGender());
        admission.setIdCardNumber(idCardNumber);
        admission.setPassword(request.getPassword());
        admission.setPhoneNumber(request.getPhoneNumber());
        admission.setAddress(request.getAddress().trim());
        admission.setStudentClass(request.getStudentClass().trim());
        admission.setStatus(STATUS_PENDING);

        Admission saved = admissionRepository.save(admission);
        ensureStudentUserExists(saved);

        return toResponseDto(saved);
    }

    @Transactional(readOnly = true)
    public Page<AdmissionSummaryDto> getAdmissionsPage(
            int page,
            int size,
            String search,
            String studentClass,
            String gender,
            String status,
            String sortBy,
            String sortDir) {
        String safeSortBy = ("firstName".equals(sortBy) || "idCardNumber".equals(sortBy)) ? sortBy : "id";
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.max(size, 1), Sort.by(direction, safeSortBy));
        return admissionRepository.findFiltered(search, studentClass, gender, status, pageable)
                .map(this::toSummaryDto);
    }

    @Transactional(readOnly = true)
    public long getPendingCount() {
        return admissionRepository.countByStatusIgnoreCase(STATUS_PENDING);
    }

    private AdmissionSummaryDto toSummaryDto(Admission admission) {
        AdmissionSummaryDto dto = new AdmissionSummaryDto();
        dto.setId(admission.getId());
        dto.setIdCardNumber(admission.getIdCardNumber());
        dto.setFirstName(admission.getFirstName());
        dto.setLastName(admission.getLastName());
        dto.setStudentClass(admission.getStudentClass());
        dto.setGender(admission.getGender());
        dto.setPhoneNumber(admission.getPhoneNumber());
        dto.setStatus(admission.getStatus());
        return dto;
    }

    @Transactional(readOnly = true)
    public AdmissionResponseDto getAdmissionById(Long id) {
        Admission admission = admissionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Admission not found with id: " + id));
        return toResponseDto(admission);
    }

    @Transactional
    public AdmissionResponseDto updateAdmission(Long id, AdmissionRequestDto request) {
        Admission admission = admissionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Admission not found with id: " + id));

        String previousIdCard = admission.getIdCardNumber();
        String nextIdCard = request.getIdCardNumber().trim();

        admission.setFirstName(request.getFirstName().trim());
        admission.setLastName(request.getLastName().trim());
        admission.setFatherName(request.getFatherName().trim());
        admission.setMotherName(request.getMotherName().trim());
        admission.setDateOfBirth(request.getDateOfBirth());
        admission.setGender(request.getGender());
        admission.setIdCardNumber(nextIdCard);
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            admission.setPassword(request.getPassword());
        }
        admission.setPhoneNumber(request.getPhoneNumber());
        admission.setAddress(request.getAddress().trim());
        admission.setStudentClass(request.getStudentClass().trim());

        Admission saved = admissionRepository.save(admission);

        studentRepository.findByAdmissionId(saved.getId()).ifPresent(student -> {
            copyBusinessFields(saved, student);
            studentRepository.save(student);
        });

        userRepository.findByUsername(previousIdCard).ifPresent(user -> {
            user.setUsername(nextIdCard);
            user.setFullName(saved.getFirstName() + " " + saved.getLastName());
            user.setPhone(saved.getPhoneNumber());
            if (request.getPassword() != null && !request.getPassword().isBlank()) {
                user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
            }
            userRepository.save(user);
        });

        return toResponseDto(saved);
    }

    @Transactional
    public AdmissionResponseDto approveAdmission(Long id) {
        Admission admission = admissionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Admission not found with id: " + id));

        if (!studentRepository.existsByAdmissionId(admission.getId())) {
            Student student = new Student();
            student.setAdmission(admission);
            copyBusinessFields(admission, student);
            studentRepository.save(student);
        }

        if (!STATUS_APPROVED.equalsIgnoreCase(admission.getStatus())) {
            admission.setStatus(STATUS_APPROVED);
            admission = admissionRepository.save(admission);
        }

        ensureStudentUserExists(admission);
        return toResponseDto(admission);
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

    private void copyBusinessFields(Admission admission, Student student) {
        student.setFirstName(admission.getFirstName());
        student.setLastName(admission.getLastName());
        student.setFatherName(admission.getFatherName());
        student.setMotherName(admission.getMotherName());
        student.setDateOfBirth(admission.getDateOfBirth());
        student.setGender(admission.getGender());
        student.setIdCardNumber(admission.getIdCardNumber());
        student.setPassword(admission.getPassword());
        student.setPhoneNumber(admission.getPhoneNumber());
        student.setAddress(admission.getAddress());
        student.setStudentClass(admission.getStudentClass());
    }

    private void ensureStudentUserExists(Admission admission) {
        if (admission.getPassword() == null || admission.getPassword().isBlank()) {
            return;
        }
        if (userRepository.findByUsername(admission.getIdCardNumber()).isPresent()) {
            return;
        }
        User user = new User();
        user.setUsername(admission.getIdCardNumber());
        user.setFullName(admission.getFirstName() + " " + admission.getLastName());
        user.setPhone(admission.getPhoneNumber());
        user.setRole("STUDENT");
        user.setPasswordHash(passwordEncoder.encode(admission.getPassword()));
        userRepository.save(user);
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
        dto.setStudentClass(admission.getStudentClass());
        dto.setStatus(admission.getStatus());
        return dto;
    }
}
