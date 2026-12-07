package com.school.exam.dto;

import java.math.BigDecimal;
import java.util.List;

public class ClassPerformanceAnalyticsDto {
    private String examName;
    private String className;
    private String section;
    private String examDate;
    private int totalStudents;
    private int evaluatedStudents;
    private int passedCount;
    private int failedCount;
    private int absentCount;
    private int incompleteCount;
    private BigDecimal classAveragePercentage;
    private BigDecimal highestMarks;
    private Integer highestTotalMaxMarks;
    private BigDecimal lowestMarks;
    private Integer lowestTotalMaxMarks;
    private BigDecimal passPercentage;
    private BigDecimal failPercentage;
    private boolean hasMarksData;
    private List<SubjectPerformanceDto> subjectWisePerformance;
    private List<PerformanceBucketDto> distribution;

    public static class SubjectPerformanceDto {
        private Long examId;
        private String subject;
        private Integer maxMarks;
        private BigDecimal averageMarks;
        private BigDecimal averagePercentage;
        private BigDecimal highestMarks;
        private BigDecimal lowestMarks;
        private int evaluatedCount;
        private int passedCount;
        private int failedCount;
        private int absentCount;
        private int incompleteCount;

        public Long getExamId() {
            return examId;
        }

        public void setExamId(Long examId) {
            this.examId = examId;
        }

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

        public BigDecimal getAverageMarks() {
            return averageMarks;
        }

        public void setAverageMarks(BigDecimal averageMarks) {
            this.averageMarks = averageMarks;
        }

        public BigDecimal getAveragePercentage() {
            return averagePercentage;
        }

        public void setAveragePercentage(BigDecimal averagePercentage) {
            this.averagePercentage = averagePercentage;
        }

        public BigDecimal getHighestMarks() {
            return highestMarks;
        }

        public void setHighestMarks(BigDecimal highestMarks) {
            this.highestMarks = highestMarks;
        }

        public BigDecimal getLowestMarks() {
            return lowestMarks;
        }

        public void setLowestMarks(BigDecimal lowestMarks) {
            this.lowestMarks = lowestMarks;
        }

        public int getEvaluatedCount() {
            return evaluatedCount;
        }

        public void setEvaluatedCount(int evaluatedCount) {
            this.evaluatedCount = evaluatedCount;
        }

        public int getPassedCount() {
            return passedCount;
        }

        public void setPassedCount(int passedCount) {
            this.passedCount = passedCount;
        }

        public int getFailedCount() {
            return failedCount;
        }

        public void setFailedCount(int failedCount) {
            this.failedCount = failedCount;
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
    }

    public static class PerformanceBucketDto {
        private String label;
        private int count;

        public PerformanceBucketDto() {
        }

        public PerformanceBucketDto(String label, int count) {
            this.label = label;
            this.count = count;
        }

        public String getLabel() {
            return label;
        }

        public void setLabel(String label) {
            this.label = label;
        }

        public int getCount() {
            return count;
        }

        public void setCount(int count) {
            this.count = count;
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

    public String getExamDate() {
        return examDate;
    }

    public void setExamDate(String examDate) {
        this.examDate = examDate;
    }

    public int getTotalStudents() {
        return totalStudents;
    }

    public void setTotalStudents(int totalStudents) {
        this.totalStudents = totalStudents;
    }

    public int getEvaluatedStudents() {
        return evaluatedStudents;
    }

    public void setEvaluatedStudents(int evaluatedStudents) {
        this.evaluatedStudents = evaluatedStudents;
    }

    public int getPassedCount() {
        return passedCount;
    }

    public void setPassedCount(int passedCount) {
        this.passedCount = passedCount;
    }

    public int getFailedCount() {
        return failedCount;
    }

    public void setFailedCount(int failedCount) {
        this.failedCount = failedCount;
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

    public BigDecimal getClassAveragePercentage() {
        return classAveragePercentage;
    }

    public void setClassAveragePercentage(BigDecimal classAveragePercentage) {
        this.classAveragePercentage = classAveragePercentage;
    }

    public BigDecimal getHighestMarks() {
        return highestMarks;
    }

    public void setHighestMarks(BigDecimal highestMarks) {
        this.highestMarks = highestMarks;
    }

    public Integer getHighestTotalMaxMarks() {
        return highestTotalMaxMarks;
    }

    public void setHighestTotalMaxMarks(Integer highestTotalMaxMarks) {
        this.highestTotalMaxMarks = highestTotalMaxMarks;
    }

    public BigDecimal getLowestMarks() {
        return lowestMarks;
    }

    public void setLowestMarks(BigDecimal lowestMarks) {
        this.lowestMarks = lowestMarks;
    }

    public Integer getLowestTotalMaxMarks() {
        return lowestTotalMaxMarks;
    }

    public void setLowestTotalMaxMarks(Integer lowestTotalMaxMarks) {
        this.lowestTotalMaxMarks = lowestTotalMaxMarks;
    }

    public BigDecimal getPassPercentage() {
        return passPercentage;
    }

    public void setPassPercentage(BigDecimal passPercentage) {
        this.passPercentage = passPercentage;
    }

    public BigDecimal getFailPercentage() {
        return failPercentage;
    }

    public void setFailPercentage(BigDecimal failPercentage) {
        this.failPercentage = failPercentage;
    }

    public boolean isHasMarksData() {
        return hasMarksData;
    }

    public void setHasMarksData(boolean hasMarksData) {
        this.hasMarksData = hasMarksData;
    }

    public List<SubjectPerformanceDto> getSubjectWisePerformance() {
        return subjectWisePerformance;
    }

    public void setSubjectWisePerformance(List<SubjectPerformanceDto> subjectWisePerformance) {
        this.subjectWisePerformance = subjectWisePerformance;
    }

    public List<PerformanceBucketDto> getDistribution() {
        return distribution;
    }

    public void setDistribution(List<PerformanceBucketDto> distribution) {
        this.distribution = distribution;
    }
}
