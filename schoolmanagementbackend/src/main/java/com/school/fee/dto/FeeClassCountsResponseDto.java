package com.school.fee.dto;

import java.util.List;

public record FeeClassCountsResponseDto(
        String assignedClass,
        String assignedClassDisplay,
        String academicYear,
        long totalStudents,
        List<ClassStudentCountDto> classCounts,
        List<String> availableAcademicYears
) {
}
