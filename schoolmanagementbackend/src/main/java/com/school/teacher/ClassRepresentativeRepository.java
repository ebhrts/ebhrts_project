package com.school.teacher;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ClassRepresentativeRepository extends JpaRepository<ClassRepresentative, Long> {
    List<ClassRepresentative> findByClassNameIgnoreCase(String className);
    List<ClassRepresentative> findByStudentIdOrderByIdDesc(Long studentId);
}
