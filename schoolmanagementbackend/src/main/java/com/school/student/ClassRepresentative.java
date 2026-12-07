package com.school.student;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "class_representatives")
public class ClassRepresentative {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "class_name", length = 50)
    private String className;

    @Column(name = "role_type", length = 100)
    private String roleType;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @Column(name = "assigned_by_teacher_id")
    private Long assignedByTeacherId;

    public ClassRepresentative() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getClassName() {
        return className;
    }

    public void setClassName(String className) {
        this.className = className;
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

    public Long getAssignedByTeacherId() {
        return assignedByTeacherId;
    }

    public void setAssignedByTeacherId(Long assignedByTeacherId) {
        this.assignedByTeacherId = assignedByTeacherId;
    }
}
