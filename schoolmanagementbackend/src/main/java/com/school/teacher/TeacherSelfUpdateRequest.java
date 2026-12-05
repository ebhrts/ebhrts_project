package com.school.teacher;

/**
 * Request payload for a logged-in teacher updating their own editable profile details.
 */
public class TeacherSelfUpdateRequest {

    private String email;
    private String phone;
    private String qualification;
    private String newPassword;

    public TeacherSelfUpdateRequest() {
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getQualification() {
        return qualification;
    }

    public void setQualification(String qualification) {
        this.qualification = qualification;
    }

    public String getNewPassword() {
        return newPassword;
    }

    public void setNewPassword(String newPassword) {
        this.newPassword = newPassword;
    }
}
