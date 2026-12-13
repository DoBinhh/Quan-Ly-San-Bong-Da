package com.smartpitch.backend.controller;

import com.smartpitch.backend.dto.request.PriceCalculationRequest;
import com.smartpitch.backend.dto.request.PricingRuleRequest;
import com.smartpitch.backend.dto.response.ApiResponse;
import com.smartpitch.backend.dto.response.PriceCalculationResponse;
import com.smartpitch.backend.dto.response.PricingRuleResponse;
import com.smartpitch.backend.entity.enums.DayType;
import com.smartpitch.backend.entity.enums.PitchType;
import com.smartpitch.backend.service.PricingRuleService;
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
@RequestMapping("/api/v1/pricing-rules")
@RequiredArgsConstructor
@Tag(name = "Pricing Rules", description = "API Quản lý bảng giá theo khung giờ và tính tiền tự động")
public class PricingRuleController {

    private final PricingRuleService pricingRuleService;

    @GetMapping
    @Operation(summary = "[Public] Xem danh sách bảng giá (lọc theo loại sân và ngày thường/cuối tuần)")
    public ResponseEntity<ApiResponse<List<PricingRuleResponse>>> getAllPricingRules(
            @RequestParam(required = false) PitchType pitchType,
            @RequestParam(required = false) DayType dayType
    ) {
        List<PricingRuleResponse> rules = pricingRuleService.getAllPricingRules(pitchType, dayType);
        return ResponseEntity.ok(ApiResponse.ok("Lấy bảng giá thành công", rules));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "[Admin] Tạo khung giá mới")
    public ResponseEntity<ApiResponse<PricingRuleResponse>> createPricingRule(
            @Valid @RequestBody PricingRuleRequest request
    ) {
        PricingRuleResponse created = pricingRuleService.createPricingRule(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo khung giá thành công", created));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "[Admin] Cập nhật khung giá")
    public ResponseEntity<ApiResponse<PricingRuleResponse>> updatePricingRule(
            @PathVariable Long id,
            @Valid @RequestBody PricingRuleRequest request
    ) {
        PricingRuleResponse updated = pricingRuleService.updatePricingRule(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật khung giá thành công", updated));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "[Admin] Xóa khung giá")
    public ResponseEntity<ApiResponse<Void>> deletePricingRule(@PathVariable Long id) {
        pricingRuleService.deletePricingRule(id);
        return ResponseEntity.ok(ApiResponse.ok("Xóa khung giá thành công", null));
    }

    @PostMapping("/calculate")
    @Operation(summary = "[Public] Tính thử tổng tiền & tiền cọc (hỗ trợ đặt vắt qua nhiều khung giờ)")
    public ResponseEntity<ApiResponse<PriceCalculationResponse>> calculatePrice(
            @Valid @RequestBody PriceCalculationRequest request
    ) {
        PriceCalculationResponse result = pricingRuleService.calculatePrice(request);
        return ResponseEntity.ok(ApiResponse.ok("Tính giá thành công", result));
    }
}