package com.school.timetable.dto;

import java.util.List;

public class AbsentReplacementResultDto {

    private String absentTeacherName;
    private String dayOfWeek;
    private int totalAffectedPeriods;
    private int coveredPeriods;
    private int uncoveredPeriods;
    private List<TimetablePeriodDto> coveredSlots;
    private List<String> uncoveredMessages;

    public AbsentReplacementResultDto() {
    }

    public AbsentReplacementResultDto(
            String absentTeacherName,
            String dayOfWeek,
            int totalAffectedPeriods,
            int coveredPeriods,
            int uncoveredPeriods,
            List<TimetablePeriodDto> coveredSlots,
            List<String> uncoveredMessages) {
        this.absentTeacherName = absentTeacherName;
        this.dayOfWeek = dayOfWeek;
        this.totalAffectedPeriods = totalAffectedPeriods;
        this.coveredPeriods = coveredPeriods;
        this.uncoveredPeriods = uncoveredPeriods;
        this.coveredSlots = coveredSlots;
        this.uncoveredMessages = uncoveredMessages;
    }

    public String getAbsentTeacherName() {
        return absentTeacherName;
    }

    public void setAbsentTeacherName(String absentTeacherName) {
        this.absentTeacherName = absentTeacherName;
    }

    public String getDayOfWeek() {
        return dayOfWeek;
    }

    public void setDayOfWeek(String dayOfWeek) {
        this.dayOfWeek = dayOfWeek;
    }

    public int getTotalAffectedPeriods() {
        return totalAffectedPeriods;
    }

    public void setTotalAffectedPeriods(int totalAffectedPeriods) {
        this.totalAffectedPeriods = totalAffectedPeriods;
    }

    public int getCoveredPeriods() {
        return coveredPeriods;
    }

    public void setCoveredPeriods(int coveredPeriods) {
        this.coveredPeriods = coveredPeriods;
    }

    public int getUncoveredPeriods() {
        return uncoveredPeriods;
    }

    public void setUncoveredPeriods(int uncoveredPeriods) {
        this.uncoveredPeriods = uncoveredPeriods;
    }

    public List<TimetablePeriodDto> getCoveredSlots() {
        return coveredSlots;
    }

    public void setCoveredSlots(List<TimetablePeriodDto> coveredSlots) {
        this.coveredSlots = coveredSlots;
    }

    public List<String> getUncoveredMessages() {
        return uncoveredMessages;
    }

    public void setUncoveredMessages(List<String> uncoveredMessages) {
        this.uncoveredMessages = uncoveredMessages;
    }
}
