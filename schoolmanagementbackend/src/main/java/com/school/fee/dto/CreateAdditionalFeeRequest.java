package com.school.fee.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateAdditionalFeeRequest(
        String query,
        String studentId,
        String admissionId,
        String idCardNumber,
        String feeCategory,
        String feeName,
        String eventName,
        BigDecimal totalFee,
        LocalDate dueDate
) {
    public CreateAdditionalFeeRequest(
            String query,
            String studentId,
            String admissionId,
            String idCardNumber,
            String feeCategory,
            String feeName,
            BigDecimal totalFee,
            LocalDate dueDate) {
        this(query, studentId, admissionId, idCardNumber, feeCategory, feeName, feeName, totalFee, dueDate);
    }
}
