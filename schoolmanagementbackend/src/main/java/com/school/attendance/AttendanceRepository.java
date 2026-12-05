
package com.school.attendance;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AttendanceRepository
        extends JpaRepository<Attendance, Long> {

    // Get attendance by date
    List<Attendance> findByAttendanceDate(LocalDate attendanceDate);

    // Get student attendance history
    List<Attendance> findByStudentIdOrderByAttendanceDateDesc(
            Long studentId);

    // Find attendance for a student on a particular date
    Optional<Attendance> findByStudentIdAndAttendanceDate(
            Long studentId, LocalDate attendanceDate);

    // Get attendance between two dates
    List<Attendance> findByStudentIdAndAttendanceDateBetween(
            Long studentId,
            LocalDate startDate,
            LocalDate endDate);

    // Count attendance by status
    long countByStudentIdAndStatus(Long studentId, String status);
}
