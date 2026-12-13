package com.smartpitch.backend.dto.response;

import com.smartpitch.backend.entity.Booking;
import com.smartpitch.backend.entity.enums.BookingStatus;
import com.smartpitch.backend.entity.enums.PitchType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BookingResponse {
    private Long id;
    private String bookingCode;
    private Long pitchId;
    private String pitchName;
    private PitchType pitchType;
    private Long userId;
    private String customerName;
    private String customerPhone;
    private LocalDate bookingDate;
    private LocalTime startTime;
    private LocalTime endTime;
    private BigDecimal pitchPrice;
    private BigDecimal depositAmount;
    private String priceBreakdownJson;
    private BookingStatus status;
    private LocalDateTime expiredAt;
    private LocalDateTime createdAt;

    public static BookingResponse fromEntity(Booking booking) {
        return BookingResponse.builder()
                .id(booking.getId())
                .bookingCode(booking.getBookingCode())
                .pitchId(booking.getPitch().getId())
                .pitchName(booking.getPitch().getName())
                .pitchType(booking.getPitch().getPitchType())
                .userId(booking.getUser() != null ? booking.getUser().getId() : null)
                .customerName(booking.getCustomerName())
                .customerPhone(booking.getCustomerPhone())
                .bookingDate(booking.getBookingDate())
                .startTime(booking.getStartTime())
                .endTime(booking.getEndTime())
                .pitchPrice(booking.getPitchPrice())
                .depositAmount(booking.getDepositAmount())
                .priceBreakdownJson(booking.getPriceBreakdownJson())
                .status(booking.getStatus())
                .expiredAt(booking.getExpiredAt())
                .createdAt(booking.getCreatedAt())
                .build();
    }
}