package com.school.fee;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AdditionalFeeRepository extends JpaRepository<AdditionalFee, Long> {

    List<AdditionalFee> findByStudentIdOrderByUpdatedAtDescIdDesc(Long studentId);

    List<AdditionalFee> findAllByOrderByUpdatedAtDescIdDesc();

    @Query("""
            SELECT af
            FROM AdditionalFee af
            WHERE af.studentId = :studentId
              AND LOWER(TRIM(af.feeCategory)) = LOWER(TRIM(:feeCategory))
              AND LOWER(TRIM(af.feeName)) = LOWER(TRIM(:feeName))
            """)
    Optional<AdditionalFee> findByStudentAndCategoryAndName(
            @Param("studentId") Long studentId,
            @Param("feeCategory") String feeCategory,
            @Param("feeName") String feeName
    );
}
