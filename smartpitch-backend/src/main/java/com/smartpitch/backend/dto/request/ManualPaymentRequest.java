package com.smartpitch.backend.dto.request;

import com.smartpitch.backend.entity.enums.PaymentMethod;
import com.smartpitch.backend.entity.enums.PaymentType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class ManualPaymentRequest {

    @NotNull(message = "ID đơn đặt sân không được để trống")
    private Long bookingId;

    @NotNull(message = "Loại thanh toán (DEPOSIT/FINAL) không được để trống")
    private PaymentType paymentType;

    @NotNull(message = "Phương thức thanh toán (VIETQR/CASH) không được để trống")
    private PaymentMethod method;

    @NotNull(message = "Số tiền không được để trống")
    @DecimalMin(value = "1000", message = "Số tiền phải từ 1,000 VNĐ")
    private BigDecimal amount;
}