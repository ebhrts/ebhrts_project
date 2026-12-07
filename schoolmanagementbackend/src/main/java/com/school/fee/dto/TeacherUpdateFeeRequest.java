package com.school.fee.dto;

import java.math.BigDecimal;

public record TeacherUpdateFeeRequest(
        String query,
        String studentId,
        String admissionId,
        String idCardNumber,
        BigDecimal tuitionFee,
        BigDecimal totalFee,
        BigDecimal transportFee,
        BigDecimal amountPaid,
        Boolean addToPaid,
        String paymentRequestId
) {
    public TeacherUpdateFeeRequest(
            String query,
            String studentId,
            String admissionId,
            String idCardNumber,
            BigDecimal totalFee,
            BigDecimal amountPaid,
            Boolean addToPaid
    ) {
        this(query, studentId, admissionId, idCardNumber, null, totalFee, null, amountPaid, addToPaid, null);
    }

    public TeacherUpdateFeeRequest(
            String query,
            String studentId,
            String admissionId,
            String idCardNumber,
            BigDecimal tuitionFee,
            BigDecimal totalFee,
            BigDecimal transportFee,
            BigDecimal amountPaid,
            Boolean addToPaid
    ) {
        this(query, studentId, admissionId, idCardNumber, tuitionFee, totalFee, transportFee, amountPaid, addToPaid, null);
    }
}
