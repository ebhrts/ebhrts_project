package com.school.fee.dto;

import java.util.List;

public record TeacherFeeConcernsResponse(
        FeeConcernSummaryDto summary,
        List<FeeConcernDto> concerns
) {}
