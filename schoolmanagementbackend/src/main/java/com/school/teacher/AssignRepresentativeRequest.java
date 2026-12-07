package com.school.teacher;

/**
 * Request payload to assign or clear a class representative role in the logged-in teacher's class.
 */
public class AssignRepresentativeRequest {

    private String roleType;
    private Long studentId;

    public AssignRepresentativeRequest() {
    }

    public String getRoleType() {
        return roleType;
    }

    public void setRoleType(String roleType) {
        this.roleType = roleType;
    }

    public Long getStudentId() {
        return studentId;
    }

    public void setStudentId(Long studentId) {
        this.studentId = studentId;
    }
}
