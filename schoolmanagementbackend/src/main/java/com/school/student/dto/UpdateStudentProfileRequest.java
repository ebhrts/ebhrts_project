package com.school.student.dto;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.LinkedHashSet;
import java.util.Set;

public class UpdateStudentProfileRequest {

    @NotBlank(message = "First name is required.")
    @Size(max = 100, message = "First name must not exceed 100 characters.")
    private String firstName;

    @NotBlank(message = "Last name is required.")
    @Size(max = 100, message = "Last name must not exceed 100 characters.")
    private String lastName;

    @NotBlank(message = "Phone number is required.")
    @Size(max = 30, message = "Phone number must not exceed 30 characters.")
    private String phone;

    @NotBlank(message = "Father's name is required.")
    @Size(max = 150, message = "Father's name must not exceed 150 characters.")
    private String father;

    @NotBlank(message = "Mother's name is required.")
    @Size(max = 150, message = "Mother's name must not exceed 150 characters.")
    private String mother;

    @NotBlank(message = "Date of birth is required.")
    private String dob;

    @NotBlank(message = "Gender is required.")
    @Size(max = 20, message = "Gender must not exceed 20 characters.")
    private String gender;

    @NotBlank(message = "Address is required.")
    @Size(max = 1000, message = "Address must not exceed 1000 characters.")
    private String address;

    private final Set<String> extraFields = new LinkedHashSet<>();

    public UpdateStudentProfileRequest() {
    }

    @JsonAnySetter
    public void handleUnknownField(String key, Object value) {
        if (key != null && !key.isBlank()) {
            extraFields.add(key);
        }
    }

    public String getFirstName() {
        return firstName;
    }

    public void setFirstName(String firstName) {
        this.firstName = firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public void setLastName(String lastName) {
        this.lastName = lastName;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getFather() {
        return father;
    }

    public void setFather(String father) {
        this.father = father;
    }

    public String getMother() {
        return mother;
    }

    public void setMother(String mother) {
        this.mother = mother;
    }

    public String getDob() {
        return dob;
    }

    public void setDob(String dob) {
        this.dob = dob;
    }

    public String getGender() {
        return gender;
    }

    public void setGender(String gender) {
        this.gender = gender;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public Set<String> getExtraFields() {
        return extraFields;
    }
}
