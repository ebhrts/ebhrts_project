package com.school.teacher;

import java.util.List;

/**
 * Response payload for a logged-in teacher's assigned class and its students.
 */
public class ClassStudentsResponse {

    private String classTeacherFor;
    private List<ClassStudentDto> students;

    public ClassStudentsResponse() {
    }

    public ClassStudentsResponse(String classTeacherFor, List<ClassStudentDto> students) {
        this.classTeacherFor = classTeacherFor;
        this.students = students;
    }

    public String getClassTeacherFor() {
        return classTeacherFor;
    }

    public void setClassTeacherFor(String classTeacherFor) {
        this.classTeacherFor = classTeacherFor;
    }

    public List<ClassStudentDto> getStudents() {
        return students;
    }

    public void setStudents(List<ClassStudentDto> students) {
        this.students = students;
    }
}
