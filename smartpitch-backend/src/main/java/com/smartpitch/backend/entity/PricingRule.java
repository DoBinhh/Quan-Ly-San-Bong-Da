package com.smartpitch.backend.entity;

import com.smartpitch.backend.entity.enums.DayType;
import com.smartpitch.backend.entity.enums.PitchType;
import com.smartpitch.backend.entity.enums.PitchTypeConverter;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalTime;

@Entity
@Table(name = "pricing_rules")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PricingRule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Convert(converter = PitchTypeConverter.class)
    @Column(name = "pitch_type", nullable = false, columnDefinition = "ENUM('5', '7', '9')")
    private PitchType pitchType;

    @Enumerated(EnumType.STRING)
    @Column(name = "day_type", nullable = false, columnDefinition = "ENUM('WEEKDAY', 'WEEKEND')")
    private DayType dayType;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    @Column(name = "price_per_hour", nullable = false, precision = 12, scale = 2)
    private BigDecimal pricePerHour;
}