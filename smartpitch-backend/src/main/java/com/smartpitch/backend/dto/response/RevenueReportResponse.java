package com.smartpitch.backend.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RevenueReportResponse {
    private LocalDate fromDate;
    private LocalDate toDate;
    private BigDecimal totalRevenue;
    private BigDecimal vietQrRevenue;
    private BigDecimal cashRevenue;
    private long totalTransactions;
    private long totalBookings;
    private long completedBookings;
    private long cancelledOrExpiredBookings;
    private List<DailyRevenueItem> dailyRevenue;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DailyRevenueItem {
        private LocalDate date;
        private BigDecimal revenue;
        private long transactionCount;
    }
}