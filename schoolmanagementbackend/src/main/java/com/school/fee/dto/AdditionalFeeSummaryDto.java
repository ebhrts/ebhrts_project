package com.school.fee.dto;

public record AdditionalFeeSummaryDto(
        long totalStudents,
        long fullyPaidStudents,
        long pendingStudents,
        long notPaidStudents
) {
    public AdditionalFeeSummaryDto(long totalStudents, long fullyPaidStudents, long pendingStudents) {
        this(totalStudents, fullyPaidStudents, pendingStudents, pendingStudents);
    }
}
