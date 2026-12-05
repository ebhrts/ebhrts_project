package com.school.fee.dto;

import java.math.BigDecimal;

public record PaymentRequest(
        Integer termNumber,
        BigDecimal amount,
        String paymentMethod
) {}