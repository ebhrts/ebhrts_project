package com.school.timetable.dto;

import java.util.List;

public class TeacherScheduleResponse {

    private String teacherName;
    private String academicYear;
    private String shortBreak;
    private String lunchBreak;
    private int workingDays;
    private int totalPeriods;
    private int assignedClassCount;
    private List<String> assignedClasses;
    private List<String> timings;
    private List<TeacherPeriodDto> periods;

    public TeacherScheduleResponse() {
    }

    public TeacherScheduleResponse(
            String teacherName,
            String academicYear,
            String shortBreak,
            String lunchBreak,
            int workingDays,
            int totalPeriods,
            int assignedClassCount,
            List<String> assignedClasses,
            List<String> timings,
            List<TeacherPeriodDto> periods) {
        this.teacherName = teacherName;
        this.academicYear = academicYear;
        this.shortBreak = shortBreak;
        this.lunchBreak = lunchBreak;
        this.workingDays = workingDays;
        this.totalPeriods = totalPeriods;
        this.assignedClassCount = assignedClassCount;
        this.assignedClasses = assignedClasses;
        this.timings = timings;
        this.periods = periods;
    }

    public String getTeacherName() {
        return teacherName;
    }

    public void setTeacherName(String teacherName) {
        this.teacherName = teacherName;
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

    public int getWorkingDays() {
        return workingDays;
    }

    public void setWorkingDays(int workingDays) {
        this.workingDays = workingDays;
    }

    public int getTotalPeriods() {
        return totalPeriods;
    }

    public void setTotalPeriods(int totalPeriods) {
        this.totalPeriods = totalPeriods;
    }

    public int getAssignedClassCount() {
        return assignedClassCount;
    }

    public void setAssignedClassCount(int assignedClassCount) {
        this.assignedClassCount = assignedClassCount;
    }

    public List<String> getAssignedClasses() {
        return assignedClasses;
    }

    public void setAssignedClasses(List<String> assignedClasses) {
        this.assignedClasses = assignedClasses;
    }

    public List<String> getTimings() {
        return timings;
    }

    public void setTimings(List<String> timings) {
        this.timings = timings;
    }

    public List<TeacherPeriodDto> getPeriods() {
        return periods;
    }

    public void setPeriods(List<TeacherPeriodDto> periods) {
        this.periods = periods;
    }
}
