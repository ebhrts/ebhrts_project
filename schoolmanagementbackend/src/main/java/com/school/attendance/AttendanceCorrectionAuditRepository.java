package com.school.attendance;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AttendanceCorrectionAuditRepository extends JpaRepository<AttendanceCorrectionAudit, Long> {

    List<AttendanceCorrectionAudit> findByAttendanceIdOrderByCorrectedAtDesc(Long attendanceId);
}
