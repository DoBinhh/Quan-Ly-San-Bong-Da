package com.smartpitch.backend.service;

import com.smartpitch.backend.dto.request.ManualPaymentRequest;
import com.smartpitch.backend.dto.request.PaymentWebhookRequest;
import com.smartpitch.backend.dto.response.PaymentResponse;
import com.smartpitch.backend.dto.response.VietQrResponse;
import com.smartpitch.backend.entity.enums.PaymentType;

import java.util.List;

public interface PaymentService {
    VietQrResponse generateVietQr(String bookingCode, PaymentType paymentType);
    PaymentResponse handleWebhook(PaymentWebhookRequest request);
    PaymentResponse createManualPayment(ManualPaymentRequest request);
    List<PaymentResponse> getPaymentsByBookingId(Long bookingId);
    List<PaymentResponse> getLatePaymentsNeedingReview();
}