package com.smartpitch.backend.entity.enums;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

import java.util.Arrays;

@Getter
@RequiredArgsConstructor
public enum PitchType {
    PITCH_5("5"),
    PITCH_7("7"),
    PITCH_9("9");

    private final String code;

    public static PitchType fromCode(String code) {
        return Arrays.stream(values())
                .filter(t -> t.code.equals(code))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Loại sân không hợp lệ: " + code));
    }
}