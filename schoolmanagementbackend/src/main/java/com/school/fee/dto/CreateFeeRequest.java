package com.school.fee.dto;

import java.math.BigDecimal;

public record CreateFeeRequest(
        Long studentId,
        String academicYear,
        BigDecimal tuitionFee,
        BigDecimal transportFee
) {}