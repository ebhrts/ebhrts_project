package com.school.attendance.dto;

public class AttendanceConcernDto {

    private Long id;
    private String concernRef;
    private Long attendanceId;
    private String attendanceDate;
    private Long studentId;
    private String rollNo;
    private String studentName;
    private String className;
    private String recordedStatus;
    private String currentAttendanceStatus;
    private String description;
    private Long assignedTeacherId;
    private String assignedTeacherName;
    private String concernStatus;
    private String teacherResponse;
    private String createdAt;
    private String updatedAt;
    private String resolvedAt;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getConcernRef() {
        return concernRef;
    }

    public void setConcernRef(String concernRef) {
        this.concernRef = concernRef;
    }

    public Long getAttendanceId() {
        return attendanceId;
    }

    public void setAttendanceId(Long attendanceId) {
        this.attendanceId = attendanceId;
    }

    public String getAttendanceDate() {
        return attendanceDate;
    }

    public void setAttendanceDate(String attendanceDate) {
        this.attendanceDate = attendanceDate;
    }

    public Long getStudentId() {
        return studentId;
    }

    public void setStudentId(Long studentId) {
        this.studentId = studentId;
    }

    public String getRollNo() {
        return rollNo;
    }

    public void setRollNo(String rollNo) {
        this.rollNo = rollNo;
    }

    public String getStudentName() {
        return studentName;
    }

    public void setStudentName(String studentName) {
        this.studentName = studentName;
    }

    public String getClassName() {
        return className;
    }

    public void setClassName(String className) {
        this.className = className;
    }

    public String getRecordedStatus() {
        return recordedStatus;
    }

    public void setRecordedStatus(String recordedStatus) {
        this.recordedStatus = recordedStatus;
    }

    public String getCurrentAttendanceStatus() {
        return currentAttendanceStatus;
    }

    public void setCurrentAttendanceStatus(String currentAttendanceStatus) {
        this.currentAttendanceStatus = currentAttendanceStatus;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Long getAssignedTeacherId() {
        return assignedTeacherId;
    }

    public void setAssignedTeacherId(Long assignedTeacherId) {
        this.assignedTeacherId = assignedTeacherId;
    }

    public String getAssignedTeacherName() {
        return assignedTeacherName;
    }

    public void setAssignedTeacherName(String assignedTeacherName) {
        this.assignedTeacherName = assignedTeacherName;
    }

    public String getConcernStatus() {
        return concernStatus;
    }

    public void setConcernStatus(String concernStatus) {
        this.concernStatus = concernStatus;
    }

    public String getTeacherResponse() {
        return teacherResponse;
    }

    public void setTeacherResponse(String teacherResponse) {
        this.teacherResponse = teacherResponse;
    }

    public String getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(String createdAt) {
        this.createdAt = createdAt;
    }

    public String getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(String updatedAt) {
        this.updatedAt = updatedAt;
    }

    public String getResolvedAt() {
        return resolvedAt;
    }

    public void setResolvedAt(String resolvedAt) {
        this.resolvedAt = resolvedAt;
    }
}
