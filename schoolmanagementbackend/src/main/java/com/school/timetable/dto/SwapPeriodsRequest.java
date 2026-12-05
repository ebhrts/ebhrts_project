package com.school.timetable.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class SwapPeriodsRequest {

    @NotBlank(message = "Class name is required")
    private String className;

    @NotBlank(message = "Day of week is required")
    private String dayOfWeek;

    @NotNull(message = "First period number is required")
    @Min(value = 1, message = "Period number must be between 1 and 7")
    @Max(value = 7, message = "Period number must be between 1 and 7")
    private Integer period1;

    @NotNull(message = "Second period number is required")
    @Min(value = 1, message = "Period number must be between 1 and 7")
    @Max(value = 7, message = "Period number must be between 1 and 7")
    private Integer period2;

    public SwapPeriodsRequest() {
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

    public Integer getPeriod1() {
        return period1;
    }

    public void setPeriod1(Integer period1) {
        this.period1 = period1;
    }

    public Integer getPeriod2() {
        return period2;
    }

    public void setPeriod2(Integer period2) {
        this.period2 = period2;
    }
}
