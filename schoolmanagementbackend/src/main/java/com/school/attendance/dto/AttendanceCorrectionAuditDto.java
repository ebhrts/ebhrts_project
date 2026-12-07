package com.school.attendance.dto;

public class AttendanceCorrectionAuditDto {

    private Long id;
    private Long attendanceId;
    private Long concernId;
    private String previousStatus;
    private String updatedStatus;
    private Long updatedByTeacherId;
    private String updatedByTeacherName;
    private String correctionReason;
    private String correctedAt;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getAttendanceId() {
        return attendanceId;
    }

    public void setAttendanceId(Long attendanceId) {
        this.attendanceId = attendanceId;
    }

    public Long getConcernId() {
        return concernId;
    }

    public void setConcernId(Long concernId) {
        this.concernId = concernId;
    }

    public String getPreviousStatus() {
        return previousStatus;
    }

    public void setPreviousStatus(String previousStatus) {
        this.previousStatus = previousStatus;
    }

    public String getUpdatedStatus() {
        return updatedStatus;
    }

    public void setUpdatedStatus(String updatedStatus) {
        this.updatedStatus = updatedStatus;
    }

    public Long getUpdatedByTeacherId() {
        return updatedByTeacherId;
    }

    public void setUpdatedByTeacherId(Long updatedByTeacherId) {
        this.updatedByTeacherId = updatedByTeacherId;
    }

    public String getUpdatedByTeacherName() {
        return updatedByTeacherName;
    }

    public void setUpdatedByTeacherName(String updatedByTeacherName) {
        this.updatedByTeacherName = updatedByTeacherName;
    }

    public String getCorrectionReason() {
        return correctionReason;
    }

    public void setCorrectionReason(String correctionReason) {
        this.correctionReason = correctionReason;
    }

    public String getCorrectedAt() {
        return correctedAt;
    }

    public void setCorrectedAt(String correctedAt) {
        this.correctedAt = correctedAt;
    }
}
