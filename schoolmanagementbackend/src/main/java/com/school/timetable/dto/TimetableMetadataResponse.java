package com.school.timetable.dto;

import java.util.List;
import java.util.Map;

public class TimetableMetadataResponse {

    private String academicYear;
    private String shortBreak;
    private String lunchBreak;
    private List<String> classes;
    private List<String> days;
    private List<String> timings;
    private List<String> teachers;
    private List<String> scheduledTeachers;
    private List<TeacherOptionDto> teacherDetails;
    private List<String> commonSubjects;
    private Map<String, List<String>> subjectsByClass;

    public TimetableMetadataResponse() {
    }

    public TimetableMetadataResponse(
            String academicYear,
            String shortBreak,
            String lunchBreak,
            List<String> classes,
            List<String> days,
            List<String> timings,
            List<String> teachers,
            List<String> scheduledTeachers,
            List<TeacherOptionDto> teacherDetails,
            List<String> commonSubjects,
            Map<String, List<String>> subjectsByClass) {
        this.academicYear = academicYear;
        this.shortBreak = shortBreak;
        this.lunchBreak = lunchBreak;
        this.classes = classes;
        this.days = days;
        this.timings = timings;
        this.teachers = teachers;
        this.scheduledTeachers = scheduledTeachers;
        this.teacherDetails = teacherDetails;
        this.commonSubjects = commonSubjects;
        this.subjectsByClass = subjectsByClass;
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

    public List<String> getClasses() {
        return classes;
    }

    public void setClasses(List<String> classes) {
        this.classes = classes;
    }

    public List<String> getDays() {
        return days;
    }

    public void setDays(List<String> days) {
        this.days = days;
    }

    public List<String> getTimings() {
        return timings;
    }

    public void setTimings(List<String> timings) {
        this.timings = timings;
    }

    public List<String> getTeachers() {
        return teachers;
    }

    public void setTeachers(List<String> teachers) {
        this.teachers = teachers;
    }

    public List<String> getScheduledTeachers() {
        return scheduledTeachers;
    }

    public void setScheduledTeachers(List<String> scheduledTeachers) {
        this.scheduledTeachers = scheduledTeachers;
    }

    public List<TeacherOptionDto> getTeacherDetails() {
        return teacherDetails;
    }

    public void setTeacherDetails(List<TeacherOptionDto> teacherDetails) {
        this.teacherDetails = teacherDetails;
    }

    public List<String> getCommonSubjects() {
        return commonSubjects;
    }

    public void setCommonSubjects(List<String> commonSubjects) {
        this.commonSubjects = commonSubjects;
    }

    public Map<String, List<String>> getSubjectsByClass() {
        return subjectsByClass;
    }

    public void setSubjectsByClass(Map<String, List<String>> subjectsByClass) {
        this.subjectsByClass = subjectsByClass;
    }
}
