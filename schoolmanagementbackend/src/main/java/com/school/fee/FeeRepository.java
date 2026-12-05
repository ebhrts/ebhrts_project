
package com.school.fee;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface FeeRepository extends JpaRepository<Fee, Long> {

    // Fetch fees using Admission ID
    List<Fee> findByStudentId(Long studentId);

    // Fetch fees using Admission ID and Academic Year
    List<Fee> findByStudentIdAndAcademicYear(
            Long studentId,
            String academicYear
    );

    // Fetch fees using Academic Year
    List<Fee> findByAcademicYear(String academicYear);

    // Fetch students with pending fees
    @Query(value = """
            SELECT * FROM fees
            WHERE total_fee >
            (
                COALESCE(term_1_paid, 0) +
                COALESCE(term_2_paid, 0) +
                COALESCE(term_3_paid, 0) +
                COALESCE(term_4_paid, 0)
            )
            """, nativeQuery = true)
    List<Fee> findPendingFees();

}
