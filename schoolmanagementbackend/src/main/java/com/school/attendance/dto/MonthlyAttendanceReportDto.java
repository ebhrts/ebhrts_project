package com.school.attendance.dto;

import java.util.List;

public class MonthlyAttendanceReportDto {

    private String className;
    private String month;
    private int totalStudents;
    private int totalSchoolDays;
    private int presentRecords;
    private int absentRecords;
    private double averageAttendance;
    private List<MonthlyStudentReportDto> students = List.of();

    public MonthlyAttendanceReportDto() {
    }

    public String getClassName() {
        return className;
    }

    public void setClassName(String className) {
        this.className = className;
    }

    public String getMonth() {
        return month;
    }

    public void setMonth(String month) {
        this.month = month;
    }

    public int getTotalStudents() {
        return totalStudents;
    }

    public void setTotalStudents(int totalStudents) {
        this.totalStudents = totalStudents;
    }

    public int getTotalSchoolDays() {
        return totalSchoolDays;
    }

    public void setTotalSchoolDays(int totalSchoolDays) {
        this.totalSchoolDays = totalSchoolDays;
    }

    public int getPresentRecords() {
        return presentRecords;
    }

    public void setPresentRecords(int presentRecords) {
        this.presentRecords = presentRecords;
    }

    public int getAbsentRecords() {
        return absentRecords;
    }

    public void setAbsentRecords(int absentRecords) {
        this.absentRecords = absentRecords;
    }

    public double getAverageAttendance() {
        return averageAttendance;
    }

    public void setAverageAttendance(double averageAttendance) {
        this.averageAttendance = averageAttendance;
    }

    public List<MonthlyStudentReportDto> getStudents() {
        return students;
    }

    public void setStudents(List<MonthlyStudentReportDto> students) {
        this.students = students;
    }
}
