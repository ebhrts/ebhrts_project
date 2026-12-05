package com.school.exam;

import java.math.BigDecimal;
import java.util.List;

public class StudentExamResultViewDto {
    private Long examId;
    private String examName;
    private String date;
    private List<SubjectMarkView> subjects;

    public static class SubjectMarkView {
        private String subject;
        private BigDecimal marks;
        private Integer maxMarks;
        private BigDecimal percentage;
        private String grade;
        private String status;

        public String getSubject() {
            return subject;
        }

        public void setSubject(String subject) {
            this.subject = subject;
        }

        public BigDecimal getMarks() {
            return marks;
        }

        public void setMarks(BigDecimal marks) {
            this.marks = marks;
        }

        public Integer getMaxMarks() {
            return maxMarks;
        }

        public void setMaxMarks(Integer maxMarks) {
            this.maxMarks = maxMarks;
        }

        public BigDecimal getPercentage() {
            return percentage;
        }

        public void setPercentage(BigDecimal percentage) {
            this.percentage = percentage;
        }

        public String getGrade() {
            return grade;
        }

        public void setGrade(String grade) {
            this.grade = grade;
        }

        public String getStatus() {
            return status;
        }

        public void setStatus(String status) {
            this.status = status;
        }
    }

    public Long getExamId() {
        return examId;
    }

    public void setExamId(Long examId) {
        this.examId = examId;
    }

    public String getExamName() {
        return examName;
    }

    public void setExamName(String examName) {
        this.examName = examName;
    }

    public String getDate() {
        return date;
    }

    public void setDate(String date) {
        this.date = date;
    }

    public List<SubjectMarkView> getSubjects() {
        return subjects;
    }

    public void setSubjects(List<SubjectMarkView> subjects) {
        this.subjects = subjects;
    }
}
