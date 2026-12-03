package com.clinic.management._appointment;

import com.clinic.management._checkin.CheckInLog;
import com.clinic.management._email.EmailService;
import com.clinic.management._patient.PatientRepository;
import com.clinic.management._reception.ReceptionRepository;
import com.clinic.management._schedule.DoctorSchedule;
import com.clinic.management._schedule.DoctorScheduleRepository;
import com.clinic.management.common.enums.AppointmentStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CheckInWindowValidationTest {

    @Mock
    private AppointmentRepository appointmentRepository;
    @Mock
    private DoctorScheduleRepository scheduleRepository;
    @Mock
    private PatientRepository patientRepository;
    @Mock
    private ReceptionRepository receptionRepository;
    @Mock
    private EmailService emailService;

    private AppointmentServiceImpl appointmentService;

    @BeforeEach
    void setUp() {
        appointmentService = new AppointmentServiceImpl(
                appointmentRepository,
                scheduleRepository,
                patientRepository,
                receptionRepository,
                emailService
        );
    }

    private static DoctorSchedule afternoonShift(LocalDate date) {
        DoctorSchedule s = new DoctorSchedule();
        s.setId("LT100");
        s.setExaminationDate(date);
        s.setStartTime(LocalTime.of(13, 30));
        s.setEndTime(LocalTime.of(15, 30));
        s.setStatus("MoDangKy");
        s.setDeleted(false);
        return s;
    }

    private static Appointment appointment(LocalDate date, String scheduleId) {
        Appointment a = new Appointment();
        a.setId("LH100");
        a.setAppointmentDate(date);
        a.setAppointmentTime(LocalTime.of(13, 30));
        a.setScheduleId(scheduleId);
        a.setStatus(AppointmentStatus.BOOKED);
        return a;
    }

    @Test
    void rejectsCheckInBeforeAppointmentDate() {
        LocalDate today = LocalDate.of(2026, 12, 3);
        LocalDate tomorrow = today.plusDays(1);
        when(scheduleRepository.findById("LT100")).thenReturn(Optional.of(afternoonShift(tomorrow)));

        AppointmentService.CheckInWindowIssue issue = appointmentService.validateCheckInWindow(
                appointment(tomorrow, "LT100"), today, LocalTime.of(14, 0));

        assertNotNull(issue);
        assertEquals(CheckInLog.RESULT_WRONG_DATE, issue.resultCode());
    }

    @Test
    void rejectsCheckInMoreThan30MinutesBeforeShiftStart() {
        LocalDate today = LocalDate.of(2026, 12, 3);
        when(scheduleRepository.findById("LT100")).thenReturn(Optional.of(afternoonShift(today)));

        AppointmentService.CheckInWindowIssue issue = appointmentService.validateCheckInWindow(
                appointment(today, "LT100"), today, LocalTime.of(12, 59));

        assertNotNull(issue);
        assertEquals(CheckInLog.RESULT_WRONG_SHIFT, issue.resultCode());
    }

    @Test
    void allowsCheckInWithin30MinutesBeforeShiftStart() {
        LocalDate today = LocalDate.of(2026, 12, 3);
        when(scheduleRepository.findById("LT100")).thenReturn(Optional.of(afternoonShift(today)));

        AppointmentService.CheckInWindowIssue issue = appointmentService.validateCheckInWindow(
                appointment(today, "LT100"), today, LocalTime.of(13, 5));

        assertNull(issue);
    }

    @Test
    void allowsCheckInInsideShiftWindow() {
        LocalDate today = LocalDate.of(2026, 12, 3);
        when(scheduleRepository.findById("LT100")).thenReturn(Optional.of(afternoonShift(today)));

        AppointmentService.CheckInWindowIssue issue = appointmentService.validateCheckInWindow(
                appointment(today, "LT100"), today, LocalTime.of(14, 15));

        assertNull(issue);
    }

    @Test
    void rejectsCheckInAfterShiftEnd() {
        LocalDate today = LocalDate.of(2026, 12, 3);
        when(scheduleRepository.findById("LT100")).thenReturn(Optional.of(afternoonShift(today)));

        AppointmentService.CheckInWindowIssue issue = appointmentService.validateCheckInWindow(
                appointment(today, "LT100"), today, LocalTime.of(15, 31));

        assertNotNull(issue);
        assertEquals(CheckInLog.RESULT_EXPIRED, issue.resultCode());
    }

    @Test
    void rejectsCheckInWhenScheduleCancelled() {
        LocalDate today = LocalDate.of(2026, 12, 3);
        DoctorSchedule cancelled = afternoonShift(today);
        cancelled.setStatus("Huy");
        when(scheduleRepository.findById("LT100")).thenReturn(Optional.of(cancelled));

        AppointmentService.CheckInWindowIssue issue = appointmentService.validateCheckInWindow(
                appointment(today, "LT100"), today, LocalTime.of(14, 0));

        assertNotNull(issue);
        assertEquals(CheckInLog.RESULT_SCHEDULE_CANCELLED, issue.resultCode());
    }
}
