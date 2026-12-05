package com.school.attendance;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    List<Attendance> findByStudentIdOrderByAttendanceDateDesc(Long studentId);

    List<Attendance> findByStudentIdInAndAttendanceDate(List<Long> studentIds, LocalDate attendanceDate);

    List<Attendance> findByStudentIdInAndAttendanceDateBetween(
            List<Long> studentIds,
            LocalDate startDate,
            LocalDate endDate);

    List<Attendance> findByStudentIdIn(List<Long> studentIds);

    Optional<Attendance> findByStudentIdAndAttendanceDate(Long studentId, LocalDate attendanceDate);
}
