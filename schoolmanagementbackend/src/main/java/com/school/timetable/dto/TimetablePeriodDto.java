package com.school.timetable.dto;

public class TimetablePeriodDto {

    private Long id;
    private String className;
    private String dayOfWeek;
    private Integer periodNumber;
    private String timing;
    private String subject;
    private String teacherName;
    private String substituteTeacherName;
    private String effectiveTeacherName;

    public TimetablePeriodDto() {
    }

    public TimetablePeriodDto(
            Long id,
            String className,
            String dayOfWeek,
            Integer periodNumber,
            String timing,
            String subject,
            String teacherName,
            String substituteTeacherName,
            String effectiveTeacherName) {
        this.id = id;
        this.className = className;
        this.dayOfWeek = dayOfWeek;
        this.periodNumber = periodNumber;
        this.timing = timing;
        this.subject = subject;
        this.teacherName = teacherName;
        this.substituteTeacherName = substituteTeacherName;
        this.effectiveTeacherName = effectiveTeacherName;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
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

    public String getTeacherName() {
        return teacherName;
    }

    public void setTeacherName(String teacherName) {
        this.teacherName = teacherName;
    }

    public String getSubstituteTeacherName() {
        return substituteTeacherName;
    }

    public void setSubstituteTeacherName(String substituteTeacherName) {
        this.substituteTeacherName = substituteTeacherName;
    }

    public String getEffectiveTeacherName() {
        return effectiveTeacherName;
    }

    public void setEffectiveTeacherName(String effectiveTeacherName) {
        this.effectiveTeacherName = effectiveTeacherName;
    }
}
