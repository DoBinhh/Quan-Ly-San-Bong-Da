package com.smartpitch.backend.entity.enums;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class PitchTypeConverter implements AttributeConverter<PitchType, String> {

    @Override
    public String convertToDatabaseColumn(PitchType attribute) {
        return attribute == null ? null : attribute.getCode();
    }

    @Override
    public PitchType convertToEntityAttribute(String dbData) {
        return dbData == null ? null : PitchType.fromCode(dbData);
    }
}