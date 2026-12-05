package com.school.admin.dto;

public class DashboardStatsDto {

    private long totalAdmissions;
    private long totalTeachers;
    private long totalStudents;

    public DashboardStatsDto() {
    }

    public DashboardStatsDto(long totalAdmissions, long totalTeachers, long totalStudents) {
        this.totalAdmissions = totalAdmissions;
        this.totalTeachers = totalTeachers;
        this.totalStudents = totalStudents;
    }

    public long getTotalAdmissions() {
        return totalAdmissions;
    }

    public void setTotalAdmissions(long totalAdmissions) {
        this.totalAdmissions = totalAdmissions;
    }

    public long getTotalTeachers() {
        return totalTeachers;
    }

    public void setTotalTeachers(long totalTeachers) {
        this.totalTeachers = totalTeachers;
    }

    public long getTotalStudents() {
        return totalStudents;
    }

    public void setTotalStudents(long totalStudents) {
        this.totalStudents = totalStudents;
    }
}
