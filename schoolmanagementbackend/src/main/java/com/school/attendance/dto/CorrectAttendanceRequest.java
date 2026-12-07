package com.school.attendance.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class CorrectAttendanceRequest {

    @NotBlank(message = "Correction reason is required.")
    @Size(max = 2000, message = "Correction reason must not exceed 2000 characters.")
    private String correctionReason;

    @Size(max = 2000, message = "Teacher response must not exceed 2000 characters.")
    private String teacherResponse;

    public String getCorrectionReason() {
        return correctionReason;
    }

    public void setCorrectionReason(String correctionReason) {
        this.correctionReason = correctionReason;
    }

    public String getTeacherResponse() {
        return teacherResponse;
    }

    public void setTeacherResponse(String teacherResponse) {
        this.teacherResponse = teacherResponse;
    }
}
