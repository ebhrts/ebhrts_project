package com.school.fee;

import com.school.fee.dto.*;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/fees")
public class FeeController {

    private final FeeService feeService;

    public FeeController(FeeService feeService) {
        this.feeService = feeService;
    }

    // Create fee for a student
    @PostMapping
    public ResponseEntity<StudentFeeDto> createFee(
            @RequestBody CreateFeeRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(feeService.createFee(request));
    }

    // Get all fee records
    @GetMapping
    public ResponseEntity<List<StudentFeeDto>> getAllFees() {

        return ResponseEntity.ok(feeService.getAllFees());
    }

    // Get fee by fee ID
    @GetMapping("/{id}")
    public ResponseEntity<StudentFeeDto> getFeeById(
            @PathVariable Long id) {

        return ResponseEntity.ok(feeService.getFeeById(id));
    }

    // Get fees of a particular student
    @GetMapping("/student/{studentId}")
    public ResponseEntity<List<StudentFeeDto>> getStudentFees(
            @PathVariable Long studentId,
            Authentication authentication) {

        return ResponseEntity.ok(
                feeService.getStudentFees(studentId, authentication));
    }

    // Authenticated student's overall last payment date across Tuition, Transport & Additional Fees
    @GetMapping("/student/me/payment-dates")
    public ResponseEntity<StudentLastPaymentDateDto> getMyLastPaymentDate(Authentication authentication) {
        return ResponseEntity.ok(feeService.getMyLastPaymentDate(authentication));
    }

    // Update fee details
    @PutMapping("/{id}")
    public ResponseEntity<StudentFeeDto> updateFee(
            @PathVariable Long id,
            @RequestBody UpdateFeeRequest request) {

        return ResponseEntity.ok(
                feeService.updateFee(id, request));
    }

    // Add a payment
    @PostMapping("/{feeId}/payments")
    public ResponseEntity<PaymentResponseDto> addPayment(
            @PathVariable Long feeId,
            @RequestBody PaymentRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(feeService.addPayment(feeId, request));
    }

    // Get payment history
    @GetMapping("/{feeId}/payments")
    public ResponseEntity<List<PaymentResponseDto>> getPaymentHistory(
            @PathVariable Long feeId,
            Authentication authentication) {

        return ResponseEntity.ok(
                feeService.getPaymentHistory(feeId, authentication));
    }

    // Get pending fees
    @GetMapping("/pending")
    public ResponseEntity<List<StudentFeeDto>> getPendingFees() {

        return ResponseEntity.ok(feeService.getPendingFees());
    }

    // Teacher Fee Management: list or filter students by single query or optional Student ID, Admission ID, or ID Card Number
    @GetMapping("/teacher/students")
    public ResponseEntity<List<TeacherStudentFeeDto>> getTeacherStudentFees(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String studentId,
            @RequestParam(required = false) String admissionId,
            @RequestParam(required = false) String idCardNumber) {

        return ResponseEntity.ok(
                feeService.searchTeacherStudentFees(query, studentId, admissionId, idCardNumber));
    }

    // Teacher Fee Management: create or update student fee record using any identifier
    @PutMapping("/teacher/update")
    public ResponseEntity<TeacherStudentFeeDto> updateTeacherStudentFee(
            @RequestBody TeacherUpdateFeeRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
                feeService.updateTeacherStudentFee(request, authentication));
    }
}