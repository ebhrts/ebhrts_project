package com.school.timetable.dto;

import jakarta.validation.constraints.NotBlank;

public class AbsentAllocateTeacherRequest {

    @NotBlank(message = "Absent teacher name is required")
    private String absentTeacherName;

    @NotBlank(message = "Replacement teacher name is required")
    private String replacementTeacherName;

    private String dayOfWeek = "ALL";

    private boolean permanent;

    public AbsentAllocateTeacherRequest() {
    }

    public String getAbsentTeacherName() {
        return absentTeacherName;
    }

    public void setAbsentTeacherName(String absentTeacherName) {
        this.absentTeacherName = absentTeacherName;
    }

    public String getReplacementTeacherName() {
        return replacementTeacherName;
    }

    public void setReplacementTeacherName(String replacementTeacherName) {
        this.replacementTeacherName = replacementTeacherName;
    }

    public String getDayOfWeek() {
        return dayOfWeek;
    }

    public void setDayOfWeek(String dayOfWeek) {
        this.dayOfWeek = dayOfWeek;
    }

    public boolean isPermanent() {
        return permanent;
    }

    public void setPermanent(boolean permanent) {
        this.permanent = permanent;
    }
}
