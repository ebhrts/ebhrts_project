package com.school.student.diary;

import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface StudentDiaryRepository extends JpaRepository<StudentDiaryEntry, Long> {

    Optional<StudentDiaryEntry> findByStudentIdAndDiaryDate(Long studentId, LocalDate diaryDate);

    @Modifying
    @Query("DELETE FROM StudentDiaryEntry d WHERE d.diaryDate < :cutoffDate")
    int deleteByDiaryDateBefore(@Param("cutoffDate") LocalDate cutoffDate);
}
