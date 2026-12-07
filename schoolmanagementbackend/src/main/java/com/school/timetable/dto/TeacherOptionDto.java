package com.school.timetable.dto;

import java.util.List;

public class TeacherOptionDto {

    private Long id;
    private String employeeCode;
    private String fullName;
    private List<String> subjects;
    private String classTeacherFor;

    public TeacherOptionDto() {
    }

    public TeacherOptionDto(
            Long id,
            String employeeCode,
            String fullName,
            List<String> subjects,
            String classTeacherFor) {
        this.id = id;
        this.employeeCode = employeeCode;
        this.fullName = fullName;
        this.subjects = subjects;
        this.classTeacherFor = classTeacherFor;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getEmployeeCode() {
        return employeeCode;
    }

    public void setEmployeeCode(String employeeCode) {
        this.employeeCode = employeeCode;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public List<String> getSubjects() {
        return subjects;
    }

    public void setSubjects(List<String> subjects) {
        this.subjects = subjects;
    }

    public String getClassTeacherFor() {
        return classTeacherFor;
    }

    public void setClassTeacherFor(String classTeacherFor) {
        this.classTeacherFor = classTeacherFor;
    }
}
