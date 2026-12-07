package com.school.timetable.dto;

import java.util.List;

public class SubjectTeacherMappingDto {

    private String subject;
    private Long teacherId;
    private String teacherName;
    private boolean assigned;
    private List<String> matchingTeachers;

    public SubjectTeacherMappingDto() {
    }

    public SubjectTeacherMappingDto(
            String subject,
            Long teacherId,
            String teacherName,
            boolean assigned,
            List<String> matchingTeachers) {
        this.subject = subject;
        this.teacherId = teacherId;
        this.teacherName = teacherName;
        this.assigned = assigned;
        this.matchingTeachers = matchingTeachers;
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public Long getTeacherId() {
        return teacherId;
    }

    public void setTeacherId(Long teacherId) {
        this.teacherId = teacherId;
    }

    public String getTeacherName() {
        return teacherName;
    }

    public void setTeacherName(String teacherName) {
        this.teacherName = teacherName;
    }

    public boolean isAssigned() {
        return assigned;
    }

    public void setAssigned(boolean assigned) {
        this.assigned = assigned;
    }

    public List<String> getMatchingTeachers() {
        return matchingTeachers;
    }

    public void setMatchingTeachers(List<String> matchingTeachers) {
        this.matchingTeachers = matchingTeachers;
    }
}
