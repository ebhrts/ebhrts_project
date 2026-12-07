
package com.school.exam;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ExamRepository extends JpaRepository<Exam, Long> {

    List<Exam> findByClassNameAndSection(
        String className,
        String section
    );

    List<Exam> findByStatus(String status);

    List<Exam> findBySubject(String subject);

    List<Exam> findByNameIgnoreCaseAndSectionIgnoreCase(String name, String section);

}
