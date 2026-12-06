package com.school.fee.dto;

import java.math.BigDecimal;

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
}
