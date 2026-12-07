package com.school.fee.dto;

import java.time.LocalDateTime;

public record FeeConcernDto(
        Long id,
        Long studentId,
        String idCardNumber,
        String studentName,
        String className,
        String concernCategory,
        String concernMessage,
        LocalDateTime submittedDate,
        String status,
        String teacherResponse,
        String respondedBy,
        LocalDateTime respondedAt,
        LocalDateTime updatedAt
) {}
