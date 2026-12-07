package com.school.attendance.dto;

public class AssignedClassResponse {

    private Long teacherId;
    private String teacherName;
    private String assignedClass;
    private boolean hasAssignedClass;
    private String message;

    public Long getTeacherId() {
        return teacherId;
    }

    public void setTeacherId(Long teacherId) {
        this.teacherId = teacherId;
    }

    public String getTeacherName() {
        return teacherName;
    }

    public void setTeacherName(String teacherName) {
        this.teacherName = teacherName;
    }

    public String getAssignedClass() {
        return assignedClass;
    }

    public void setAssignedClass(String assignedClass) {
        this.assignedClass = assignedClass;
    }

    public boolean isHasAssignedClass() {
        return hasAssignedClass;
    }

    public void setHasAssignedClass(boolean hasAssignedClass) {
        this.hasAssignedClass = hasAssignedClass;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
