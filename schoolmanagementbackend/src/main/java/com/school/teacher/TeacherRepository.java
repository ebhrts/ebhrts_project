package com.school.teacher;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TeacherRepository extends JpaRepository<Teacher, Long> {
    boolean existsByEmployeeCode(String employeeCode);
    boolean existsByEmail(String email);
    Optional<Teacher> findByEmployeeCode(String employeeCode);
}
