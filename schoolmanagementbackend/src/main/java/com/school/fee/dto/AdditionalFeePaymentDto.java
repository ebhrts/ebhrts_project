package com.school.fee.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AdditionalFeePaymentDto(
        Long id,
        Long additionalFeeId,
        BigDecimal amount,
        LocalDateTime paymentDate,
        String paymentMode,
        String transactionReference,
        String recordedBy
) {}
