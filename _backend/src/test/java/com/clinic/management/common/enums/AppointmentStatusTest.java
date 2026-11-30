package com.clinic.management.common.enums;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.clinic.management._appointment.Appointment;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class AppointmentStatusTest {

    private final JsonMapper mapper = JsonMapper.builder().build();

    @Test
    void deserializesEnumNameDescriptionAndLegacyVietnameseValues() {
        Appointment fromLegacy = mapper.readValue("{\"status\":\"DaDat\"}", Appointment.class);
        Appointment fromEnum = mapper.readValue("{\"status\":\"BOOKED\"}", Appointment.class);
        Appointment fromDesc = mapper.readValue("{\"status\":\"Đã đặt\"}", Appointment.class);
        Appointment fromNoShow = mapper.readValue("{\"status\":\"NO_SHOW\"}", Appointment.class);

        assertEquals(AppointmentStatus.BOOKED, fromLegacy.getStatus());
        assertEquals(AppointmentStatus.BOOKED, fromEnum.getStatus());
        assertEquals(AppointmentStatus.BOOKED, fromDesc.getStatus());
        assertEquals(AppointmentStatus.NO_SHOW, fromNoShow.getStatus());
    }
}
