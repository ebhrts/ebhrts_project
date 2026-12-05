package com.school.timetable.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class SubstituteRequest {

    @NotBlank(message = "Class name is required")
    private String className;

    @NotBlank(message = "Day of week is required")
    private String dayOfWeek;

    @NotNull(message = "Period number is required")
    @Min(value = 1, message = "Period number must be between 1 and 7")
    @Max(value = 7, message = "Period number must be between 1 and 7")
    private Integer periodNumber;

    private String substituteTeacherName;

    public SubstituteRequest() {
    }

    public String getClassName() {
        return className;
    }

    public void setClassName(String className) {
        this.className = className;
    }

    public String getDayOfWeek() {
        return dayOfWeek;
    }

    public void setDayOfWeek(String dayOfWeek) {
        this.dayOfWeek = dayOfWeek;
    }

    public Integer getPeriodNumber() {
        return periodNumber;
    }

    public void setPeriodNumber(Integer periodNumber) {
        this.periodNumber = periodNumber;
    }

    public String getSubstituteTeacherName() {
        return substituteTeacherName;
    }

    public void setSubstituteTeacherName(String substituteTeacherName) {
        this.substituteTeacherName = substituteTeacherName;
    }
}
