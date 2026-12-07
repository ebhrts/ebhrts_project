package com.school.fee.dto;

import java.util.List;

public record AdditionalFeeStudentSearchDto(
        Long studentId,
        Long admissionId,
        String idCardNumber,
        String studentName,
        String className,
        List<AdditionalFeeDto> existingFees
) {}
