package com.school.fee;

import com.school.fee.dto.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/fees/teacher/additional")
public class AdditionalFeeController {

    private final AdditionalFeeService additionalFeeService;

    public AdditionalFeeController(AdditionalFeeService additionalFeeService) {
        this.additionalFeeService = additionalFeeService;
    }

    @GetMapping("/student/search")
    public ResponseEntity<AdditionalFeeStudentSearchDto> searchStudent(
            Authentication authentication,
            @RequestParam String query) {
        return ResponseEntity.ok(additionalFeeService.searchStudent(authentication, query));
    }

    @PutMapping("/update")
    public ResponseEntity<AdditionalFeeUpdateResponse> updateAdditionalFee(
            Authentication authentication,
            @RequestBody AdditionalFeeUpdateRequest request) {
        return ResponseEntity.ok(additionalFeeService.updateAdditionalFee(authentication, request));
    }

    @PostMapping
    public ResponseEntity<AdditionalFeeDto> createAdditionalFeeAssignment(
            Authentication authentication,
            @RequestBody CreateAdditionalFeeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(additionalFeeService.createAdditionalFeeAssignment(authentication, request));
    }

    @GetMapping
    public ResponseEntity<AdditionalFeePageResponse> getAdditionalFees(
            Authentication authentication,
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String feeCategory,
            @RequestParam(required = false) String paymentStatus,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(additionalFeeService.getAdditionalFees(
                authentication, query, feeCategory, paymentStatus, page, size));
    }

    @GetMapping("/{additionalFeeId}")
    public ResponseEntity<AdditionalFeeDetailsDto> getAdditionalFeeDetails(
            Authentication authentication,
            @PathVariable Long additionalFeeId) {
        return ResponseEntity.ok(additionalFeeService.getAdditionalFeeDetails(authentication, additionalFeeId));
    }

    @GetMapping("/{additionalFeeId}/payments")
    public ResponseEntity<List<AdditionalFeePaymentDto>> getPaymentHistory(
            Authentication authentication,
            @PathVariable Long additionalFeeId) {
        return ResponseEntity.ok(additionalFeeService.getPaymentHistory(authentication, additionalFeeId));
    }
}
