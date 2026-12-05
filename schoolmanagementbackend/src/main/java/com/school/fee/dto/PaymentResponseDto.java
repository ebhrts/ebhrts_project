package com.school.fee.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PaymentResponseDto(
        Long id,
        Long feeId,
        Integer termNumber,
        BigDecimal amount,
        LocalDate paymentDate,
        String paymentMethod
) {}