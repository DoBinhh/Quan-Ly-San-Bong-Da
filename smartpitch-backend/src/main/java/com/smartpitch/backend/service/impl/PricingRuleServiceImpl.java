package com.smartpitch.backend.service.impl;

import com.smartpitch.backend.dto.request.PriceCalculationRequest;
import com.smartpitch.backend.dto.request.PricingRuleRequest;
import com.smartpitch.backend.dto.response.PriceCalculationResponse;
import com.smartpitch.backend.dto.response.PricingRuleResponse;
import com.smartpitch.backend.entity.PricingRule;
import com.smartpitch.backend.entity.enums.DayType;
import com.smartpitch.backend.entity.enums.PitchType;
import com.smartpitch.backend.exception.BadRequestException;
import com.smartpitch.backend.exception.ResourceNotFoundException;
import com.smartpitch.backend.repository.PricingRuleRepository;
import com.smartpitch.backend.service.PricingRuleService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PricingRuleServiceImpl implements PricingRuleService {

    private final PricingRuleRepository pricingRuleRepository;

    @Value("${app.pitch.open-time:05:00}")
    private String openTimeConfig;

    @Value("${app.pitch.close-time:23:00}")
    private String closeTimeConfig;

    @Value("${app.booking.deposit-rate:0.30}")
    private BigDecimal depositRate;

    @Override
    @Transactional(readOnly = true)
    public List<PricingRuleResponse> getAllPricingRules(PitchType pitchType, DayType dayType) {
        List<PricingRule> rules;
        if (pitchType != null && dayType != null) {
            rules = pricingRuleRepository.findByPitchTypeAndDayTypeOrderByStartTimeAsc(pitchType, dayType);
        } else if (pitchType != null) {
            rules = pricingRuleRepository.findByPitchTypeOrderByDayTypeAscStartTimeAsc(pitchType);
        } else if (dayType != null) {
            rules = pricingRuleRepository.findByDayTypeOrderByPitchTypeAscStartTimeAsc(dayType);
        } else {
            rules = pricingRuleRepository.findAllByOrderByPitchTypeAscDayTypeAscStartTimeAsc();
        }
        return rules.stream().map(PricingRuleResponse::fromEntity).toList();
    }

    @Override
    @Transactional
    public PricingRuleResponse createPricingRule(PricingRuleRequest request) {
        validateTimeRange(request.getStartTime(), request.getEndTime());

        if (pricingRuleRepository.existsOverlappingRule(
                request.getPitchType(), request.getDayType(),
                request.getStartTime(), request.getEndTime(), null)) {
            throw new BadRequestException("Khung giờ này bị chồng chéo với một bảng giá đã tồn tại");
        }

        PricingRule rule = PricingRule.builder()
                .pitchType(request.getPitchType())
                .dayType(request.getDayType())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .pricePerHour(request.getPricePerHour())
                .build();

        return PricingRuleResponse.fromEntity(pricingRuleRepository.save(rule));
    }

    @Override
    @Transactional
    public PricingRuleResponse updatePricingRule(Long id, PricingRuleRequest request) {
        PricingRule rule = pricingRuleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy khung giá với ID: " + id));

        validateTimeRange(request.getStartTime(), request.getEndTime());

        if (pricingRuleRepository.existsOverlappingRule(
                request.getPitchType(), request.getDayType(),
                request.getStartTime(), request.getEndTime(), id)) {
            throw new BadRequestException("Khung giờ cập nhật bị chồng chéo với một bảng giá khác");
        }

        rule.setPitchType(request.getPitchType());
        rule.setDayType(request.getDayType());
        rule.setStartTime(request.getStartTime());
        rule.setEndTime(request.getEndTime());
        rule.setPricePerHour(request.getPricePerHour());

        return PricingRuleResponse.fromEntity(pricingRuleRepository.save(rule));
    }

    @Override
    @Transactional
    public void deletePricingRule(Long id) {
        PricingRule rule = pricingRuleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy khung giá với ID: " + id));
        pricingRuleRepository.delete(rule);
    }

    @Override
    @Transactional(readOnly = true)
    public PriceCalculationResponse calculatePrice(PriceCalculationRequest request) {
        validateTimeRange(request.getStartTime(), request.getEndTime());

        DayOfWeek dayOfWeek = request.getBookingDate().getDayOfWeek();
        DayType dayType = (dayOfWeek == DayOfWeek.SATURDAY || dayOfWeek == DayOfWeek.SUNDAY)
                ? DayType.WEEKEND
                : DayType.WEEKDAY;

        List<PricingRule> rules = pricingRuleRepository
                .findByPitchTypeAndDayTypeOrderByStartTimeAsc(request.getPitchType(), dayType);

        if (rules.isEmpty()) {
            throw new BadRequestException("Chưa có bảng giá cho loại sân " + request.getPitchType() + " vào " + dayType);
        }

        List<PriceCalculationResponse.BreakdownItem> breakdown = new ArrayList<>();
        BigDecimal totalPrice = BigDecimal.ZERO;
        LocalTime current = request.getStartTime();
        LocalTime targetEnd = request.getEndTime();

        for (PricingRule rule : rules) {
            if (!rule.getEndTime().isAfter(current)) {
                continue;
            }
            if (!rule.getStartTime().isBefore(targetEnd)) {
                break;
            }
            if (rule.getStartTime().isAfter(current)) {
                throw new BadRequestException("Chưa cấu hình giá cho khung giờ từ " + current + " đến " + rule.getStartTime());
            }

            LocalTime segmentEnd = rule.getEndTime().isBefore(targetEnd) ? rule.getEndTime() : targetEnd;
            long minutes = Duration.between(current, segmentEnd).toMinutes();

            BigDecimal subtotal = rule.getPricePerHour()
                    .multiply(BigDecimal.valueOf(minutes))
                    .divide(BigDecimal.valueOf(60), 0, RoundingMode.HALF_UP);

            breakdown.add(PriceCalculationResponse.BreakdownItem.builder()
                    .fromTime(current)
                    .toTime(segmentEnd)
                    .minutes(minutes)
                    .pricePerHour(rule.getPricePerHour())
                    .subtotal(subtotal)
                    .build());

            totalPrice = totalPrice.add(subtotal);
            current = segmentEnd;

            if (!current.isBefore(targetEnd)) {
                break;
            }
        }

        if (current.isBefore(targetEnd)) {
            throw new BadRequestException("Chưa cấu hình giá cho khung giờ từ " + current + " đến " + targetEnd);
        }

        long totalMinutes = Duration.between(request.getStartTime(), targetEnd).toMinutes();
        BigDecimal depositAmount = totalPrice.multiply(depositRate).setScale(0, RoundingMode.HALF_UP);

        return PriceCalculationResponse.builder()
                .pitchType(request.getPitchType())
                .bookingDate(request.getBookingDate())
                .dayType(dayType)
                .startTime(request.getStartTime())
                .endTime(targetEnd)
                .totalMinutes(totalMinutes)
                .totalPrice(totalPrice)
                .depositAmount(depositAmount)
                .breakdown(breakdown)
                .build();
    }

    private void validateTimeRange(LocalTime startTime, LocalTime endTime) {
        if (!startTime.isBefore(endTime)) {
            throw new BadRequestException("Giờ bắt đầu phải trước giờ kết thúc");
        }
        LocalTime openTime = LocalTime.parse(openTimeConfig);
        LocalTime closeTime = LocalTime.parse(closeTimeConfig);
        if (startTime.isBefore(openTime) || endTime.isAfter(closeTime)) {
            throw new BadRequestException("Khung giờ phải nằm trong giờ hoạt động của sân (" + openTime + " - " + closeTime + ")");
        }
    }
}