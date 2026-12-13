package com.smartpitch.backend.controller;

import com.smartpitch.backend.dto.response.ApiResponse;
import com.smartpitch.backend.dto.response.RevenueReportResponse;
import com.smartpitch.backend.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/reports")
@RequiredArgsConstructor
@Tag(name = "Reports", description = "API Báo cáo & Thống kê doanh thu cho Admin")
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/revenue")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "[Admin] Thống kê doanh thu (VietQR / Tiền mặt / Theo ngày) và số lượng đơn")
    public ResponseEntity<ApiResponse<RevenueReportResponse>> getRevenueReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate
    ) {
        RevenueReportResponse report = reportService.getRevenueReport(fromDate, toDate);
        return ResponseEntity.ok(ApiResponse.ok("Lấy báo cáo doanh thu thành công", report));
    }
}