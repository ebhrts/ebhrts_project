package com.school.teacher;

import java.util.List;

/**
 * Response payload for a logged-in teacher's assigned class and its students.
 */
public class ClassStudentsResponse {

    private String classTeacherFor;
    private List<ClassStudentDto> students;
    private List<ClassRepresentativeDto> representatives = List.of();

    public ClassStudentsResponse() {
    }

    public ClassStudentsResponse(String classTeacherFor, List<ClassStudentDto> students) {
        this.classTeacherFor = classTeacherFor;
        this.students = students;
    }

    public ClassStudentsResponse(
            String classTeacherFor,
            List<ClassStudentDto> students,
            List<ClassRepresentativeDto> representatives) {
        this.classTeacherFor = classTeacherFor;
        this.students = students;
        this.representatives = representatives != null ? representatives : List.of();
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

    public List<ClassRepresentativeDto> getRepresentatives() {
        return representatives;
    }

    public void setRepresentatives(List<ClassRepresentativeDto> representatives) {
        this.representatives = representatives != null ? representatives : List.of();
    }
}
