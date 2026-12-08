package com.school.fee.dto;

import java.math.BigDecimal;

public class TeacherStudentFeeDto {

    private Long studentId;
    private Long admissionId;
    private String admissionNumber;
    private String idCardNumber;
    private String studentName;
    private String className;
    private Long feeId;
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
    private String eventName;
    private String gender;

    public TeacherStudentFeeDto() {}

    public TeacherStudentFeeDto(
            Long studentId,
            Long admissionId,
            String admissionNumber,
            String idCardNumber,
            String studentName,
            String className,
            Long feeId,
            String academicYear,
            BigDecimal tuitionFee,
            BigDecimal transportFee,
            BigDecimal totalFee,
            BigDecimal term1Paid,
            BigDecimal term2Paid,
            BigDecimal term3Paid,
            BigDecimal term4Paid,
            BigDecimal totalPaid,
            BigDecimal pendingAmount) {
        this(studentId, admissionId, admissionNumber, idCardNumber, studentName, className,
                feeId, academicYear, tuitionFee, transportFee, totalFee,
                term1Paid, term2Paid, term3Paid, term4Paid, totalPaid, pendingAmount, null);
    }

    public TeacherStudentFeeDto(
            Long studentId,
            Long admissionId,
            String admissionNumber,
            String idCardNumber,
            String studentName,
            String className,
            Long feeId,
            String academicYear,
            BigDecimal tuitionFee,
            BigDecimal transportFee,
            BigDecimal totalFee,
            BigDecimal term1Paid,
            BigDecimal term2Paid,
            BigDecimal term3Paid,
            BigDecimal term4Paid,
            BigDecimal totalPaid,
            BigDecimal pendingAmount,
            String eventName) {
        this(studentId, admissionId, admissionNumber, idCardNumber, studentName, className,
                feeId, academicYear, tuitionFee, transportFee, totalFee,
                term1Paid, term2Paid, term3Paid, term4Paid, totalPaid, pendingAmount, eventName, null);
    }

    public TeacherStudentFeeDto(
            Long studentId,
            Long admissionId,
            String admissionNumber,
            String idCardNumber,
            String studentName,
            String className,
            Long feeId,
            String academicYear,
            BigDecimal tuitionFee,
            BigDecimal transportFee,
            BigDecimal totalFee,
            BigDecimal term1Paid,
            BigDecimal term2Paid,
            BigDecimal term3Paid,
            BigDecimal term4Paid,
            BigDecimal totalPaid,
            BigDecimal pendingAmount,
            String eventName,
            String gender) {
        this.studentId = studentId;
        this.admissionId = admissionId;
        this.admissionNumber = admissionNumber;
        this.idCardNumber = idCardNumber;
        this.studentName = studentName;
        this.className = className;
        this.feeId = feeId;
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
        this.eventName = eventName;
        this.gender = gender;
    }

    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }

    public Long getAdmissionId() { return admissionId; }
    public void setAdmissionId(Long admissionId) { this.admissionId = admissionId; }

    public String getAdmissionNumber() { return admissionNumber; }
    public void setAdmissionNumber(String admissionNumber) { this.admissionNumber = admissionNumber; }

    public String getIdCardNumber() { return idCardNumber; }
    public void setIdCardNumber(String idCardNumber) { this.idCardNumber = idCardNumber; }

    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }

    public String getClassName() { return className; }
    public void setClassName(String className) { this.className = className; }

    public Long getFeeId() { return feeId; }
    public void setFeeId(Long feeId) { this.feeId = feeId; }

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

    public String getEventName() { return eventName; }
    public void setEventName(String eventName) { this.eventName = eventName; }

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }
}
