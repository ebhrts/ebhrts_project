package com.school.fee.dto;

import java.math.BigDecimal;

public record AdditionalFeeUpdateRequest(
        String query,
        String studentId,
        String admissionId,
        String idCardNumber,
        String feeCategory,
        String feeName,
        String eventName,
        BigDecimal amount,
        String paymentMode
) {
    public AdditionalFeeUpdateRequest(
            String query,
            String studentId,
            String admissionId,
            String idCardNumber,
            String feeCategory,
            String feeName,
            BigDecimal amount,
            String paymentMode) {
        this(query, studentId, admissionId, idCardNumber, feeCategory, feeName, feeName, amount, paymentMode);
    }
}
