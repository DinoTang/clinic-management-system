package com.clinic.management.common.enums;

import com.fasterxml.jackson.annotation.JsonCreator;

public enum AppointmentStatus {
    BOOKED("Đã đặt"),
    ARRIVED("Đã đến"),
    EXAMINED("Đã khám"),
    COMPLETED("Hoàn tất"),
    CANCELLED("Đã hủy"),
    NO_SHOW("Không đến")
    ;

    private final String description;

    private AppointmentStatus(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }

    @JsonCreator
    public static AppointmentStatus fromValue(String rawValue) {
        if (rawValue == null || rawValue.trim().isEmpty()) {
            return null;
        }
        String normalized = rawValue.trim().toUpperCase();
        switch (normalized) {
            case "DADAT":
            case "ĐÃ ĐẶT":
                return BOOKED;
            case "DADEN":
            case "ĐÃ ĐẾN":
                return ARRIVED;
            case "DAKHAM":
            case "ĐÃ KHÁM":
                return EXAMINED;
            case "HOANTAT":
            case "HOÀN TẤT":
                return COMPLETED;
            case "DAHUY":
            case "ĐÃ HỦY":
            case "ĐÃ HUỶ":
                return CANCELLED;
            case "KHONGDEN":
            case "KHÔNG ĐẾN":
            case "QUAHAN":
            case "QUÁ HẠN":
                return NO_SHOW;
            default:
                break;
        }
        for (AppointmentStatus item : values()) {
            if (item.name().equalsIgnoreCase(normalized)
                    || item.description.equalsIgnoreCase(rawValue.trim())) {
                return item;
            }
        }
        throw new IllegalArgumentException("Invalid AppointmentStatus: " + rawValue);
    }

    @Override
    public String toString() {
        return this.description;
    }
}
