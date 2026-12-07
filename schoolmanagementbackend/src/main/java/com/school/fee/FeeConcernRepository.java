package com.school.fee;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FeeConcernRepository extends JpaRepository<FeeConcern, Long> {

    List<FeeConcern> findByStudentIdOrderByCreatedAtDescIdDesc(Long studentId);

    List<FeeConcern> findAllByOrderByCreatedAtDescIdDesc();
}
