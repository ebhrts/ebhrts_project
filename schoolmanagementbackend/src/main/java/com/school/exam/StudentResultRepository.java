
package com.school.exam;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface StudentResultRepository
        extends JpaRepository<StudentResult, Long> {

    List<StudentResult> findByStudentId(Long studentId);

    List<StudentResult> findByExamId(Long examId);

    Optional<StudentResult> findByExamIdAndStudentId(
        Long examId,
        Long studentId
    );
}

//public interface StudentResultRepository {
//
//}
