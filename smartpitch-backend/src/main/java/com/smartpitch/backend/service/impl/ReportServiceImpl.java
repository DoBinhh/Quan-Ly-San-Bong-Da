package com.smartpitch.backend.service.impl;

import com.smartpitch.backend.dto.response.RevenueReportResponse;
import com.smartpitch.backend.entity.Booking;
import com.smartpitch.backend.entity.Payment;
import com.smartpitch.backend.entity.enums.BookingStatus;
import com.smartpitch.backend.entity.enums.PaymentMethod;
import com.smartpitch.backend.entity.enums.PaymentStatus;
import com.smartpitch.backend.exception.BadRequestException;
import com.smartpitch.backend.repository.BookingRepository;
import com.smartpitch.backend.repository.PaymentRepository;
import com.smartpitch.backend.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ReportServiceImpl implements ReportService {

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;

    @Override
    @Transactional(readOnly = true)
    public RevenueReportResponse getRevenueReport(LocalDate fromDate, LocalDate toDate) {
        if (fromDate.isAfter(toDate)) {
            throw new BadRequestException("Ngày bắt đầu phải trước hoặc bằng ngày kết thúc");
        }

        LocalDateTime startDateTime = fromDate.atStartOfDay();
        LocalDateTime endDateTime = toDate.atTime(LocalTime.MAX);

        List<Payment> payments = paymentRepository.findByStatusAndPaidAtBetweenOrderByPaidAtAsc(
                PaymentStatus.SUCCESS, startDateTime, endDateTime
        );
        List<Booking> bookings = bookingRepository.findByBookingDateBetween(fromDate, toDate);

        BigDecimal totalRevenue = BigDecimal.ZERO;
        BigDecimal vietQrRevenue = BigDecimal.ZERO;
        BigDecimal cashRevenue = BigDecimal.ZERO;

        Map<LocalDate, BigDecimal> dailySumMap = new TreeMap<>();
        Map<LocalDate, Long> dailyCountMap = new TreeMap<>();

        for (Payment p : payments) {
            totalRevenue = totalRevenue.add(p.getAmount());
            if (p.getMethod() == PaymentMethod.VIETQR) {
                vietQrRevenue = vietQrRevenue.add(p.getAmount());
            } else if (p.getMethod() == PaymentMethod.CASH) {
                cashRevenue = cashRevenue.add(p.getAmount());
            }

            LocalDate payDate = p.getPaidAt().toLocalDate();
            dailySumMap.merge(payDate, p.getAmount(), BigDecimal::add);
            dailyCountMap.merge(payDate, 1L, Long::sum);
        }

        List<RevenueReportResponse.DailyRevenueItem> dailyRevenue = new ArrayList<>();
        for (Map.Entry<LocalDate, BigDecimal> entry : dailySumMap.entrySet()) {
            dailyRevenue.add(RevenueReportResponse.DailyRevenueItem.builder()
                    .date(entry.getKey())
                    .revenue(entry.getValue())
                    .transactionCount(dailyCountMap.getOrDefault(entry.getKey(), 0L))
                    .build());
        }

        long completedBookings = bookings.stream()
                .filter(b -> b.getStatus() == BookingStatus.COMPLETED)
                .count();
        long cancelledOrExpiredBookings = bookings.stream()
                .filter(b -> b.getStatus() == BookingStatus.CANCELLED || b.getStatus() == BookingStatus.EXPIRED)
                .count();

        return RevenueReportResponse.builder()
                .fromDate(fromDate)
                .toDate(toDate)
                .totalRevenue(totalRevenue)
                .vietQrRevenue(vietQrRevenue)
                .cashRevenue(cashRevenue)
                .totalTransactions(payments.size())
                .totalBookings(bookings.size())
                .completedBookings(completedBookings)
                .cancelledOrExpiredBookings(cancelledOrExpiredBookings)
                .dailyRevenue(dailyRevenue)
                .build();
    }
}