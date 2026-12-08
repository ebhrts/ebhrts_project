package com.school.fee.dto;

import java.util.List;

public record TeacherStudentFeePageResponseDto(
        List<TeacherStudentFeeDto> records,
        long totalRecords,
        int page,
        int pageSize,
        int totalPages,
        String assignedClass,
        String assignedClassDisplay
) {
}
