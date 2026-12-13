package com.smartpitch.backend.dto.response;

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
public class VietQrResponse {
    private String bookingCode;
    private PaymentType paymentType;
    private BigDecimal amount;
    private String bankId;
    private String accountNo;
    private String accountName;
    private String transferContent;
    private String qrImageUrl;
    private LocalDateTime expiredAt;
}