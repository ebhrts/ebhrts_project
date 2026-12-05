package com.school.timetable.dto;

import java.util.List;

public class AvailableTeachersResponse {

    private String className;
    private String dayOfWeek;
    private Integer periodNumber;
    private String timing;
    private String subject;
    private String absentTeacher;
    private String currentSubstitute;
    private List<String> availableTeachers;

    public AvailableTeachersResponse() {
    }

    public AvailableTeachersResponse(
            String className,
            String dayOfWeek,
            Integer periodNumber,
            String timing,
            String subject,
            String absentTeacher,
            String currentSubstitute,
            List<String> availableTeachers) {
        this.className = className;
        this.dayOfWeek = dayOfWeek;
        this.periodNumber = periodNumber;
        this.timing = timing;
        this.subject = subject;
        this.absentTeacher = absentTeacher;
        this.currentSubstitute = currentSubstitute;
        this.availableTeachers = availableTeachers;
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

    public String getAbsentTeacher() {
        return absentTeacher;
    }

    public void setAbsentTeacher(String absentTeacher) {
        this.absentTeacher = absentTeacher;
    }

    public String getCurrentSubstitute() {
        return currentSubstitute;
    }

    public void setCurrentSubstitute(String currentSubstitute) {
        this.currentSubstitute = currentSubstitute;
    }

    public List<String> getAvailableTeachers() {
        return availableTeachers;
    }

    public void setAvailableTeachers(List<String> availableTeachers) {
        this.availableTeachers = availableTeachers;
    }
}
