
package com.school.exam;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ExamMarkRepository extends JpaRepository<ExamMark, Long> {

    List<ExamMark> findByExamId(Long examId);

    List<ExamMark> findByExamIdIn(List<Long> examIds);

    List<ExamMark> findByStudentId(Long studentId);

    List<ExamMark> findByExamIdAndStudentId(
        Long examId,
        Long studentId
    );

    Optional<ExamMark> findByExamIdAndStudentIdAndSubjectId(
        Long examId,
        Long studentId,
        Long subjectId
    );
}
