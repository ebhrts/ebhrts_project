package com.school.fee.dto;

import java.util.List;

public record AdditionalFeePageResponse(
        List<AdditionalFeeDto> records,
        AdditionalFeeSummaryDto summary,
        long totalRecords,
        int page,
        int pageSize,
        int totalPages
) {}
