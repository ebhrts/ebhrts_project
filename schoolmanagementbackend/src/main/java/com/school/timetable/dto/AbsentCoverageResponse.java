package com.school.timetable.dto;

import java.util.List;

public class AbsentCoverageResponse {

    private String absentTeacherName;
    private String dayOfWeek;
    private int totalAffectedPeriods;
    private List<AbsentCoverageSlotDto> slots;

    public AbsentCoverageResponse() {
    }

    public AbsentCoverageResponse(
            String absentTeacherName,
            String dayOfWeek,
            int totalAffectedPeriods,
            List<AbsentCoverageSlotDto> slots) {
        this.absentTeacherName = absentTeacherName;
        this.dayOfWeek = dayOfWeek;
        this.totalAffectedPeriods = totalAffectedPeriods;
        this.slots = slots;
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

    public List<AbsentCoverageSlotDto> getSlots() {
        return slots;
    }

    public void setSlots(List<AbsentCoverageSlotDto> slots) {
        this.slots = slots;
    }
}
