package com.school.fee;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface FeePaymentRepository
        extends JpaRepository<FeePayment, Long> {

    List<FeePayment> findByFee_Id(Long feeId);

    List<FeePayment> findByFee_IdOrderByPaymentDateDescIdDesc(Long feeId);

    boolean existsByRequestId(String requestId);

    @Query("SELECT MAX(fp.paymentDate) FROM FeePayment fp WHERE fp.fee.studentId = :studentId AND fp.amount > 0")
    Optional<LocalDate> findLatestPaymentDateByStudentId(@Param("studentId") Long studentId);

    @Query("SELECT MAX(fp.paidAt) FROM FeePayment fp WHERE fp.fee.studentId = :studentId AND fp.amount > 0")
    Optional<LocalDateTime> findLatestPaidAtByStudentId(@Param("studentId") Long studentId);
}