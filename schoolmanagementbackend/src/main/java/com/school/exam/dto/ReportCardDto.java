package com.school.exam.dto;

import java.math.BigDecimal;
import java.util.List;

public class ReportCardDto {
    private String schoolName;
    private String academicYear;
    private Long studentId;
    private String studentName;
    private String rollNumber;
    private String className;
    private String section;
    private String examName;
    private String examDate;
    private List<ReportCardSubjectDto> subjects;
    private BigDecimal totalMarksObtained;
    private Integer totalMaxMarks;
    private BigDecimal overallPercentage;
    private String overallGrade;
    private String resultStatus;
    private Integer rank;
    private String teacherRemarks;

    public static class ReportCardSubjectDto {
        private String subject;
        private Integer maxMarks;
        private BigDecimal marksObtained;
        private BigDecimal percentage;
        private String grade;
        private String status;
        private String remarks;

        public String getSubject() {
            return subject;
        }

        public void setSubject(String subject) {
            this.subject = subject;
        }

        public Integer getMaxMarks() {
            return maxMarks;
        }

        public void setMaxMarks(Integer maxMarks) {
            this.maxMarks = maxMarks;
        }

        public BigDecimal getMarksObtained() {
            return marksObtained;
        }

        public void setMarksObtained(BigDecimal marksObtained) {
            this.marksObtained = marksObtained;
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

        public String getRemarks() {
            return remarks;
        }

        public void setRemarks(String remarks) {
            this.remarks = remarks;
        }
    }

    public String getSchoolName() {
        return schoolName;
    }

    public void setSchoolName(String schoolName) {
        this.schoolName = schoolName;
    }

    public String getAcademicYear() {
        return academicYear;
    }

    public void setAcademicYear(String academicYear) {
        this.academicYear = academicYear;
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

    public String getRollNumber() {
        return rollNumber;
    }

    public void setRollNumber(String rollNumber) {
        this.rollNumber = rollNumber;
    }

    public String getClassName() {
        return className;
    }

    public void setClassName(String className) {
        this.className = className;
    }

    public String getSection() {
        return section;
    }

    public void setSection(String section) {
        this.section = section;
    }

    public String getExamName() {
        return examName;
    }

    public void setExamName(String examName) {
        this.examName = examName;
    }

    public String getExamDate() {
        return examDate;
    }

    public void setExamDate(String examDate) {
        this.examDate = examDate;
    }

    public List<ReportCardSubjectDto> getSubjects() {
        return subjects;
    }

    public void setSubjects(List<ReportCardSubjectDto> subjects) {
        this.subjects = subjects;
    }

    public BigDecimal getTotalMarksObtained() {
        return totalMarksObtained;
    }

    public void setTotalMarksObtained(BigDecimal totalMarksObtained) {
        this.totalMarksObtained = totalMarksObtained;
    }

    public Integer getTotalMaxMarks() {
        return totalMaxMarks;
    }

    public void setTotalMaxMarks(Integer totalMaxMarks) {
        this.totalMaxMarks = totalMaxMarks;
    }

    public BigDecimal getOverallPercentage() {
        return overallPercentage;
    }

    public void setOverallPercentage(BigDecimal overallPercentage) {
        this.overallPercentage = overallPercentage;
    }

    public String getOverallGrade() {
        return overallGrade;
    }

    public void setOverallGrade(String overallGrade) {
        this.overallGrade = overallGrade;
    }

    public String getResultStatus() {
        return resultStatus;
    }

    public void setResultStatus(String resultStatus) {
        this.resultStatus = resultStatus;
    }

    public Integer getRank() {
        return rank;
    }

    public void setRank(Integer rank) {
        this.rank = rank;
    }

    public String getTeacherRemarks() {
        return teacherRemarks;
    }

    public void setTeacherRemarks(String teacherRemarks) {
        this.teacherRemarks = teacherRemarks;
    }
}
