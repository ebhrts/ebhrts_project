package com.school.fee;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "fees")
public class Fee {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @Column(name = "academic_year", nullable = false)
    private String academicYear;

    @Column(name = "tuition_fee", nullable = false)
    private BigDecimal tuitionFee = BigDecimal.ZERO;

    @Column(name = "transport_fee", nullable = false)
    private BigDecimal transportFee = BigDecimal.ZERO;

    @Column(name = "total_fee", nullable = false)
    private BigDecimal totalFee = BigDecimal.ZERO;

    @Column(name = "term_1_paid", nullable = false)
    private BigDecimal term1Paid = BigDecimal.ZERO;

    @Column(name = "term_2_paid", nullable = false)
    private BigDecimal term2Paid = BigDecimal.ZERO;

    @Column(name = "term_3_paid", nullable = false)
    private BigDecimal term3Paid = BigDecimal.ZERO;

    @Column(name = "term_4_paid", nullable = false)
    private BigDecimal term4Paid = BigDecimal.ZERO;

    public Fee() {}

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
}