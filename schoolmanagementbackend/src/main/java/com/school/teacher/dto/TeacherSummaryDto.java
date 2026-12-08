package com.school.teacher.dto;

import java.util.List;

public class TeacherSummaryDto {

    private Long id;
    private String employeeCode;
    private String fullName;
    private List<String> subjects;
    private String classTeacherFor;
    private String phone;

    public TeacherSummaryDto() {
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

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }
}
