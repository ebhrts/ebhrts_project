package com.school.timetable.dto;

public class TeacherPeriodDto {

    private String dayOfWeek;
    private Integer periodNumber;
    private String startTime;
    private String endTime;
    private String timing;
    private String className;
    private String subject;
    private boolean substitute;

    public TeacherPeriodDto() {
    }

    public TeacherPeriodDto(
            String dayOfWeek,
            Integer periodNumber,
            String timing,
            String className,
            String subject,
            boolean substitute) {
        this(dayOfWeek, periodNumber, "", "", timing, className, subject, substitute);
    }

    public TeacherPeriodDto(
            String dayOfWeek,
            Integer periodNumber,
            String startTime,
            String endTime,
            String timing,
            String className,
            String subject,
            boolean substitute) {
        this.dayOfWeek = dayOfWeek;
        this.periodNumber = periodNumber;
        this.startTime = startTime;
        this.endTime = endTime;
        this.timing = timing;
        this.className = className;
        this.subject = subject;
        this.substitute = substitute;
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

    public String getClassName() {
        return className;
    }

    public void setClassName(String className) {
        this.className = className;
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public boolean isSubstitute() {
        return substitute;
    }

    public void setSubstitute(boolean substitute) {
        this.substitute = substitute;
    }

    public String getStartTime() {
        return startTime;
    }

    public void setStartTime(String startTime) {
        this.startTime = startTime;
    }

    public String getEndTime() {
        return endTime;
    }

    public void setEndTime(String endTime) {
        this.endTime = endTime;
    }
}
