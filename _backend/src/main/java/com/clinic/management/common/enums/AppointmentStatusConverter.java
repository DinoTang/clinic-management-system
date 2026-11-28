package com.clinic.management.common.enums;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class AppointmentStatusConverter implements AttributeConverter<AppointmentStatus, String> {

    @Override
    public String convertToDatabaseColumn(AppointmentStatus attribute) {
        return attribute != null ? attribute.name() : null;
    }

    @Override
    public AppointmentStatus convertToEntityAttribute(String dbData) {
        if (dbData == null || dbData.trim().isEmpty()) {
            return null;
        }
        String normalized = dbData.trim().toUpperCase();
        switch (normalized) {
            case "DADAT":
            case "ĐÃ ĐẶT":
                return AppointmentStatus.BOOKED;
            case "DADEN":
            case "ĐÃ ĐẾN":
                return AppointmentStatus.ARRIVED;
            case "DAKHAM":
            case "ĐÃ KHÁM":
                return AppointmentStatus.EXAMINED;
            case "HOANTAT":
            case "HOÀN TẤT":
                return AppointmentStatus.COMPLETED;
            case "DAHUY":
            case "ĐÃ HỦY":
            case "ĐÃ HUỶ":
                return AppointmentStatus.CANCELLED;
            case "KHONGDEN":
            case "KHÔNG ĐẾN":
            case "QUAHAN":
            case "QUÁ HẠN":
                return AppointmentStatus.NO_SHOW;
            default:
                break;
        }
        try {
            return AppointmentStatus.valueOf(normalized);
        } catch (IllegalArgumentException e) {
            return AppointmentStatus.BOOKED;
        }
    }
}
