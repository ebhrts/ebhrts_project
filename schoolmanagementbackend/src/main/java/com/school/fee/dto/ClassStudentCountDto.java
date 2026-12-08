package com.school.fee.dto;

public record ClassStudentCountDto(
        String classKey,
        String className,
        String section,
        String displayLabel,
        long totalStudents
) {
}
