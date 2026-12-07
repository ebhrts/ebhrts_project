package com.school.attendance;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AttendanceConcernRepository extends JpaRepository<AttendanceConcern, Long> {

    List<AttendanceConcern> findByStudentIdOrderByCreatedAtDesc(Long studentId);

    List<AttendanceConcern> findByStudentIdInOrderByCreatedAtDesc(List<Long> studentIds);

    boolean existsByStudentIdAndAttendanceIdAndConcernStatusIn(
            Long studentId,
            Long attendanceId,
            Collection<String> statuses);
}
