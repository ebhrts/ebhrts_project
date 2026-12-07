package com.school.fee;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "fee_concerns")
public class FeeConcern {

    public static final String STATUS_PENDING = "Pending";
    public static final String STATUS_UNDER_REVIEW = "Under Review";
    public static final String STATUS_RESOLVED = "Resolved";
    public static final String STATUS_REJECTED = "Rejected";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @Column(name = "concern_category", nullable = false, length = 80)
    private String concernCategory;

    @Column(name = "concern_message", nullable = false, columnDefinition = "TEXT")
    private String concernMessage;

    @Column(nullable = false, length = 30)
    private String status = STATUS_PENDING;

    @Column(name = "teacher_response", columnDefinition = "TEXT")
    private String teacherResponse;

    @Column(name = "responded_by", length = 120)
    private String respondedBy;

    @Column(name = "responded_at")
    private LocalDateTime respondedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public FeeConcern() {}

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        this.updatedAt = now;
        if (this.status == null || this.status.isBlank()) {
            this.status = STATUS_PENDING;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }

    public String getConcernCategory() { return concernCategory; }
    public void setConcernCategory(String concernCategory) { this.concernCategory = concernCategory; }

    public String getConcernMessage() { return concernMessage; }
    public void setConcernMessage(String concernMessage) { this.concernMessage = concernMessage; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getTeacherResponse() { return teacherResponse; }
    public void setTeacherResponse(String teacherResponse) { this.teacherResponse = teacherResponse; }

    public String getRespondedBy() { return respondedBy; }
    public void setRespondedBy(String respondedBy) { this.respondedBy = respondedBy; }

    public LocalDateTime getRespondedAt() { return respondedAt; }
    public void setRespondedAt(LocalDateTime respondedAt) { this.respondedAt = respondedAt; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
