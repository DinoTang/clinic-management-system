package com.clinic.management._schedule;

import com.clinic.management._appointment.Appointment;
import com.clinic.management._appointment.AppointmentRepository;
import com.clinic.management._appointment.AppointmentServiceImpl;
import com.clinic.management._doctor.entities.Doctor;
import com.clinic.management._email.EmailService;
import com.clinic.management._patient.Patient;
import com.clinic.management._patient.PatientRepository;
import com.clinic.management._reception.ReceptionRepository;
import com.clinic.management._room.entities.Room;
import com.clinic.management.common.enums.AppointmentStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DoctorScheduleSlotTest {

    @Mock
    private DoctorScheduleRepository scheduleRepository;

    @Mock
    private AppointmentRepository appointmentRepository;

    @Mock
    private PatientRepository patientRepository;

    @Mock
    private ReceptionRepository receptionRepository;

    @Mock
    private EmailService emailService;

    private DoctorScheduleServiceImpl scheduleService;
    private AppointmentServiceImpl appointmentService;

    @BeforeEach
    void setUp() {
        scheduleService = new DoctorScheduleServiceImpl(scheduleRepository, appointmentRepository);
        appointmentService = new AppointmentServiceImpl(
                appointmentRepository,
                scheduleRepository,
                patientRepository,
                receptionRepository,
                emailService
        );
    }

    private DoctorSchedule buildSchedule(String id, String doctorId, String roomId, LocalDate date,
                                         LocalTime start, LocalTime end, int maxPatients, String status) {
        Doctor doctor = new Doctor();
        doctor.setId(doctorId);

        Room room = new Room();
        room.setId(roomId);
        room.setRoomName("Phong " + roomId);

        DoctorSchedule schedule = new DoctorSchedule();
        schedule.setId(id);
        schedule.setDoctor(doctor);
        schedule.setRoom(room);
        schedule.setExaminationDate(date);
        schedule.setStartTime(start);
        schedule.setEndTime(end);
        schedule.setMaxPatients(maxPatients);
        schedule.setStatus(status);
        schedule.setDeleted(false);
        return schedule;
    }

    @Test
    void allowsAdjacentShiftsAndRejectsOverlappingShiftSameDoctor() {
        LocalDate targetDate = LocalDate.now().plusDays(1);
        DoctorSchedule shift1 = buildSchedule(
                "LT001", "BS001", "PK01", targetDate,
                LocalTime.of(7, 30), LocalTime.of(9, 30), 10, "MoDangKy"
        );

        when(scheduleRepository.findByExaminationDateAndDeletedFalse(targetDate)).thenReturn(List.of(shift1));
        when(scheduleRepository.findMaxScheduleId()).thenReturn("LT001");
        when(scheduleRepository.save(any(DoctorSchedule.class))).thenAnswer(inv -> inv.getArgument(0));
        when(appointmentRepository.countActiveAppointmentsByScheduleId("LT002")).thenReturn(0L);

        // Adjacent Ca 2 (09:30 - 11:30) does NOT overlap Ca 1 (07:30 - 09:30)
        DoctorSchedule shift2 = buildSchedule(
                null, "BS001", "PK01", targetDate,
                LocalTime.of(9, 30), LocalTime.of(11, 30), 10, "MoDangKy"
        );
        DoctorSchedule created = scheduleService.createSchedule(shift2);
        assertEquals("LT002", created.getId());
        assertEquals(10L, created.getRemainingSlots());

        // Overlapping 08:30 - 10:30 for same doctor is rejected
        DoctorSchedule overlapping = buildSchedule(
                null, "BS001", "PK02", targetDate,
                LocalTime.of(8, 30), LocalTime.of(10, 30), 10, "MoDangKy"
        );
        assertThrows(IllegalArgumentException.class, () -> scheduleService.createSchedule(overlapping));
    }

    @Test
    void populatesBookedCountAndRemainingSlotsOnQuery() {
        LocalDate targetDate = LocalDate.now().plusDays(1);
        DoctorSchedule shift1 = buildSchedule(
                "LT010", "BS001", "PK01", targetDate,
                LocalTime.of(7, 30), LocalTime.of(9, 30), 5, "MoDangKy"
        );
        when(scheduleRepository.findByDoctorIdAndExaminationDate("BS001", targetDate)).thenReturn(List.of(shift1));
        when(appointmentRepository.countActiveAppointmentsByScheduleId("LT010")).thenReturn(2L);

        List<DoctorSchedule> result = scheduleService.getSchedulesByDoctorAndDate("BS001", targetDate);
        assertEquals(1, result.size());
        assertEquals(2L, result.get(0).getBookedCount());
        assertEquals(3L, result.get(0).getRemainingSlots());
    }

    @Test
    void bookingReachesCapacityMarksFullRejectsNextAndReopensOnDelete() {
        LocalDate targetDate = LocalDate.now().plusDays(1);
        DoctorSchedule shift = buildSchedule(
                "LT020", "BS001", "PK01", targetDate,
                LocalTime.of(13, 30), LocalTime.of(15, 30), 2, "MoDangKy"
        );

        Patient patient = new Patient();
        patient.setId("BN002");
        patient.setFullName("Nguyen Van B");

        Appointment newAppt = Appointment.builder()
                .patientId("BN002")
                .doctorId("BS001")
                .scheduleId("LT020")
                .appointmentDate(targetDate)
                .appointmentTime(LocalTime.of(13, 30))
                .reason("Kham noi")
                .build();

        when(patientRepository.findByIdAndDeletedFalse("BN002")).thenReturn(Optional.of(patient));
        when(scheduleRepository.findById("LT020")).thenReturn(Optional.of(shift));
        when(appointmentRepository.existsByPatientIdAndScheduleIdAndDeletedFalseAndStatusNotIn(
                any(), any(), anyList()
        )).thenReturn(false);
        when(appointmentRepository.findLatestAppointmentId()).thenReturn("LH010");
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(scheduleRepository.save(any(DoctorSchedule.class))).thenAnswer(inv -> inv.getArgument(0));

        // Before save: 1 active booking; after save (during syncScheduleSlotStatus): 2 active bookings -> reaches maxPatients (2)
        when(appointmentRepository.countActiveAppointmentsByScheduleId("LT020")).thenReturn(1L, 2L);

        Appointment saved = appointmentService.createAppointment(newAppt);
        assertEquals("LH011", saved.getId());
        assertEquals("DaDay", shift.getStatus());

        // Next patient trying to book the full shift is blocked
        Patient patient3 = new Patient();
        patient3.setId("BN003");
        when(patientRepository.findByIdAndDeletedFalse("BN003")).thenReturn(Optional.of(patient3));
        Appointment thirdAppt = Appointment.builder()
                .patientId("BN003")
                .doctorId("BS001")
                .scheduleId("LT020")
                .appointmentDate(targetDate)
                .appointmentTime(LocalTime.of(13, 30))
                .build();
        assertThrows(IllegalStateException.class, () -> appointmentService.createAppointment(thirdAppt));

        // Cancelling / deleting one booking drops active bookings back to 1 -> reopens to MoDangKy
        saved.setStatus(AppointmentStatus.BOOKED);
        when(appointmentRepository.findById("LH011")).thenReturn(Optional.of(saved));
        when(appointmentRepository.countActiveAppointmentsByScheduleId("LT020")).thenReturn(1L);

        appointmentService.deleteAppointment("LH011");
        assertEquals("MoDangKy", shift.getStatus());
        verify(emailService).sendBookingConfirmationEmail(any());
    }

    @Test
    void expiresPastSchedulesToDaKetThucAndPreservesCancelled() {
        LocalDate yesterday = LocalDate.now().minusDays(1);
        LocalDate tomorrow = LocalDate.now().plusDays(1);

        DoctorSchedule pastOpen = buildSchedule(
                "LT030", "BS001", "PK01", yesterday,
                LocalTime.of(7, 30), LocalTime.of(9, 30), 10, "MoDangKy"
        );
        DoctorSchedule pastFull = buildSchedule(
                "LT031", "BS001", "PK01", yesterday,
                LocalTime.of(9, 30), LocalTime.of(11, 30), 10, "DaDay"
        );
        DoctorSchedule pastCancelled = buildSchedule(
                "LT032", "BS001", "PK01", yesterday,
                LocalTime.of(13, 30), LocalTime.of(15, 30), 10, "Huy"
        );
        DoctorSchedule futureOpen = buildSchedule(
                "LT033", "BS001", "PK01", tomorrow,
                LocalTime.of(7, 30), LocalTime.of(9, 30), 10, "MoDangKy"
        );

        when(scheduleRepository.findByDeletedFalse()).thenReturn(List.of(pastOpen, pastFull, pastCancelled, futureOpen));
        when(scheduleRepository.save(any(DoctorSchedule.class))).thenAnswer(inv -> inv.getArgument(0));

        int updated = scheduleService.expireEndedSchedules();
        assertEquals(2, updated);
        assertEquals("DaKetThuc", pastOpen.getStatus());
        assertEquals("DaKetThuc", pastFull.getStatus());
        assertEquals("Huy", pastCancelled.getStatus());
        assertEquals("MoDangKy", futureOpen.getStatus());

        // Ended schedule cannot be booked and syncScheduleSlotStatus keeps it DaKetThuc
        Patient patient = new Patient();
        patient.setId("BN004");
        when(patientRepository.findByIdAndDeletedFalse("BN004")).thenReturn(Optional.of(patient));
        when(scheduleRepository.findById("LT030")).thenReturn(Optional.of(pastOpen));

        Appointment pastBooking = Appointment.builder()
                .patientId("BN004")
                .doctorId("BS001")
                .scheduleId("LT030")
                .appointmentDate(yesterday)
                .appointmentTime(LocalTime.of(7, 30))
                .build();
        assertThrows(IllegalStateException.class, () -> appointmentService.createAppointment(pastBooking));
    }
}
