package com.school.fee.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record StudentLastPaymentDateDto(
        Long studentId,
        LocalDate lastPaymentDate,
        LocalDateTime lastPaymentDateTime
) {
    public StudentLastPaymentDateDto(Long studentId, LocalDate lastPaymentDate) {
        this(studentId, lastPaymentDate, null);
    }
}
