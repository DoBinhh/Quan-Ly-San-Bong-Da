package com.smartpitch.backend.service.impl;

import com.smartpitch.backend.dto.request.ManualPaymentRequest;
import com.smartpitch.backend.dto.request.PaymentWebhookRequest;
import com.smartpitch.backend.dto.response.PaymentResponse;
import com.smartpitch.backend.dto.response.VietQrResponse;
import com.smartpitch.backend.entity.Booking;
import com.smartpitch.backend.entity.Payment;
import com.smartpitch.backend.entity.enums.BookingStatus;
import com.smartpitch.backend.entity.enums.PaymentMethod;
import com.smartpitch.backend.entity.enums.PaymentStatus;
import com.smartpitch.backend.entity.enums.PaymentType;
import com.smartpitch.backend.exception.BadRequestException;
import com.smartpitch.backend.exception.ResourceNotFoundException;
import com.smartpitch.backend.repository.BookingRepository;
import com.smartpitch.backend.repository.PaymentRepository;
import com.smartpitch.backend.service.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;

    @Value("${app.payment.vietqr.bank-id:VCB}")
    private String bankId;

    @Value("${app.payment.vietqr.account-no:1012345678}")
    private String accountNo;

    @Value("${app.payment.vietqr.account-name:SMART PITCH}")
    private String accountName;

    @Value("${app.payment.vietqr.template:compact2}")
    private String template;

    @Override
    @Transactional(readOnly = true)
    public VietQrResponse generateVietQr(String bookingCode, PaymentType paymentType) {
        Booking booking = bookingRepository.findByBookingCode(bookingCode.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt sân: " + bookingCode));

        if (booking.getStatus() == BookingStatus.CANCELLED || booking.getStatus() == BookingStatus.EXPIRED) {
            throw new BadRequestException("Đơn đặt sân đã bị hủy hoặc hết hạn");
        }

        BigDecimal amount = (paymentType == PaymentType.DEPOSIT)
                ? booking.getDepositAmount()
                : booking.getPitchPrice().subtract(booking.getDepositAmount());

        if (amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Số tiền cần thanh toán không hợp lệ");
        }

        String transferContent = booking.getBookingCode() + " " + paymentType.name();
        String encodedInfo = URLEncoder.encode(transferContent, StandardCharsets.UTF_8);
        String encodedName = URLEncoder.encode(accountName, StandardCharsets.UTF_8);

        String qrUrl = String.format(
                "https://img.vietqr.io/image/%s-%s-%s.png?amount=%s&addInfo=%s&accountName=%s",
                bankId, accountNo, template, amount.toBigInteger(), encodedInfo, encodedName
        );

        return VietQrResponse.builder()
                .bookingCode(booking.getBookingCode())
                .paymentType(paymentType)
                .amount(amount)
                .bankId(bankId)
                .accountNo(accountNo)
                .accountName(accountName)
                .transferContent(transferContent)
                .qrImageUrl(qrUrl)
                .expiredAt(booking.getExpiredAt())
                .build();
    }

    @Override
    @Transactional
    public PaymentResponse handleWebhook(PaymentWebhookRequest request) {
        // Chống xử lý trùng lặp (Idempotency)
        if (paymentRepository.existsByGatewayTxId(request.getGatewayTxId())) {
            throw new BadRequestException("Giao dịch " + request.getGatewayTxId() + " đã được xử lý trước đó");
        }

        Booking booking = bookingRepository.findByBookingCode(request.getBookingCode().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt sân: " + request.getBookingCode()));

        PaymentStatus paymentStatus = PaymentStatus.SUCCESS;

        // Xử lý trường hợp khách chuyển tiền trễ sau khi đơn đã EXPIRED/CANCELLED
        boolean isExpiredDeposit = request.getPaymentType() == PaymentType.DEPOSIT
                && (booking.getStatus() == BookingStatus.EXPIRED
                || booking.getStatus() == BookingStatus.CANCELLED
                || (booking.getExpiredAt() != null && booking.getExpiredAt().isBefore(LocalDateTime.now())));

        if (isExpiredDeposit) {
            paymentStatus = PaymentStatus.LATE_PAYMENT_NEEDS_REVIEW;
        } else {
            if (request.getPaymentType() == PaymentType.DEPOSIT && booking.getStatus() == BookingStatus.PENDING_PAYMENT) {
                booking.setStatus(BookingStatus.CONFIRMED);
                bookingRepository.save(booking);
            } else if (request.getPaymentType() == PaymentType.FINAL) {
                booking.setStatus(BookingStatus.COMPLETED);
                bookingRepository.save(booking);
            }
        }

        Payment payment = Payment.builder()
                .booking(booking)
                .paymentType(request.getPaymentType())
                .method(PaymentMethod.VIETQR)
                .amount(request.getAmount())
                .gatewayTxId(request.getGatewayTxId())
                .status(paymentStatus)
                .build();

        return PaymentResponse.fromEntity(paymentRepository.save(payment));
    }

    @Override
    @Transactional
    public PaymentResponse createManualPayment(ManualPaymentRequest request) {
        Booking booking = bookingRepository.findById(request.getBookingId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt sân ID: " + request.getBookingId()));

        if (booking.getStatus() == BookingStatus.CANCELLED || booking.getStatus() == BookingStatus.EXPIRED) {
            throw new BadRequestException("Không thể thu tiền cho đơn đã hủy hoặc hết hạn");
        }

        if (request.getPaymentType() == PaymentType.DEPOSIT && booking.getStatus() == BookingStatus.PENDING_PAYMENT) {
            booking.setStatus(BookingStatus.CONFIRMED);
            bookingRepository.save(booking);
        } else if (request.getPaymentType() == PaymentType.FINAL) {
            booking.setStatus(BookingStatus.COMPLETED);
            bookingRepository.save(booking);
        }

        Payment payment = Payment.builder()
                .booking(booking)
                .paymentType(request.getPaymentType())
                .method(request.getMethod())
                .amount(request.getAmount())
                .status(PaymentStatus.SUCCESS)
                .build();

        return PaymentResponse.fromEntity(paymentRepository.save(payment));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentResponse> getPaymentsByBookingId(Long bookingId) {
        return paymentRepository.findByBookingIdOrderByPaidAtDesc(bookingId)
                .stream()
                .map(PaymentResponse::fromEntity)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentResponse> getLatePaymentsNeedingReview() {
        return paymentRepository.findByStatusOrderByPaidAtDesc(PaymentStatus.LATE_PAYMENT_NEEDS_REVIEW)
                .stream()
                .map(PaymentResponse::fromEntity)
                .toList();
    }
}