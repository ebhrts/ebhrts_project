
package com.school.attendance.dto;

public class StudentAttendanceDto {

    private Long studentId;
    private String status;

    public StudentAttendanceDto() {
    }

    public StudentAttendanceDto(Long studentId, String status) {
        this.studentId = studentId;
        this.status = status;
    }

    public Long getStudentId() {
        return studentId;
    }

    public void setStudentId(Long studentId) {
        this.studentId = studentId;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
