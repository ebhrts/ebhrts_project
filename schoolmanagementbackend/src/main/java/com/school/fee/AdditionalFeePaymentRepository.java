package com.school.fee;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface AdditionalFeePaymentRepository extends JpaRepository<AdditionalFeePayment, Long> {

    List<AdditionalFeePayment> findByAdditionalFee_IdOrderByPaymentDateDescIdDesc(Long additionalFeeId);

    @Query("SELECT MAX(p.paymentDate) FROM AdditionalFeePayment p WHERE p.additionalFee.studentId = :studentId AND p.amount > 0")
    Optional<LocalDateTime> findLatestPaymentDateByStudentId(@Param("studentId") Long studentId);
}
