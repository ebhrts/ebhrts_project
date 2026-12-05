package com.school.fee;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;


public interface FeePaymentRepository
        extends JpaRepository<FeePayment, Long> {

    List<FeePayment> findByFee_Id(Long feeId);
}