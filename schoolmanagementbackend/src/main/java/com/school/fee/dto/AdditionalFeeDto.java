package com.school.fee.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record AdditionalFeeDto(
        Long id,
        Long studentId,
        Long admissionId,
        String idCardNumber,
        String studentName,
        String className,
        String feeCategory,
        String feeName,
        String eventName,
        BigDecimal totalFee,
        BigDecimal paidAmount,
        BigDecimal dueAmount,
        String paymentStatus,
        LocalDate dueDate,
        LocalDateTime updatedAt
) {
    public AdditionalFeeDto(
            Long id,
            Long studentId,
            Long admissionId,
            String idCardNumber,
            String studentName,
            String className,
            String feeCategory,
            String feeName,
            BigDecimal totalFee,
            BigDecimal paidAmount,
            BigDecimal dueAmount,
            String paymentStatus,
            LocalDate dueDate,
            LocalDateTime updatedAt) {
        this(
                id, studentId, admissionId, idCardNumber, studentName, className,
                feeCategory, feeName, feeName, totalFee, paidAmount, dueAmount,
                paymentStatus, dueDate, updatedAt
        );
    }
}
