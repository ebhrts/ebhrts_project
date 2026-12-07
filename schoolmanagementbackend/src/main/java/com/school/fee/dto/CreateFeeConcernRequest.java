package com.school.fee.dto;

public record CreateFeeConcernRequest(
        String concernCategory,
        String concernMessage
) {}
