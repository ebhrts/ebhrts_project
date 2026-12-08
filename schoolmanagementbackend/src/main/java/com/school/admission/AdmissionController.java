package com.school.admission;

import com.school.admission.dto.AdmissionRequestDto;
import com.school.admission.dto.AdmissionResponseDto;
import com.school.admission.dto.AdmissionSummaryDto;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/admissions")
@CrossOrigin(origins = "*")
public class AdmissionController {

    private final AdmissionService admissionService;

    public AdmissionController(AdmissionService admissionService) {
        this.admissionService = admissionService;
    }

    @PostMapping
    public ResponseEntity<AdmissionResponseDto> createAdmission(@Valid @RequestBody AdmissionRequestDto request) {
        AdmissionResponseDto created = admissionService.createAdmission(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public ResponseEntity<Page<AdmissionSummaryDto>> getAllAdmissions(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String studentClass,
            @RequestParam(required = false) String gender,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        return ResponseEntity.ok(
                admissionService.getAdmissionsPage(page, size, search, studentClass, gender, status, sortBy, sortDir));
    }

    @GetMapping("/pending-count")
    public ResponseEntity<Map<String, Long>> getPendingCount() {
        return ResponseEntity.ok(Map.of("count", admissionService.getPendingCount()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AdmissionResponseDto> getAdmissionById(@PathVariable Long id) {
        return ResponseEntity.ok(admissionService.getAdmissionById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<AdmissionResponseDto> updateAdmission(
            @PathVariable Long id,
            @Valid @RequestBody AdmissionRequestDto request) {
        return ResponseEntity.ok(admissionService.updateAdmission(id, request));
    }

    @PutMapping("/{id}/approve")
    public ResponseEntity<AdmissionResponseDto> approveAdmission(@PathVariable Long id) {
        return ResponseEntity.ok(admissionService.approveAdmission(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAdmission(@PathVariable Long id) {
        admissionService.deleteAdmission(id);
        return ResponseEntity.noContent().build();
    }
}
