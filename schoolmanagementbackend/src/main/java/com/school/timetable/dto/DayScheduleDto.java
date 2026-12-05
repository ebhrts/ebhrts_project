package com.school.timetable.dto;

import java.util.List;

public class DayScheduleDto {

    private String day;
    private List<TimetablePeriodDto> periods;

    public DayScheduleDto() {
    }

    public DayScheduleDto(String day, List<TimetablePeriodDto> periods) {
        this.day = day;
        this.periods = periods;
    }

    public String getDay() {
        return day;
    }

    public void setDay(String day) {
        this.day = day;
    }

    public List<TimetablePeriodDto> getPeriods() {
        return periods;
    }

    public void setPeriods(List<TimetablePeriodDto> periods) {
        this.periods = periods;
    }
}
