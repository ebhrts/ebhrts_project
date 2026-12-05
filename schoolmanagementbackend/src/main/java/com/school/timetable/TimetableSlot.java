package com.school.timetable;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import jakarta.persistence.UniqueConstraint;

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

    @Column(nullable = false, length = 100)
    private String subject;

    @Column(name = "teacher_name", length = 150)
    private String teacherName;

    @Column(name = "substitute_teacher_name", length = 150)
    private String substituteTeacherName;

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
}
