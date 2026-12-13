package com.smartpitch.backend.scheduler;

import com.smartpitch.backend.entity.Booking;
import com.smartpitch.backend.entity.enums.BookingStatus;
import com.smartpitch.backend.repository.BookingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class BookingExpirationScheduler {

    private final BookingRepository bookingRepository;

    // Quét mỗi 60 giây một lần để giải phóng các đơn giữ chỗ quá 10 phút
    @Scheduled(fixedRate = 60000)
    @Transactional
    public void expireUnpaidBookings() {
        List<Booking> expiredList = bookingRepository.findByStatusAndExpiredAtBefore(
                BookingStatus.PENDING_PAYMENT, LocalDateTime.now()
        );
        if (!expiredList.isEmpty()) {
            for (Booking booking : expiredList) {
                booking.setStatus(BookingStatus.EXPIRED);
            }
            bookingRepository.saveAll(expiredList);
            log.info("Đã tự động chuyển {} đơn đặt sân quá hạn sang EXPIRED", expiredList.size());
        }
    }
}