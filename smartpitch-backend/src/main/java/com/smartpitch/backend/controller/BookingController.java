package com.smartpitch.backend.controller;

import com.smartpitch.backend.dto.request.BookingCreateRequest;
import com.smartpitch.backend.dto.request.BookingStatusUpdateRequest;
import com.smartpitch.backend.dto.response.ApiResponse;
import com.smartpitch.backend.dto.response.BookingResponse;
import com.smartpitch.backend.dto.response.PitchAvailabilityResponse;
import com.smartpitch.backend.entity.enums.BookingStatus;
import com.smartpitch.backend.entity.enums.PitchType;
import com.smartpitch.backend.service.BookingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/bookings")
@RequiredArgsConstructor
@Tag(name = "Bookings", description = "API Xem lịch sân trống và quản lý đơn đặt sân")
public class BookingController {

    private final BookingService bookingService;

    @GetMapping("/availability")
    @Operation(summary = "[Public] Xem lịch trống / đã đặt theo ngày (tự động khóa chéo sân cha - con)")
    public ResponseEntity<ApiResponse<List<PitchAvailabilityResponse>>> getAvailability(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) PitchType pitchType
    ) {
        List<PitchAvailabilityResponse> result = bookingService.getAvailability(date, pitchType);
        return ResponseEntity.ok(ApiResponse.ok("Lấy lịch sân thành công", result));
    }

    @PostMapping
    @Operation(summary = "[Customer/Admin] Tạo đơn đặt sân mới (tính giá tự động + khóa chống trùng lịch)")
    public ResponseEntity<ApiResponse<BookingResponse>> createBooking(
            @Valid @RequestBody BookingCreateRequest request,
            Authentication authentication
    ) {
        BookingResponse created = bookingService.createBooking(request, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đặt sân thành công, vui lòng thanh toán cọc trong 10 phút", created));
    }

    @GetMapping("/my")
    @Operation(summary = "[Customer/Admin] Xem lịch sử đặt sân của chính mình")
    public ResponseEntity<ApiResponse<List<BookingResponse>>> getMyBookings(Authentication authentication) {
        List<BookingResponse> bookings = bookingService.getMyBookings(authentication.getName());
        return ResponseEntity.ok(ApiResponse.ok("Lấy lịch sử đặt sân thành công", bookings));
    }

    @GetMapping("/{code}")
    @Operation(summary = "[Customer/Admin] Tra cứu chi tiết đơn đặt sân theo mã booking")
    public ResponseEntity<ApiResponse<BookingResponse>> getBookingByCode(
            @PathVariable String code,
            Authentication authentication
    ) {
        boolean isAdmin = hasAdminRole(authentication);
        BookingResponse booking = bookingService.getBookingByCode(code, authentication.getName(), isAdmin);
        return ResponseEntity.ok(ApiResponse.ok(booking));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "[Admin] Xem & lọc toàn bộ đơn đặt sân theo ngày, trạng thái, từ khóa (mã/tên/SĐT)")
    public ResponseEntity<ApiResponse<List<BookingResponse>>> getAllBookings(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) BookingStatus status,
            @RequestParam(required = false) String keyword
    ) {
        List<BookingResponse> bookings = bookingService.getAllBookings(date, status, keyword);
        return ResponseEntity.ok(ApiResponse.ok("Lấy danh sách đơn đặt sân thành công", bookings));
    }

    @PatchMapping("/{id}/cancel")
    @Operation(summary = "[Customer/Admin] Hủy đơn đặt sân")
    public ResponseEntity<ApiResponse<BookingResponse>> cancelBooking(
            @PathVariable Long id,
            Authentication authentication
    ) {
        boolean isAdmin = hasAdminRole(authentication);
        BookingResponse cancelled = bookingService.cancelBooking(id, authentication.getName(), isAdmin);
        return ResponseEntity.ok(ApiResponse.ok("Hủy đơn đặt sân thành công", cancelled));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "[Admin] Cập nhật trạng thái vận hành đơn đặt sân")
    public ResponseEntity<ApiResponse<BookingResponse>> updateBookingStatus(
            @PathVariable Long id,
            @Valid @RequestBody BookingStatusUpdateRequest request
    ) {
        BookingResponse updated = bookingService.updateBookingStatus(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật trạng thái đơn thành công", updated));
    }

    private boolean hasAdminRole(Authentication authentication) {
        return authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }
}