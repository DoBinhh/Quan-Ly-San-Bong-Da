package com.smartpitch.backend.service;

import com.smartpitch.backend.dto.request.PriceCalculationRequest;
import com.smartpitch.backend.dto.request.PricingRuleRequest;
import com.smartpitch.backend.dto.response.PriceCalculationResponse;
import com.smartpitch.backend.dto.response.PricingRuleResponse;
import com.smartpitch.backend.entity.enums.DayType;
import com.smartpitch.backend.entity.enums.PitchType;

import java.util.List;

public interface PricingRuleService {
    List<PricingRuleResponse> getAllPricingRules(PitchType pitchType, DayType dayType);
    PricingRuleResponse createPricingRule(PricingRuleRequest request);
    PricingRuleResponse updatePricingRule(Long id, PricingRuleRequest request);
    void deletePricingRule(Long id);
    PriceCalculationResponse calculatePrice(PriceCalculationRequest request);
}