package com.smartpitch.backend.dto.response;

import com.smartpitch.backend.entity.PricingRule;
import com.smartpitch.backend.entity.enums.DayType;
import com.smartpitch.backend.entity.enums.PitchType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PricingRuleResponse {
    private Long id;
    private PitchType pitchType;
    private DayType dayType;
    private LocalTime startTime;
    private LocalTime endTime;
    private BigDecimal pricePerHour;

    public static PricingRuleResponse fromEntity(PricingRule rule) {
        return PricingRuleResponse.builder()
                .id(rule.getId())
                .pitchType(rule.getPitchType())
                .dayType(rule.getDayType())
                .startTime(rule.getStartTime())
                .endTime(rule.getEndTime())
                .pricePerHour(rule.getPricePerHour())
                .build();
    }
}