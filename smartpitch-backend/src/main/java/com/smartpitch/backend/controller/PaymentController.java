package com.smartpitch.backend.controller;

import com.smartpitch.backend.dto.request.ManualPaymentRequest;
import com.smartpitch.backend.dto.request.PaymentWebhookRequest;
import com.smartpitch.backend.dto.response.ApiResponse;
import com.smartpitch.backend.dto.response.PaymentResponse;
import com.smartpitch.backend.dto.response.VietQrResponse;
import com.smartpitch.backend.entity.enums.PaymentType;
import com.smartpitch.backend.service.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
@Tag(name = "Payments", description = "API Thanh toán VietQR, Webhook và thu tiền tại quầy")
public class PaymentController {

    private final PaymentService paymentService;

    @GetMapping("/vietqr/{bookingCode}")
    @Operation(summary = "[Customer/Admin] Tạo mã QR VietQR thanh toán cọc (DEPOSIT) hoặc phần còn lại (FINAL)")
    public ResponseEntity<ApiResponse<VietQrResponse>> generateVietQr(
            @PathVariable String bookingCode,
            @RequestParam(defaultValue = "DEPOSIT") PaymentType paymentType
    ) {
        VietQrResponse qr = paymentService.generateVietQr(bookingCode, paymentType);
        return ResponseEntity.ok(ApiResponse.ok("Tạo mã VietQR thành công", qr));
    }

    @PostMapping("/webhook")
    @Operation(summary = "[Public/Webhook] Nhận thông báo chuyển khoản tự động (dùng test giả lập chuyển khoản)")
    public ResponseEntity<ApiResponse<PaymentResponse>> handleWebhook(
            @Valid @RequestBody PaymentWebhookRequest request
    ) {
        PaymentResponse payment = paymentService.handleWebhook(request);
        return ResponseEntity.ok(ApiResponse.ok("Xử lý webhook thanh toán thành công", payment));
    }

    @PostMapping("/manual")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "[Admin] Ghi nhận thanh toán tiền mặt hoặc chuyển khoản tại quầy")
    public ResponseEntity<ApiResponse<PaymentResponse>> createManualPayment(
            @Valid @RequestBody ManualPaymentRequest request
    ) {
        PaymentResponse payment = paymentService.createManualPayment(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Ghi nhận thanh toán thành công", payment));
    }

    @GetMapping("/booking/{bookingId}")
    @Operation(summary = "[Customer/Admin] Xem lịch sử thanh toán của một đơn đặt sân")
    public ResponseEntity<ApiResponse<List<PaymentResponse>>> getPaymentsByBooking(@PathVariable Long bookingId) {
        List<PaymentResponse> payments = paymentService.getPaymentsByBookingId(bookingId);
        return ResponseEntity.ok(ApiResponse.ok("Lấy lịch sử thanh toán thành công", payments));
    }

    @GetMapping("/late-reviews")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "[Admin] Danh sách giao dịch chuyển tiền trễ cần rà soát hoàn tiền/xử lý")
    public ResponseEntity<ApiResponse<List<PaymentResponse>>> getLatePayments() {
        List<PaymentResponse> payments = paymentService.getLatePaymentsNeedingReview();
        return ResponseEntity.ok(ApiResponse.ok("Lấy danh sách giao dịch cần rà soát thành công", payments));
    }
}