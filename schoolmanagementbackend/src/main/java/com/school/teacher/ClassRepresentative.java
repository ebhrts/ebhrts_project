package com.school.teacher;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "class_representatives",
        uniqueConstraints = {
                @UniqueConstraint(name = "uq_class_rep_class_role", columnNames = {"class_name", "role_type"}),
                @UniqueConstraint(name = "uq_class_rep_class_student", columnNames = {"class_name", "student_id"})
        }
)
public class ClassRepresentative {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "class_name", nullable = false, length = 50)
    private String className;

    @Column(name = "role_type", nullable = false, length = 50)
    private String roleType;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @Column(name = "assigned_by_teacher_id")
    private Long assignedByTeacherId;

    @Column(name = "assigned_at", nullable = false)
    private LocalDateTime assignedAt;

    public ClassRepresentative() {
    }

    @PrePersist
    protected void onCreate() {
        if (this.assignedAt == null) {
            this.assignedAt = LocalDateTime.now();
        }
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

    public LocalDateTime getAssignedAt() {
        return assignedAt;
    }

    public void setAssignedAt(LocalDateTime assignedAt) {
        this.assignedAt = assignedAt;
    }
}
