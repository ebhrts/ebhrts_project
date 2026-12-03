package com.school.admin.dto;

public class AdminProfileDto {

    private String name;
    private String email;
    private String subject;
    private String mobile;

    public AdminProfileDto() {
    }

    public AdminProfileDto(String name, String email, String subject, String mobile) {
        this.name = name;
        this.email = email;
        this.subject = subject;
        this.mobile = mobile;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public String getMobile() {
        return mobile;
    }

    public void setMobile(String mobile) {
        this.mobile = mobile;
    }
}
