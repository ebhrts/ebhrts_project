package com.school.student.diary.dto;

import com.school.student.diary.StudentDiaryEntry;

public class StudentDiaryDto {

    private Long id;
    private Long studentId;
    private String diaryDate;
    private String dayName;
    private String diaryContent;
    private String createdAt;
    private String updatedAt;

    public StudentDiaryDto() {
    }

    public static StudentDiaryDto fromEntity(StudentDiaryEntry entry) {
        StudentDiaryDto dto = new StudentDiaryDto();
        dto.setId(entry.getId());
        dto.setStudentId(entry.getStudent() != null ? entry.getStudent().getId() : null);
        dto.setDiaryDate(entry.getDiaryDate() != null ? entry.getDiaryDate().toString() : "");
        dto.setDayName(entry.getDayName() != null ? entry.getDayName() : "");
        dto.setDiaryContent(entry.getDiaryContent() != null ? entry.getDiaryContent() : "");
        dto.setCreatedAt(entry.getCreatedAt() != null ? entry.getCreatedAt().toString() : "");
        dto.setUpdatedAt(entry.getUpdatedAt() != null ? entry.getUpdatedAt().toString() : "");
        return dto;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getStudentId() {
        return studentId;
    }

    public void setStudentId(Long studentId) {
        this.studentId = studentId;
    }

    public String getDiaryDate() {
        return diaryDate;
    }

    public void setDiaryDate(String diaryDate) {
        this.diaryDate = diaryDate;
    }

    public String getDayName() {
        return dayName;
    }

    public void setDayName(String dayName) {
        this.dayName = dayName;
    }

    public String getDiaryContent() {
        return diaryContent;
    }

    public void setDiaryContent(String diaryContent) {
        this.diaryContent = diaryContent;
    }

    public String getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(String createdAt) {
        this.createdAt = createdAt;
    }

    public String getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(String updatedAt) {
        this.updatedAt = updatedAt;
    }
}
