package com.school.fee.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class StudentFeeDto {

    private Long id;
    private Long studentId;
    private String academicYear;
    private BigDecimal tuitionFee;
    private BigDecimal transportFee;
    private BigDecimal totalFee;
    private BigDecimal term1Paid;
    private BigDecimal term2Paid;
    private BigDecimal term3Paid;
    private BigDecimal term4Paid;
    private BigDecimal totalPaid;
    private BigDecimal pendingAmount;
    private LocalDate term1LastPaymentDate;
    private LocalDate term2LastPaymentDate;
    private LocalDate term3LastPaymentDate;
    private LocalDate term4LastPaymentDate;
    private LocalDate lastPaymentDate;
    private LocalDateTime term1LastPaymentDateTime;
    private LocalDateTime term2LastPaymentDateTime;
    private LocalDateTime term3LastPaymentDateTime;
    private LocalDateTime term4LastPaymentDateTime;
    private LocalDateTime lastPaymentDateTime;
    private List<PaymentResponseDto> term1Payments;
    private List<PaymentResponseDto> term2Payments;
    private List<PaymentResponseDto> term3Payments;
    private List<PaymentResponseDto> term4Payments;

    public StudentFeeDto() {}

    public StudentFeeDto(Long id, Long studentId, String academicYear,
            BigDecimal tuitionFee, BigDecimal transportFee,
            BigDecimal totalFee, BigDecimal totalPaid,
            BigDecimal pendingAmount) {
        this(id, studentId, academicYear, tuitionFee, transportFee, totalFee,
                BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO,
                totalPaid, pendingAmount);
    }

    public StudentFeeDto(Long id, Long studentId, String academicYear,
            BigDecimal tuitionFee, BigDecimal transportFee,
            BigDecimal totalFee,
            BigDecimal term1Paid, BigDecimal term2Paid,
            BigDecimal term3Paid, BigDecimal term4Paid,
            BigDecimal totalPaid, BigDecimal pendingAmount) {
        this(id, studentId, academicYear, tuitionFee, transportFee, totalFee,
                term1Paid, term2Paid, term3Paid, term4Paid,
                totalPaid, pendingAmount,
                null, null, null, null, null);
    }

    public StudentFeeDto(Long id, Long studentId, String academicYear,
            BigDecimal tuitionFee, BigDecimal transportFee,
            BigDecimal totalFee,
            BigDecimal term1Paid, BigDecimal term2Paid,
            BigDecimal term3Paid, BigDecimal term4Paid,
            BigDecimal totalPaid, BigDecimal pendingAmount,
            LocalDate term1LastPaymentDate, LocalDate term2LastPaymentDate,
            LocalDate term3LastPaymentDate, LocalDate term4LastPaymentDate,
            LocalDate lastPaymentDate) {
        this(id, studentId, academicYear, tuitionFee, transportFee, totalFee,
                term1Paid, term2Paid, term3Paid, term4Paid,
                totalPaid, pendingAmount,
                term1LastPaymentDate, term2LastPaymentDate,
                term3LastPaymentDate, term4LastPaymentDate,
                lastPaymentDate,
                List.of(), List.of(), List.of(), List.of());
    }

    public StudentFeeDto(Long id, Long studentId, String academicYear,
            BigDecimal tuitionFee, BigDecimal transportFee,
            BigDecimal totalFee,
            BigDecimal term1Paid, BigDecimal term2Paid,
            BigDecimal term3Paid, BigDecimal term4Paid,
            BigDecimal totalPaid, BigDecimal pendingAmount,
            LocalDate term1LastPaymentDate, LocalDate term2LastPaymentDate,
            LocalDate term3LastPaymentDate, LocalDate term4LastPaymentDate,
            LocalDate lastPaymentDate,
            List<PaymentResponseDto> term1Payments,
            List<PaymentResponseDto> term2Payments,
            List<PaymentResponseDto> term3Payments,
            List<PaymentResponseDto> term4Payments) {
        this(id, studentId, academicYear, tuitionFee, transportFee, totalFee,
                term1Paid, term2Paid, term3Paid, term4Paid,
                totalPaid, pendingAmount,
                term1LastPaymentDate, term2LastPaymentDate,
                term3LastPaymentDate, term4LastPaymentDate,
                lastPaymentDate,
                null, null, null, null, null,
                term1Payments, term2Payments, term3Payments, term4Payments);
    }

    public StudentFeeDto(Long id, Long studentId, String academicYear,
            BigDecimal tuitionFee, BigDecimal transportFee,
            BigDecimal totalFee,
            BigDecimal term1Paid, BigDecimal term2Paid,
            BigDecimal term3Paid, BigDecimal term4Paid,
            BigDecimal totalPaid, BigDecimal pendingAmount,
            LocalDate term1LastPaymentDate, LocalDate term2LastPaymentDate,
            LocalDate term3LastPaymentDate, LocalDate term4LastPaymentDate,
            LocalDate lastPaymentDate,
            LocalDateTime term1LastPaymentDateTime, LocalDateTime term2LastPaymentDateTime,
            LocalDateTime term3LastPaymentDateTime, LocalDateTime term4LastPaymentDateTime,
            LocalDateTime lastPaymentDateTime,
            List<PaymentResponseDto> term1Payments,
            List<PaymentResponseDto> term2Payments,
            List<PaymentResponseDto> term3Payments,
            List<PaymentResponseDto> term4Payments) {
        this.id = id;
        this.studentId = studentId;
        this.academicYear = academicYear;
        this.tuitionFee = tuitionFee;
        this.transportFee = transportFee;
        this.totalFee = totalFee;
        this.term1Paid = term1Paid;
        this.term2Paid = term2Paid;
        this.term3Paid = term3Paid;
        this.term4Paid = term4Paid;
        this.totalPaid = totalPaid;
        this.pendingAmount = pendingAmount;
        this.term1LastPaymentDate = term1LastPaymentDate;
        this.term2LastPaymentDate = term2LastPaymentDate;
        this.term3LastPaymentDate = term3LastPaymentDate;
        this.term4LastPaymentDate = term4LastPaymentDate;
        this.lastPaymentDate = lastPaymentDate;
        this.term1LastPaymentDateTime = term1LastPaymentDateTime;
        this.term2LastPaymentDateTime = term2LastPaymentDateTime;
        this.term3LastPaymentDateTime = term3LastPaymentDateTime;
        this.term4LastPaymentDateTime = term4LastPaymentDateTime;
        this.lastPaymentDateTime = lastPaymentDateTime;
        this.term1Payments = term1Payments != null ? term1Payments : List.of();
        this.term2Payments = term2Payments != null ? term2Payments : List.of();
        this.term3Payments = term3Payments != null ? term3Payments : List.of();
        this.term4Payments = term4Payments != null ? term4Payments : List.of();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }

    public String getAcademicYear() { return academicYear; }
    public void setAcademicYear(String academicYear) { this.academicYear = academicYear; }

    public BigDecimal getTuitionFee() { return tuitionFee; }
    public void setTuitionFee(BigDecimal tuitionFee) { this.tuitionFee = tuitionFee; }

    public BigDecimal getTransportFee() { return transportFee; }
    public void setTransportFee(BigDecimal transportFee) { this.transportFee = transportFee; }

    public BigDecimal getTotalFee() { return totalFee; }
    public void setTotalFee(BigDecimal totalFee) { this.totalFee = totalFee; }

    public BigDecimal getTerm1Paid() { return term1Paid; }
    public void setTerm1Paid(BigDecimal term1Paid) { this.term1Paid = term1Paid; }

    public BigDecimal getTerm2Paid() { return term2Paid; }
    public void setTerm2Paid(BigDecimal term2Paid) { this.term2Paid = term2Paid; }

    public BigDecimal getTerm3Paid() { return term3Paid; }
    public void setTerm3Paid(BigDecimal term3Paid) { this.term3Paid = term3Paid; }

    public BigDecimal getTerm4Paid() { return term4Paid; }
    public void setTerm4Paid(BigDecimal term4Paid) { this.term4Paid = term4Paid; }

    public BigDecimal getTotalPaid() { return totalPaid; }
    public void setTotalPaid(BigDecimal totalPaid) { this.totalPaid = totalPaid; }

    public BigDecimal getPendingAmount() { return pendingAmount; }
    public void setPendingAmount(BigDecimal pendingAmount) { this.pendingAmount = pendingAmount; }

    public LocalDate getTerm1LastPaymentDate() { return term1LastPaymentDate; }
    public void setTerm1LastPaymentDate(LocalDate term1LastPaymentDate) { this.term1LastPaymentDate = term1LastPaymentDate; }

    public LocalDate getTerm2LastPaymentDate() { return term2LastPaymentDate; }
    public void setTerm2LastPaymentDate(LocalDate term2LastPaymentDate) { this.term2LastPaymentDate = term2LastPaymentDate; }

    public LocalDate getTerm3LastPaymentDate() { return term3LastPaymentDate; }
    public void setTerm3LastPaymentDate(LocalDate term3LastPaymentDate) { this.term3LastPaymentDate = term3LastPaymentDate; }

    public LocalDate getTerm4LastPaymentDate() { return term4LastPaymentDate; }
    public void setTerm4LastPaymentDate(LocalDate term4LastPaymentDate) { this.term4LastPaymentDate = term4LastPaymentDate; }

    public LocalDate getLastPaymentDate() { return lastPaymentDate; }
    public void setLastPaymentDate(LocalDate lastPaymentDate) { this.lastPaymentDate = lastPaymentDate; }

    public LocalDateTime getTerm1LastPaymentDateTime() { return term1LastPaymentDateTime; }
    public void setTerm1LastPaymentDateTime(LocalDateTime term1LastPaymentDateTime) { this.term1LastPaymentDateTime = term1LastPaymentDateTime; }

    public LocalDateTime getTerm2LastPaymentDateTime() { return term2LastPaymentDateTime; }
    public void setTerm2LastPaymentDateTime(LocalDateTime term2LastPaymentDateTime) { this.term2LastPaymentDateTime = term2LastPaymentDateTime; }

    public LocalDateTime getTerm3LastPaymentDateTime() { return term3LastPaymentDateTime; }
    public void setTerm3LastPaymentDateTime(LocalDateTime term3LastPaymentDateTime) { this.term3LastPaymentDateTime = term3LastPaymentDateTime; }

    public LocalDateTime getTerm4LastPaymentDateTime() { return term4LastPaymentDateTime; }
    public void setTerm4LastPaymentDateTime(LocalDateTime term4LastPaymentDateTime) { this.term4LastPaymentDateTime = term4LastPaymentDateTime; }

    public LocalDateTime getLastPaymentDateTime() { return lastPaymentDateTime; }
    public void setLastPaymentDateTime(LocalDateTime lastPaymentDateTime) { this.lastPaymentDateTime = lastPaymentDateTime; }

    public List<PaymentResponseDto> getTerm1Payments() { return term1Payments; }
    public void setTerm1Payments(List<PaymentResponseDto> term1Payments) { this.term1Payments = term1Payments; }

    public List<PaymentResponseDto> getTerm2Payments() { return term2Payments; }
    public void setTerm2Payments(List<PaymentResponseDto> term2Payments) { this.term2Payments = term2Payments; }

    public List<PaymentResponseDto> getTerm3Payments() { return term3Payments; }
    public void setTerm3Payments(List<PaymentResponseDto> term3Payments) { this.term3Payments = term3Payments; }

    public List<PaymentResponseDto> getTerm4Payments() { return term4Payments; }
    public void setTerm4Payments(List<PaymentResponseDto> term4Payments) { this.term4Payments = term4Payments; }
}
