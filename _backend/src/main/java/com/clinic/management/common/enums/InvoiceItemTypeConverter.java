package com.clinic.management.common.enums;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class InvoiceItemTypeConverter implements AttributeConverter<InvoiceItemType, String> {

    @Override
    public String convertToDatabaseColumn(InvoiceItemType attribute) {
        return attribute != null ? attribute.name() : null;
    }

    @Override
    public InvoiceItemType convertToEntityAttribute(String dbData) {
        if (dbData == null || dbData.trim().isEmpty()) {
            return null;
        }
        String normalized = dbData.trim().toUpperCase();
        if ("PHIKHAM".equals(normalized) || "PHÍ KHÁM".equals(normalized)) {
            return InvoiceItemType.EXAMINATION_FEE;
        }
        if ("DICHVU".equals(normalized) || "DỊCH VỤ".equals(normalized)) {
            return InvoiceItemType.SERVICE;
        }
        if ("THUOC".equals(normalized) || "THUỐC".equals(normalized)) {
            return InvoiceItemType.MEDICINE;
        }
        try {
            return InvoiceItemType.valueOf(normalized);
        } catch (IllegalArgumentException e) {
            return InvoiceItemType.SERVICE;
        }
    }
}
