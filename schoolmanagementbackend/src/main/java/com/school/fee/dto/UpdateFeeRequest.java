package com.school.fee.dto;

import java.math.BigDecimal;

public record UpdateFeeRequest(
        BigDecimal tuitionFee,
        BigDecimal transportFee
) {}