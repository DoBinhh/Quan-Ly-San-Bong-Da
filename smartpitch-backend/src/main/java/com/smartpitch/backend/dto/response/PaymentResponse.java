package com.smartpitch.backend.dto.response;

import com.smartpitch.backend.entity.Payment;
import com.smartpitch.backend.entity.enums.PaymentMethod;
import com.smartpitch.backend.entity.enums.PaymentStatus;
import com.smartpitch.backend.entity.enums.PaymentType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentResponse {
    private Long id;
    private Long bookingId;
    private String bookingCode;
    private PaymentType paymentType;
    private PaymentMethod method;
    private BigDecimal amount;
    private String gatewayTxId;
    private PaymentStatus status;
    private LocalDateTime paidAt;

    public static PaymentResponse fromEntity(Payment payment) {
        return PaymentResponse.builder()
                .id(payment.getId())
                .bookingId(payment.getBooking().getId())
                .bookingCode(payment.getBooking().getBookingCode())
                .paymentType(payment.getPaymentType())
                .method(payment.getMethod())
                .amount(payment.getAmount())
                .gatewayTxId(payment.getGatewayTxId())
                .status(payment.getStatus())
                .paidAt(payment.getPaidAt())
                .build();
    }
}