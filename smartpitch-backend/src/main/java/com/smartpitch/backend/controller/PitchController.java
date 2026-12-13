package com.smartpitch.backend.controller;

import com.smartpitch.backend.dto.request.PitchRelationRequest;
import com.smartpitch.backend.dto.request.PitchRequest;
import com.smartpitch.backend.dto.request.PitchStatusUpdateRequest;
import com.smartpitch.backend.dto.response.ApiResponse;
import com.smartpitch.backend.dto.response.PitchResponse;
import com.smartpitch.backend.entity.enums.PitchStatus;
import com.smartpitch.backend.entity.enums.PitchType;
import com.smartpitch.backend.service.PitchService;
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
@RequestMapping("/api/v1/pitches")
@RequiredArgsConstructor
@Tag(name = "Pitches", description = "API Quản lý sân bóng và quan hệ gộp/tách sân cha - con")
public class PitchController {

    private final PitchService pitchService;

    @GetMapping
    @Operation(summary = "[Public] Lấy danh sách sân bóng (có thể lọc theo loại sân và trạng thái)")
    public ResponseEntity<ApiResponse<List<PitchResponse>>> getAllPitches(
            @RequestParam(required = false) PitchType pitchType,
            @RequestParam(required = false) PitchStatus status
    ) {
        List<PitchResponse> pitches = pitchService.getAllPitches(pitchType, status);
        return ResponseEntity.ok(ApiResponse.ok("Lấy danh sách sân thành công", pitches));
    }

    @GetMapping("/{id}")
    @Operation(summary = "[Public] Xem chi tiết sân kèm danh sách sân cha / sân con liên kết")
    public ResponseEntity<ApiResponse<PitchResponse>> getPitchById(@PathVariable Long id) {
        PitchResponse pitch = pitchService.getPitchById(id);
        return ResponseEntity.ok(ApiResponse.ok(pitch));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "[Admin] Tạo sân bóng mới")
    public ResponseEntity<ApiResponse<PitchResponse>> createPitch(@Valid @RequestBody PitchRequest request) {
        PitchResponse created = pitchService.createPitch(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo sân bóng thành công", created));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "[Admin] Cập nhật thông tin sân bóng")
    public ResponseEntity<ApiResponse<PitchResponse>> updatePitch(
            @PathVariable Long id,
            @Valid @RequestBody PitchRequest request
    ) {
        PitchResponse updated = pitchService.updatePitch(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật sân bóng thành công", updated));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "[Admin] Đổi trạng thái sân (ACTIVE / MAINTENANCE)")
    public ResponseEntity<ApiResponse<PitchResponse>> updatePitchStatus(
            @PathVariable Long id,
            @Valid @RequestBody PitchStatusUpdateRequest request
    ) {
        PitchResponse updated = pitchService.updatePitchStatus(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật trạng thái sân thành công", updated));
    }

    @PostMapping("/{parentId}/children")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "[Admin] Gắn danh sách sân con vào sân cha (tạo sân gộp)")
    public ResponseEntity<ApiResponse<PitchResponse>> addChildPitches(
            @PathVariable Long parentId,
            @Valid @RequestBody PitchRelationRequest request
    ) {
        PitchResponse updated = pitchService.addChildPitches(parentId, request);
        return ResponseEntity.ok(ApiResponse.ok("Gắn sân con thành công", updated));
    }

    @DeleteMapping("/{parentId}/children/{childId}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "[Admin] Gỡ liên kết giữa sân cha và sân con")
    public ResponseEntity<ApiResponse<PitchResponse>> removeChildPitch(
            @PathVariable Long parentId,
            @PathVariable Long childId
    ) {
        PitchResponse updated = pitchService.removeChildPitch(parentId, childId);
        return ResponseEntity.ok(ApiResponse.ok("Gỡ liên kết sân con thành công", updated));
    }
}