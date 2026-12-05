package com.school.teacher;

import com.school.student.Student;

/**
 * Safe read-only projection of a student assigned to a class teacher's class.
 */
public class ClassStudentDto {

    private Long id;
    private String idCardNumber;
    private String firstName;
    private String lastName;
    private String fullName;
    private String studentClass;
    private String gender;
    private String dateOfBirth;
    private String phoneNumber;
    private String fatherName;
    private String motherName;
    private String address;

    public ClassStudentDto() {
    }

    public static ClassStudentDto fromStudent(Student student) {
        ClassStudentDto dto = new ClassStudentDto();
        dto.setId(student.getId());
        dto.setIdCardNumber(student.getIdCardNumber());
        dto.setFirstName(student.getFirstName());
        dto.setLastName(student.getLastName());
        String first = student.getFirstName() != null ? student.getFirstName().trim() : "";
        String last = student.getLastName() != null ? student.getLastName().trim() : "";
        dto.setFullName((first + " " + last).trim());
        dto.setStudentClass(student.getStudentClass());
        dto.setGender(student.getGender());
        dto.setDateOfBirth(student.getDateOfBirth() != null ? student.getDateOfBirth().toString() : null);
        dto.setPhoneNumber(student.getPhoneNumber());
        dto.setFatherName(student.getFatherName());
        dto.setMotherName(student.getMotherName());
        dto.setAddress(student.getAddress());
        return dto;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getIdCardNumber() {
        return idCardNumber;
    }

    public void setIdCardNumber(String idCardNumber) {
        this.idCardNumber = idCardNumber;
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

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getStudentClass() {
        return studentClass;
    }

    public void setStudentClass(String studentClass) {
        this.studentClass = studentClass;
    }

    public String getGender() {
        return gender;
    }

    public void setGender(String gender) {
        this.gender = gender;
    }

    public String getDateOfBirth() {
        return dateOfBirth;
    }

    public void setDateOfBirth(String dateOfBirth) {
        this.dateOfBirth = dateOfBirth;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public String getFatherName() {
        return fatherName;
    }

    public void setFatherName(String fatherName) {
        this.fatherName = fatherName;
    }

    public String getMotherName() {
        return motherName;
    }

    public void setMotherName(String motherName) {
        this.motherName = motherName;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }
}
