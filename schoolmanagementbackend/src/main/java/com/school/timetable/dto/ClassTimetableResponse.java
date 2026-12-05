package com.school.timetable.dto;

import java.util.List;

public class ClassTimetableResponse {

    private String className;
    private String academicYear;
    private String shortBreak;
    private String lunchBreak;
    private List<String> timings;
    private List<DayScheduleDto> days;

    public ClassTimetableResponse() {
    }

    public ClassTimetableResponse(
            String className,
            String academicYear,
            String shortBreak,
            String lunchBreak,
            List<String> timings,
            List<DayScheduleDto> days) {
        this.className = className;
        this.academicYear = academicYear;
        this.shortBreak = shortBreak;
        this.lunchBreak = lunchBreak;
        this.timings = timings;
        this.days = days;
    }

    public String getClassName() {
        return className;
    }

    public void setClassName(String className) {
        this.className = className;
    }

    public String getAcademicYear() {
        return academicYear;
    }

    public void setAcademicYear(String academicYear) {
        this.academicYear = academicYear;
    }

    public String getShortBreak() {
        return shortBreak;
    }

    public void setShortBreak(String shortBreak) {
        this.shortBreak = shortBreak;
    }

    public String getLunchBreak() {
        return lunchBreak;
    }

    public void setLunchBreak(String lunchBreak) {
        this.lunchBreak = lunchBreak;
    }

    public List<String> getTimings() {
        return timings;
    }

    public void setTimings(List<String> timings) {
        this.timings = timings;
    }

    public List<DayScheduleDto> getDays() {
        return days;
    }

    public void setDays(List<DayScheduleDto> days) {
        this.days = days;
    }
}
