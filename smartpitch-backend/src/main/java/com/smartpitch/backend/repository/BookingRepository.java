package com.smartpitch.backend.repository;

import com.smartpitch.backend.entity.Booking;
import com.smartpitch.backend.entity.enums.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    Optional<Booking> findByBookingCode(String bookingCode);

    List<Booking> findByUserIdOrderByBookingDateDescStartTimeDesc(Long userId);

    // Kiểm tra xung đột thời gian trên tập các sân liên quan (chính nó + sân cha + sân con)
    @Query("""
        SELECT b FROM Booking b
        WHERE b.pitch.id IN :relatedPitchIds
          AND b.bookingDate = :bookingDate
          AND b.status IN ('PENDING_PAYMENT', 'CONFIRMED', 'IN_PROGRESS','COMPLETED')
          AND (b.status <> 'PENDING_PAYMENT' OR b.expiredAt > :now)
          AND b.startTime < :endTime
          AND b.endTime > :startTime
    """)
    List<Booking> findConflictingBookings(
            @Param("relatedPitchIds") List<Long> relatedPitchIds,
            @Param("bookingDate") LocalDate bookingDate,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime,
            @Param("now") LocalDateTime now
    );

    // Lấy toàn bộ đơn đang chiếm sân trong 1 ngày để vẽ lưới Timeline
    @Query("""
        SELECT b FROM Booking b
        JOIN FETCH b.pitch
        WHERE b.bookingDate = :bookingDate
          AND b.status IN ('PENDING_PAYMENT', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED')
          AND (b.status <> 'PENDING_PAYMENT' OR b.expiredAt > :now)
    """)
    List<Booking> findActiveBookingsByDate(
            @Param("bookingDate") LocalDate bookingDate,
            @Param("now") LocalDateTime now
    );
    @Query("""
        SELECT b FROM Booking b
        JOIN FETCH b.pitch
        WHERE (:bookingDate IS NULL OR b.bookingDate = :bookingDate)
          AND (:status IS NULL OR b.status = :status)
          AND (:keyword IS NULL OR :keyword = ''
               OR LOWER(b.bookingCode) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(b.customerName) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR b.customerPhone LIKE CONCAT('%', :keyword, '%'))
        ORDER BY b.bookingDate DESC, b.startTime DESC
    """)
    List<Booking> searchBookings(
            @Param("bookingDate") LocalDate bookingDate,
            @Param("status") BookingStatus status,
            @Param("keyword") String keyword
    );

    // Quét các đơn giữ chỗ quá 10 phút
    List<Booking> findByStatusAndExpiredAtBefore(BookingStatus status, LocalDateTime now);
    List<Booking> findByBookingDateBetween(LocalDate fromDate, LocalDate toDate);
}