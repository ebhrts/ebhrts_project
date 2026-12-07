package com.school.exam.dto;

import java.math.BigDecimal;
import java.util.List;

public class MeritListResponseDto {
    private String examName;
    private String className;
    private String section;
    private int totalStudents;
    private int rankedCount;
    private int absentCount;
    private int incompleteCount;
    private List<MeritListEntryDto> topPerformers;
    private List<MeritListEntryDto> fullMeritList;
    private List<ExcludedStudentDto> excludedStudents;

    public static class MeritListEntryDto {
        private Long studentId;
        private String rollNumber;
        private String studentName;
        private String className;
        private String section;
        private BigDecimal totalMarksObtained;
        private Integer totalMaxMarks;
        private BigDecimal percentage;
        private String overallGrade;
        private String resultStatus;
        private Integer rank;

        public Long getStudentId() {
            return studentId;
        }

        public void setStudentId(Long studentId) {
            this.studentId = studentId;
        }

        public String getRollNumber() {
            return rollNumber;
        }

        public void setRollNumber(String rollNumber) {
            this.rollNumber = rollNumber;
        }

        public String getStudentName() {
            return studentName;
        }

        public void setStudentName(String studentName) {
            this.studentName = studentName;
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

        public BigDecimal getPercentage() {
            return percentage;
        }

        public void setPercentage(BigDecimal percentage) {
            this.percentage = percentage;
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
    }

    public static class ExcludedStudentDto {
        private Long studentId;
        private String rollNumber;
        private String studentName;
        private String reason;
        private int completedSubjects;
        private int totalSubjects;

        public Long getStudentId() {
            return studentId;
        }

        public void setStudentId(Long studentId) {
            this.studentId = studentId;
        }

        public String getRollNumber() {
            return rollNumber;
        }

        public void setRollNumber(String rollNumber) {
            this.rollNumber = rollNumber;
        }

        public String getStudentName() {
            return studentName;
        }

        public void setStudentName(String studentName) {
            this.studentName = studentName;
        }

        public String getReason() {
            return reason;
        }

        public void setReason(String reason) {
            this.reason = reason;
        }

        public int getCompletedSubjects() {
            return completedSubjects;
        }

        public void setCompletedSubjects(int completedSubjects) {
            this.completedSubjects = completedSubjects;
        }

        public int getTotalSubjects() {
            return totalSubjects;
        }

        public void setTotalSubjects(int totalSubjects) {
            this.totalSubjects = totalSubjects;
        }
    }

    public String getExamName() {
        return examName;
    }

    public void setExamName(String examName) {
        this.examName = examName;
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

    public int getTotalStudents() {
        return totalStudents;
    }

    public void setTotalStudents(int totalStudents) {
        this.totalStudents = totalStudents;
    }

    public int getRankedCount() {
        return rankedCount;
    }

    public void setRankedCount(int rankedCount) {
        this.rankedCount = rankedCount;
    }

    public int getAbsentCount() {
        return absentCount;
    }

    public void setAbsentCount(int absentCount) {
        this.absentCount = absentCount;
    }

    public int getIncompleteCount() {
        return incompleteCount;
    }

    public void setIncompleteCount(int incompleteCount) {
        this.incompleteCount = incompleteCount;
    }

    public List<MeritListEntryDto> getTopPerformers() {
        return topPerformers;
    }

    public void setTopPerformers(List<MeritListEntryDto> topPerformers) {
        this.topPerformers = topPerformers;
    }

    public List<MeritListEntryDto> getFullMeritList() {
        return fullMeritList;
    }

    public void setFullMeritList(List<MeritListEntryDto> fullMeritList) {
        this.fullMeritList = fullMeritList;
    }

    public List<ExcludedStudentDto> getExcludedStudents() {
        return excludedStudents;
    }

    public void setExcludedStudents(List<ExcludedStudentDto> excludedStudents) {
        this.excludedStudents = excludedStudents;
    }
}
