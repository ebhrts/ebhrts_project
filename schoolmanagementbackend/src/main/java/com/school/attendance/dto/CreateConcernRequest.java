package com.school.attendance.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class CreateConcernRequest {

    @NotNull(message = "Attendance record ID is required.")
    private Long attendanceId;

    @NotBlank(message = "Concern description is required.")
    @Size(max = 2000, message = "Concern description must not exceed 2000 characters.")
    private String description;

    public Long getAttendanceId() {
        return attendanceId;
    }

    public void setAttendanceId(Long attendanceId) {
        this.attendanceId = attendanceId;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
