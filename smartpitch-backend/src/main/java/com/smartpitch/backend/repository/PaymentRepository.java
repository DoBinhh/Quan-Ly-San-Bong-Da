package com.smartpitch.backend.repository;

import com.smartpitch.backend.entity.Payment;
import com.smartpitch.backend.entity.enums.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    boolean existsByGatewayTxId(String gatewayTxId);
    List<Payment> findByStatusOrderByPaidAtDesc(PaymentStatus status);
}