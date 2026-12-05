package com.school.student;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface StudentRepository extends JpaRepository<Student, Long> {
    Optional<Student> findByUserId(Long userId);
    Optional<Student> findByIdCardNumber(String idCardNumber);
    Optional<Student> findByAdmissionNumber(String admissionNumber);
    Optional<Student> findByAdmissionId(Long admissionId);
}
