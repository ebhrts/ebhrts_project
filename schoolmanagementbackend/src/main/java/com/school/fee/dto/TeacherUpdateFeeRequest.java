package com.school.fee.dto;

import java.math.BigDecimal;

public record TeacherUpdateFeeRequest(
        String query,
        String studentId,
        String admissionId,
        String idCardNumber,
        BigDecimal totalFee,
        BigDecimal amountPaid,
        Boolean addToPaid
) {}
