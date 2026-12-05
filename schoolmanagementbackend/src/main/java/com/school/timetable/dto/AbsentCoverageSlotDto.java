package com.school.timetable.dto;

import java.util.List;

public class AbsentCoverageSlotDto {

    private String className;
    private String dayOfWeek;
    private Integer periodNumber;
    private String timing;
    private String subject;
    private String currentSubstitute;
    private List<String> freeTeachers;

    public AbsentCoverageSlotDto() {
    }

    public AbsentCoverageSlotDto(
            String className,
            String dayOfWeek,
            Integer periodNumber,
            String timing,
            String subject,
            String currentSubstitute,
            List<String> freeTeachers) {
        this.className = className;
        this.dayOfWeek = dayOfWeek;
        this.periodNumber = periodNumber;
        this.timing = timing;
        this.subject = subject;
        this.currentSubstitute = currentSubstitute;
        this.freeTeachers = freeTeachers;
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

    public String getTiming() {
        return timing;
    }

    public void setTiming(String timing) {
        this.timing = timing;
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public String getCurrentSubstitute() {
        return currentSubstitute;
    }

    public void setCurrentSubstitute(String currentSubstitute) {
        this.currentSubstitute = currentSubstitute;
    }

    public List<String> getFreeTeachers() {
        return freeTeachers;
    }

    public void setFreeTeachers(List<String> freeTeachers) {
        this.freeTeachers = freeTeachers;
    }
}
