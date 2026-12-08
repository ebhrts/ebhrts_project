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
    public ResponseEntity<List<StudentFeeDto>> getAllFees(Authentication authentication) {

        return ResponseEntity.ok(feeService.getAllFees(authentication));
    }

    // Get fee by fee ID
    @GetMapping("/{id}")
    public ResponseEntity<StudentFeeDto> getFeeById(
            @PathVariable Long id,
            Authentication authentication) {

        return ResponseEntity.ok(feeService.getFeeById(id, authentication));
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
            @RequestBody PaymentRequest request,
            Authentication authentication) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(feeService.addPayment(feeId, request, authentication));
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
    public ResponseEntity<List<StudentFeeDto>> getPendingFees(Authentication authentication) {

        return ResponseEntity.ok(feeService.getPendingFees(authentication));
    }

    // Teacher Fee Management: dynamic class-wise student totals from database
    @GetMapping("/teacher/class-counts")
    public ResponseEntity<FeeClassCountsResponseDto> getTeacherClassStudentCounts(
            @RequestParam(required = false) String academicYear,
            Authentication authentication) {

        return ResponseEntity.ok(feeService.getClassStudentCounts(authentication, academicYear));
    }

    // Teacher Fee Management: dynamic paginated student fee list (5 per page) with search, gender, and sorting
    @GetMapping("/teacher/students/page")
    public ResponseEntity<TeacherStudentFeePageResponseDto> getTeacherStudentFeesPage(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String classFilter,
            @RequestParam(required = false) Integer term,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String gender,
            @RequestParam(required = false) String sortBy,
            @RequestParam(required = false) String academicYear,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "5") int size,
            Authentication authentication) {

        return ResponseEntity.ok(
                feeService.getTeacherStudentFeePage(
                        authentication,
                        query,
                        classFilter,
                        term,
                        status,
                        gender,
                        sortBy,
                        academicYear,
                        page,
                        size
                ));
    }

    // Teacher Fee Management: list or filter authorized students by single query or optional Student ID, Admission ID, or ID Card Number
    @GetMapping("/teacher/students")
    public ResponseEntity<List<TeacherStudentFeeDto>> getTeacherStudentFees(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String studentId,
            @RequestParam(required = false) String admissionId,
            @RequestParam(required = false) String idCardNumber,
            @RequestParam(required = false) String academicYear,
            Authentication authentication) {

        return ResponseEntity.ok(
                feeService.searchTeacherStudentFees(
                        authentication,
                        query,
                        studentId,
                        admissionId,
                        idCardNumber,
                        academicYear
                ));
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