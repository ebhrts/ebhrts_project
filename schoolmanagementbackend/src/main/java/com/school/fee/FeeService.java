package com.school.fee;

import com.school.fee.dto.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class FeeService {

    private final FeeRepository feeRepository;
    private final FeePaymentRepository paymentRepository;

    public FeeService(
            FeeRepository feeRepository,
            FeePaymentRepository paymentRepository) {
        this.feeRepository = feeRepository;
        this.paymentRepository = paymentRepository;
    }

    private BigDecimal zero(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private BigDecimal calculatePaid(Fee fee) {
        return zero(fee.getTerm1Paid())
                .add(zero(fee.getTerm2Paid()))
                .add(zero(fee.getTerm3Paid()))
                .add(zero(fee.getTerm4Paid()));
    }

    private StudentFeeDto toDto(Fee fee) {
        BigDecimal paid = calculatePaid(fee);
        BigDecimal total = zero(fee.getTotalFee());
        BigDecimal pending = total.subtract(paid);

        return new StudentFeeDto(
                fee.getId(),
                fee.getStudentId(),
                fee.getAcademicYear(),
                zero(fee.getTuitionFee()),
                zero(fee.getTransportFee()),
                total,
                paid,
                pending
        );
    }

    @Transactional(readOnly = true)
    public List<StudentFeeDto> getAllFees() {
        return feeRepository.findAll()
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public StudentFeeDto getFeeById(Long id) {
        return toDto(findFee(id));
    }

    @Transactional(readOnly = true)
    public List<StudentFeeDto> getStudentFees(Long studentId) {
        return feeRepository.findByStudentId(studentId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public StudentFeeDto createFee(CreateFeeRequest request) {

        if (request == null || request.studentId() == null ||
                request.academicYear() == null ||
                request.academicYear().isBlank()) {
            throw new IllegalArgumentException(
                    "Student ID and academic year are required");
        }

        validateAmount(request.tuitionFee(), "Tuition fee");
        validateAmount(request.transportFee(), "Transport fee");

        if (!feeRepository.findByStudentIdAndAcademicYear(
                request.studentId(),
                request.academicYear()).isEmpty()) {
            throw new IllegalArgumentException(
                    "Fee record already exists for this student and academic year");
        }

        Fee fee = new Fee();
        fee.setStudentId(request.studentId());
        fee.setAcademicYear(request.academicYear());
        fee.setTuitionFee(request.tuitionFee());
        fee.setTransportFee(request.transportFee());

        fee.setTotalFee(
                request.tuitionFee().add(request.transportFee()));

        fee.setTerm1Paid(BigDecimal.ZERO);
        fee.setTerm2Paid(BigDecimal.ZERO);
        fee.setTerm3Paid(BigDecimal.ZERO);
        fee.setTerm4Paid(BigDecimal.ZERO);

        return toDto(feeRepository.save(fee));
    }

    @Transactional
    public StudentFeeDto updateFee(
            Long id,
            UpdateFeeRequest request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Fee update details are required");
        }

        Fee fee = findFee(id);

        validateAmount(request.tuitionFee(), "Tuition fee");
        validateAmount(request.transportFee(), "Transport fee");

        BigDecimal newTotal = request.tuitionFee()
                .add(request.transportFee());

        if (newTotal.compareTo(calculatePaid(fee)) < 0) {
            throw new IllegalArgumentException(
                    "Total fee cannot be less than the amount already paid");
        }

        fee.setTuitionFee(request.tuitionFee());
        fee.setTransportFee(request.transportFee());
        fee.setTotalFee(newTotal);

        return toDto(feeRepository.save(fee));
    }

    @Transactional
    public PaymentResponseDto addPayment(
            Long feeId,
            PaymentRequest request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Payment details are required");
        }

        Fee fee = findFee(feeId);

        if (request.termNumber() == null ||
                request.termNumber() < 1 ||
                request.termNumber() > 4) {
            throw new IllegalArgumentException(
                    "Term number must be between 1 and 4");
        }

        if (request.amount() == null ||
                request.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException(
                    "Payment amount must be greater than zero");
        }

        if (request.paymentMethod() == null ||
                request.paymentMethod().isBlank()) {
            throw new IllegalArgumentException(
                    "Payment method is required");
        }

        BigDecimal pending = zero(fee.getTotalFee())
                .subtract(calculatePaid(fee));

        if (request.amount().compareTo(pending) > 0) {
            throw new IllegalArgumentException(
                    "Payment exceeds pending fee amount");
        }

        switch (request.termNumber()) {
            case 1 -> fee.setTerm1Paid(
                    zero(fee.getTerm1Paid()).add(request.amount()));

            case 2 -> fee.setTerm2Paid(
                    zero(fee.getTerm2Paid()).add(request.amount()));

            case 3 -> fee.setTerm3Paid(
                    zero(fee.getTerm3Paid()).add(request.amount()));

            case 4 -> fee.setTerm4Paid(
                    zero(fee.getTerm4Paid()).add(request.amount()));

            default -> throw new IllegalArgumentException(
                    "Invalid term number");
        }

        feeRepository.save(fee);

        FeePayment payment = new FeePayment();
        payment.setFee(fee);
        payment.setTermNumber(request.termNumber());
        payment.setAmount(request.amount());
        payment.setPaymentMethod(request.paymentMethod());

        FeePayment savedPayment =
                paymentRepository.save(payment);

        return toPaymentDto(savedPayment);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponseDto> getPaymentHistory(Long feeId) {
        findFee(feeId);

        return paymentRepository.findByFee_Id(feeId)
                .stream()
                .map(this::toPaymentDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<StudentFeeDto> getPendingFees() {
        return feeRepository.findPendingFees()
                .stream()
                .map(this::toDto)
                .toList();
    }

    private Fee findFee(Long id) {
        return feeRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Fee record not found: " + id));
    }

    private void validateAmount(
            BigDecimal amount,
            String field) {

        if (amount == null ||
                amount.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException(
                    field + " cannot be null or negative");
        }
    }

    private PaymentResponseDto toPaymentDto(
            FeePayment payment) {

        return new PaymentResponseDto(
                payment.getId(),
                payment.getFee().getId(),
                payment.getTermNumber(),
                payment.getAmount(),
                payment.getPaymentDate(),
                payment.getPaymentMethod()
        );
    }
}