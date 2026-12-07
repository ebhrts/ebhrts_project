package com.school.fee.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record PaymentResponseDto(
        Long id,
        Long feeId,
        Integer termNumber,
        BigDecimal amount,
        LocalDate paymentDate,
        String paymentMethod,
        String status,
        String transactionId,
        LocalDateTime paidAt,
        String recordedBy
) {
    public PaymentResponseDto(
            Long id,
            Long feeId,
            Integer termNumber,
            BigDecimal amount,
            LocalDate paymentDate,
            String paymentMethod) {
        this(id, feeId, termNumber, amount, paymentDate, paymentMethod, "Success", null, null, null);
    }

    public PaymentResponseDto(
            Long id,
            Long feeId,
            Integer termNumber,
            BigDecimal amount,
            LocalDate paymentDate,
            String paymentMethod,
            String status,
            String transactionId) {
        this(id, feeId, termNumber, amount, paymentDate, paymentMethod, status, transactionId, null, null);
    }

    public PaymentResponseDto(
            Long id,
            Long feeId,
            Integer termNumber,
            BigDecimal amount,
            LocalDate paymentDate,
            String paymentMethod,
            String status,
            String transactionId,
            LocalDateTime paidAt) {
        this(id, feeId, termNumber, amount, paymentDate, paymentMethod, status, transactionId, paidAt, null);
    }
}
