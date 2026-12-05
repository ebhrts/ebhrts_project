package com.school.student;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface StudentRepository extends JpaRepository<Student, Long> {
    Optional<Student> findByIdCardNumber(String idCardNumber);
    boolean existsByAdmissionId(Long admissionId);
    Optional<Student> findByAdmissionId(Long admissionId);
}
