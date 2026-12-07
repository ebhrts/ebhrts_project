package com.school.teacher;

/**
 * Current holder of a class representative role for a class teacher's class.
 */
public class ClassRepresentativeDto {

    private String roleType;
    private String roleLabel;
    private Long studentId;
    private String studentName;
    private String idCardNumber;

    public ClassRepresentativeDto() {
    }

    public ClassRepresentativeDto(
            String roleType,
            String roleLabel,
            Long studentId,
            String studentName,
            String idCardNumber) {
        this.roleType = roleType;
        this.roleLabel = roleLabel;
        this.studentId = studentId;
        this.studentName = studentName;
        this.idCardNumber = idCardNumber;
    }

    public String getRoleType() {
        return roleType;
    }

    public void setRoleType(String roleType) {
        this.roleType = roleType;
    }

    public String getRoleLabel() {
        return roleLabel;
    }

    public void setRoleLabel(String roleLabel) {
        this.roleLabel = roleLabel;
    }

    public Long getStudentId() {
        return studentId;
    }

    public void setStudentId(Long studentId) {
        this.studentId = studentId;
    }

    public String getStudentName() {
        return studentName;
    }

    public void setStudentName(String studentName) {
        this.studentName = studentName;
    }

    public String getIdCardNumber() {
        return idCardNumber;
    }

    public void setIdCardNumber(String idCardNumber) {
        this.idCardNumber = idCardNumber;
    }
}
