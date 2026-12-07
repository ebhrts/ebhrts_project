package com.school.fee.dto;

public record FeeConcernSummaryDto(
        long totalConcerns,
        long pendingConcerns,
        long resolvedConcerns
) {}
