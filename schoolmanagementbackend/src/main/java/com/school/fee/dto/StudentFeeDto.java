package com.school.fee.dto;

import java.math.BigDecimal;

public class StudentFeeDto {

    private Long id;
    private Long studentId;
    private String academicYear;
    private BigDecimal tuitionFee;
    private BigDecimal transportFee;
    private BigDecimal totalFee;
    private BigDecimal totalPaid;
    private BigDecimal pendingAmount;

    public StudentFeeDto() {}

    public StudentFeeDto(Long id, Long studentId, String academicYear,
            BigDecimal tuitionFee, BigDecimal transportFee,
            BigDecimal totalFee, BigDecimal totalPaid,
            BigDecimal pendingAmount) {
        this.id = id;
        this.studentId = studentId;
        this.academicYear = academicYear;
        this.tuitionFee = tuitionFee;
        this.transportFee = transportFee;
        this.totalFee = totalFee;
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

    public BigDecimal getTotalPaid() { return totalPaid; }
    public void setTotalPaid(BigDecimal totalPaid) { this.totalPaid = totalPaid; }

    public BigDecimal getPendingAmount() { return pendingAmount; }
    public void setPendingAmount(BigDecimal pendingAmount) { this.pendingAmount = pendingAmount; }
}