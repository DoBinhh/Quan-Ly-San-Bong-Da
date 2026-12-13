package com.smartpitch.backend.dto.request;

import com.smartpitch.backend.entity.enums.PaymentType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class PaymentWebhookRequest {

    @NotBlank(message = "Mã đơn đặt sân không được để trống")
    private String bookingCode;

    @NotBlank(message = "Mã giao dịch ngân hàng không được để trống")
    private String gatewayTxId;

    @NotNull(message = "Số tiền không được để trống")
    @DecimalMin(value = "1000", message = "Số tiền thanh toán phải từ 1,000 VNĐ")
    private BigDecimal amount;

    @NotNull(message = "Loại thanh toán (DEPOSIT/FINAL) không được để trống")
    private PaymentType paymentType;
}