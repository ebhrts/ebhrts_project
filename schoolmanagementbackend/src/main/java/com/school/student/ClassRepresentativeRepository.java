package com.school.student;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ClassRepresentativeRepository extends JpaRepository<ClassRepresentative, Long> {
    List<ClassRepresentative> findByStudentIdOrderByIdDesc(Long studentId);
}
