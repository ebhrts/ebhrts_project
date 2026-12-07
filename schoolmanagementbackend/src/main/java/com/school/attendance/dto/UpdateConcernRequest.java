package com.school.attendance.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class UpdateConcernRequest {

    @NotBlank(message = "Concern status is required.")
    private String status;

    @Size(max = 2000, message = "Teacher response must not exceed 2000 characters.")
    private String teacherResponse;

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getTeacherResponse() {
        return teacherResponse;
    }

    public void setTeacherResponse(String teacherResponse) {
        this.teacherResponse = teacherResponse;
    }
}
