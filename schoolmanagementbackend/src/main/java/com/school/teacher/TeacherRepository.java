package com.school.teacher;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TeacherRepository extends JpaRepository<Teacher, Long> {
    boolean existsByEmployeeCode(String employeeCode);
    boolean existsByEmployeeCodeIgnoreCase(String employeeCode);
    boolean existsByEmail(String email);
    boolean existsByEmailIgnoreCase(String email);
    Optional<Teacher> findByEmployeeCode(String employeeCode);
    Optional<Teacher> findByEmployeeCodeIgnoreCase(String employeeCode);
    Optional<Teacher> findByEmailIgnoreCase(String email);
    Optional<Teacher> findByUserId(Long userId);
}
