package com.school.attendance.dto;

public class AttendanceHistoryDto {

    private Long id;
    private Long studentId;
    private String attendanceDate;
    private String status;
    private Long markedBy;

    public AttendanceHistoryDto() {
    }

    public AttendanceHistoryDto(Long id, Long studentId, String attendanceDate, String status, Long markedBy) {
        this.id = id;
        this.studentId = studentId;
        this.attendanceDate = attendanceDate;
        this.status = status;
        this.markedBy = markedBy;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getStudentId() {
        return studentId;
    }

    public void setStudentId(Long studentId) {
        this.studentId = studentId;
    }

    public String getAttendanceDate() {
        return attendanceDate;
    }

    public void setAttendanceDate(String attendanceDate) {
        this.attendanceDate = attendanceDate;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Long getMarkedBy() {
        return markedBy;
    }

    public void setMarkedBy(Long markedBy) {
        this.markedBy = markedBy;
    }
}
