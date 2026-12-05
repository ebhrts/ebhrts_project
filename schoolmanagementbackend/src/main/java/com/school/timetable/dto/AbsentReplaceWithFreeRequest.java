package com.school.timetable.dto;

import jakarta.validation.constraints.NotBlank;

public class AbsentReplaceWithFreeRequest {

    @NotBlank(message = "Absent teacher name is required")
    private String absentTeacherName;

    private String dayOfWeek = "ALL";

    public AbsentReplaceWithFreeRequest() {
    }

    public String getAbsentTeacherName() {
        return absentTeacherName;
    }

    public void setAbsentTeacherName(String absentTeacherName) {
        this.absentTeacherName = absentTeacherName;
    }

    public String getDayOfWeek() {
        return dayOfWeek;
    }

    public void setDayOfWeek(String dayOfWeek) {
        this.dayOfWeek = dayOfWeek;
    }
}
