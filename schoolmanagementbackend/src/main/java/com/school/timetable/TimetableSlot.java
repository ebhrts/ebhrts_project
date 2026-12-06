package com.school.timetable;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import jakarta.persistence.UniqueConstraint;
import java.time.LocalTime;

@Entity
@Table(
        name = "timetable_slots",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_timetable_class_day_period",
                columnNames = {"class_name", "day_of_week", "period_number"}
        )
)
public class TimetableSlot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "class_name", nullable = false, length = 30)
    private String className;

    @Column(name = "day_of_week", nullable = false, length = 20)
    private String dayOfWeek;

    @Column(name = "period_number", nullable = false)
    private Integer periodNumber;

    @Column(name = "start_time")
    private LocalTime startTime;

    @Column(name = "end_time")
    private LocalTime endTime;

    @Column(nullable = false, length = 100)
    private String subject;

    @Column(name = "teacher_id")
    private Long teacherId;

    @Column(name = "teacher_name", length = 150)
    private String teacherName;

    @Column(name = "substitute_teacher_name", length = 150)
    private String substituteTeacherName;

    @Column(name = "academic_year", length = 20)
    private String academicYear;

    public TimetableSlot() {
    }

    public TimetableSlot(
            String className,
            String dayOfWeek,
            Integer periodNumber,
            String subject,
            String teacherName,
            String substituteTeacherName) {
        this.className = className;
        this.dayOfWeek = dayOfWeek;
        this.periodNumber = periodNumber;
        this.subject = subject;
        this.teacherName = teacherName;
        this.substituteTeacherName = substituteTeacherName;
    }

    public TimetableSlot(
            String className,
            String dayOfWeek,
            Integer periodNumber,
            LocalTime startTime,
            LocalTime endTime,
            String subject,
            Long teacherId,
            String teacherName,
            String substituteTeacherName,
            String academicYear) {
        this.className = className;
        this.dayOfWeek = dayOfWeek;
        this.periodNumber = periodNumber;
        this.startTime = startTime;
        this.endTime = endTime;
        this.subject = subject;
        this.teacherId = teacherId;
        this.teacherName = teacherName;
        this.substituteTeacherName = substituteTeacherName;
        this.academicYear = academicYear;
    }

    @Transient
    public String getEffectiveTeacherName() {
        if (substituteTeacherName != null && !substituteTeacherName.isBlank()) {
            return substituteTeacherName;
        }
        return teacherName != null ? teacherName : "";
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

    public String getDayOfWeek() {
        return dayOfWeek;
    }

    public void setDayOfWeek(String dayOfWeek) {
        this.dayOfWeek = dayOfWeek;
    }

    public Integer getPeriodNumber() {
        return periodNumber;
    }

    public void setPeriodNumber(Integer periodNumber) {
        this.periodNumber = periodNumber;
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public String getTeacherName() {
        return teacherName;
    }

    public void setTeacherName(String teacherName) {
        this.teacherName = teacherName;
    }

    public String getSubstituteTeacherName() {
        return substituteTeacherName;
    }

    public void setSubstituteTeacherName(String substituteTeacherName) {
        this.substituteTeacherName = substituteTeacherName;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public void setStartTime(LocalTime startTime) {
        this.startTime = startTime;
    }

    public LocalTime getEndTime() {
        return endTime;
    }

    public void setEndTime(LocalTime endTime) {
        this.endTime = endTime;
    }

    public Long getTeacherId() {
        return teacherId;
    }

    public void setTeacherId(Long teacherId) {
        this.teacherId = teacherId;
    }

    public String getAcademicYear() {
        return academicYear;
    }

    public void setAcademicYear(String academicYear) {
        this.academicYear = academicYear;
    }
}
