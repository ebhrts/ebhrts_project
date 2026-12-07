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
    private List<PeriodTimingDto> periodTimings;
    private List<SubjectTeacherMappingDto> subjectMappings;
    private Map<String, SubjectTeacherMappingDto> subjectTeacherMap;
    private Map<String, Map<String, SubjectTeacherMappingDto>> subjectMappingsByClass;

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
        this(academicYear, shortBreak, lunchBreak, classes, days, timings, teachers,
                scheduledTeachers, teacherDetails, commonSubjects, subjectsByClass,
                List.of(), List.of(), Map.of(), Map.of());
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
            Map<String, List<String>> subjectsByClass,
            List<PeriodTimingDto> periodTimings,
            List<SubjectTeacherMappingDto> subjectMappings,
            Map<String, SubjectTeacherMappingDto> subjectTeacherMap) {
        this(academicYear, shortBreak, lunchBreak, classes, days, timings, teachers,
                scheduledTeachers, teacherDetails, commonSubjects, subjectsByClass,
                periodTimings, subjectMappings, subjectTeacherMap, Map.of());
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
            Map<String, List<String>> subjectsByClass,
            List<PeriodTimingDto> periodTimings,
            List<SubjectTeacherMappingDto> subjectMappings,
            Map<String, SubjectTeacherMappingDto> subjectTeacherMap,
            Map<String, Map<String, SubjectTeacherMappingDto>> subjectMappingsByClass) {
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
        this.periodTimings = periodTimings;
        this.subjectMappings = subjectMappings;
        this.subjectTeacherMap = subjectTeacherMap;
        this.subjectMappingsByClass = subjectMappingsByClass;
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

    public List<PeriodTimingDto> getPeriodTimings() {
        return periodTimings;
    }

    public void setPeriodTimings(List<PeriodTimingDto> periodTimings) {
        this.periodTimings = periodTimings;
    }

    public List<SubjectTeacherMappingDto> getSubjectMappings() {
        return subjectMappings;
    }

    public void setSubjectMappings(List<SubjectTeacherMappingDto> subjectMappings) {
        this.subjectMappings = subjectMappings;
    }

    public Map<String, SubjectTeacherMappingDto> getSubjectTeacherMap() {
        return subjectTeacherMap;
    }

    public void setSubjectTeacherMap(Map<String, SubjectTeacherMappingDto> subjectTeacherMap) {
        this.subjectTeacherMap = subjectTeacherMap;
    }

    public Map<String, Map<String, SubjectTeacherMappingDto>> getSubjectMappingsByClass() {
        return subjectMappingsByClass;
    }

    public void setSubjectMappingsByClass(Map<String, Map<String, SubjectTeacherMappingDto>> subjectMappingsByClass) {
        this.subjectMappingsByClass = subjectMappingsByClass;
    }
}
