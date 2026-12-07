package com.school.exam.dto;

public class ExamPermissionDto {
    private boolean canCreateExam;
    private boolean classTeacher;
    private String assignedClass;
    private String assignedSection;
    private String classTeacherFor;
    private String message;

    public boolean isCanCreateExam() {
        return canCreateExam;
    }

    public void setCanCreateExam(boolean canCreateExam) {
        this.canCreateExam = canCreateExam;
    }

    public boolean isClassTeacher() {
        return classTeacher;
    }

    public void setClassTeacher(boolean classTeacher) {
        this.classTeacher = classTeacher;
    }

    public String getAssignedClass() {
        return assignedClass;
    }

    public void setAssignedClass(String assignedClass) {
        this.assignedClass = assignedClass;
    }

    public String getAssignedSection() {
        return assignedSection;
    }

    public void setAssignedSection(String assignedSection) {
        this.assignedSection = assignedSection;
    }

    public String getClassTeacherFor() {
        return classTeacherFor;
    }

    public void setClassTeacherFor(String classTeacherFor) {
        this.classTeacherFor = classTeacherFor;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
