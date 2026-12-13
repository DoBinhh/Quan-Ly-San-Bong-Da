package com.smartpitch.backend.dto.response;

import com.smartpitch.backend.entity.enums.DayType;
import com.smartpitch.backend.entity.enums.PitchType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PriceCalculationResponse {
    private PitchType pitchType;
    private LocalDate bookingDate;
    private DayType dayType;
    private LocalTime startTime;
    private LocalTime endTime;
    private long totalMinutes;
    private BigDecimal totalPrice;
    private BigDecimal depositAmount;
    private List<BreakdownItem> breakdown;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BreakdownItem {
        private LocalTime fromTime;
        private LocalTime toTime;
        private long minutes;
        private BigDecimal pricePerHour;
        private BigDecimal subtotal;
    }
}