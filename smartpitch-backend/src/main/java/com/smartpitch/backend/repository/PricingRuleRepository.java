package com.smartpitch.backend.repository;

import com.smartpitch.backend.entity.PricingRule;
import com.smartpitch.backend.entity.enums.DayType;
import com.smartpitch.backend.entity.enums.PitchType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalTime;
import java.util.List;

public interface PricingRuleRepository extends JpaRepository<PricingRule, Long> {
    List<PricingRule> findByPitchTypeAndDayTypeOrderByStartTimeAsc(PitchType pitchType, DayType dayType);

    List<PricingRule> findByPitchTypeOrderByDayTypeAscStartTimeAsc(PitchType pitchType);

    List<PricingRule> findByDayTypeOrderByPitchTypeAscStartTimeAsc(DayType dayType);

    List<PricingRule> findAllByOrderByPitchTypeAscDayTypeAscStartTimeAsc();

    @Query("SELECT COUNT(r) > 0 FROM PricingRule r " +
            "WHERE r.pitchType = :pitchType AND r.dayType = :dayType " +
            "AND r.startTime < :endTime AND r.endTime > :startTime " +
            "AND (:excludeId IS NULL OR r.id <> :excludeId)")
    boolean existsOverlappingRule(
            @Param("pitchType") PitchType pitchType,
            @Param("dayType") DayType dayType,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime,
            @Param("excludeId") Long excludeId
    );
}