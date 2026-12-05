
package com.school.attendance;

import com.school.attendance.dto.AttendanceRequest;
import com.school.attendance.dto.StudentAttendanceDto;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Set;

@Service
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;

    public AttendanceService(
            AttendanceRepository attendanceRepository) {
        this.attendanceRepository = attendanceRepository;
    }

    // SAVE OR UPDATE ATTENDANCE
    @Transactional
    public List<Attendance> saveAttendance(
            AttendanceRequest request) {

        if (request == null ||
                request.getAttendanceDate() == null) {
            throw new IllegalArgumentException(
                    "Attendance date is required");
        }

        if (request.getAttendanceDate().isAfter(LocalDate.now())) {
            throw new IllegalArgumentException(
                    "Future attendance cannot be marked");
        }

        if (request.getRecords() == null ||
                request.getRecords().isEmpty()) {
            throw new IllegalArgumentException(
                    "Student attendance records are required");
        }

        List<Attendance> savedRecords = new ArrayList<>();
        Set<Long> processedStudents = new HashSet<>();

        for (StudentAttendanceDto dto : request.getRecords()) {

            if (dto == null || dto.getStudentId() == null) {
                throw new IllegalArgumentException(
                        "Student ID is required");
            }

            if (!processedStudents.add(dto.getStudentId())) {
                throw new IllegalArgumentException(
                        "Duplicate student ID: " + dto.getStudentId());
            }

            String status = dto.getStatus();

            if (status == null ||
                    status.isBlank() ||
                    status.equalsIgnoreCase("NOT_MARKED")) {
                status = "PRESENT";
            } else {
                status = status.toUpperCase().trim();
            }

            if (!status.equals("PRESENT") &&
                    !status.equals("ABSENT")) {
                throw new IllegalArgumentException(
                        "Invalid attendance status for student "
                                + dto.getStudentId());
            }

            Attendance attendance =
                    attendanceRepository
                            .findByStudentIdAndAttendanceDate(
                                    dto.getStudentId(),
                                    request.getAttendanceDate())
                            .orElse(new Attendance());

            attendance.setStudentId(dto.getStudentId());
            attendance.setAttendanceDate(
                    request.getAttendanceDate());
            attendance.setStatus(status);
            attendance.setMarkedBy(request.getMarkedBy());

            savedRecords.add(attendance);
        }

        return attendanceRepository.saveAll(savedRecords);
    }

    // GET ATTENDANCE BY DATE
    public List<Attendance> getAttendanceByDate(
            LocalDate date) {

        if (date == null) {
            throw new IllegalArgumentException(
                    "Attendance date is required");
        }

        return attendanceRepository.findByAttendanceDate(date);
    }

    // GET STUDENT ATTENDANCE HISTORY
    public List<Attendance> getStudentAttendance(
            Long studentId) {

        validateStudentId(studentId);

        return attendanceRepository
                .findByStudentIdOrderByAttendanceDateDesc(studentId);
    }

    // GET STUDENT ATTENDANCE BY DATE RANGE
    public List<Attendance> getAttendanceByDateRange(
            Long studentId,
            LocalDate startDate,
            LocalDate endDate) {

        validateStudentId(studentId);

        if (startDate == null || endDate == null) {
            throw new IllegalArgumentException(
                    "Start date and end date are required");
        }

        if (startDate.isAfter(endDate)) {
            throw new IllegalArgumentException(
                    "Start date cannot be after end date");
        }

        return attendanceRepository
                .findByStudentIdAndAttendanceDateBetween(
                        studentId, startDate, endDate);
    }

    // CALCULATE OVERALL ATTENDANCE PERCENTAGE
    public double getAttendancePercentage(Long studentId) {

        validateStudentId(studentId);

        long present = attendanceRepository
                .countByStudentIdAndStatus(studentId, "PRESENT");

        long absent = attendanceRepository
                .countByStudentIdAndStatus(studentId, "ABSENT");

        long total = present + absent;

        if (total == 0) {
            return 0.0;
        }

        return Math.round((present * 10000.0) / total) / 100.0;
    }

    private void validateStudentId(Long studentId) {
        if (studentId == null || studentId <= 0) {
            throw new IllegalArgumentException(
                    "Valid student ID is required");
        }
    }
}
