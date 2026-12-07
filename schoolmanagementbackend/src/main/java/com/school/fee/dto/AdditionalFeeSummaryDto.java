package com.school.fee.dto;

public record AdditionalFeeSummaryDto(
        long totalStudents,
        long fullyPaidStudents,
        long notPaidStudents
) {}
