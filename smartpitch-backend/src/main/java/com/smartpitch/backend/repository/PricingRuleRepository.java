package com.smartpitch.backend.repository;

import com.smartpitch.backend.entity.PricingRule;
import com.smartpitch.backend.entity.enums.DayType;
import com.smartpitch.backend.entity.enums.PitchType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PricingRuleRepository extends JpaRepository<PricingRule, Long> {
    List<PricingRule> findByPitchTypeAndDayTypeOrderByStartTimeAsc(PitchType pitchType, DayType dayType);
}