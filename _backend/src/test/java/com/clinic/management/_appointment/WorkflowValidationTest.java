package com.clinic.management._appointment;

import com.clinic.management._checkin.CheckInService;
import com.clinic.management._doctor.entities.Doctor;
import com.clinic.management._email.EmailService;
import com.clinic.management._medical_record.MedicalRecord;
import com.clinic.management._medical_record.MedicalRecordRepository;
import com.clinic.management._medicine.MedicineRepository;
import com.clinic.management._patient.Patient;
import com.clinic.management._patient.PatientPortalService;
import com.clinic.management._patient.PatientRepository;
import com.clinic.management._prescription.Prescription;
import com.clinic.management._prescription.PrescriptionDetail;
import com.clinic.management._prescription.PrescriptionRepository;
import com.clinic.management._prescription.PrescriptionServiceImpl;
import com.clinic.management._reception.Reception;
import com.clinic.management._reception.ReceptionRepository;
import com.clinic.management._reception.ReceptionServiceImpl;
import com.clinic.management._room.entities.Room;
import com.clinic.management._room.repositories.RoomRepository;
import com.clinic.management._schedule.DoctorSchedule;
import com.clinic.management._schedule.DoctorScheduleRepository;
import com.clinic.management._schedule.DoctorScheduleServiceImpl;
import com.clinic.management._service_assignment.ServiceAssignment;
import com.clinic.management._service_assignment.ServiceAssignmentRepository;
import com.clinic.management._service_assignment.ServiceAssignmentServiceImpl;
import com.clinic.management._service_catalog.ServiceCatalog;
import com.clinic.management._service_catalog.ServiceCatalogRepository;
import com.clinic.management._specialty.entities.Specialty;
import com.clinic.management._staff.repositories.StaffRepository;
import com.clinic.management.common.enums.AppointmentStatus;
import com.clinic.management.common.enums.RoomStatus;
import com.clinic.management.common.enums.ServiceCatalogStatus;
import com.clinic.management.common.enums.SpecialtyStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class WorkflowValidationTest {

    @Mock private AppointmentRepository appointmentRepository;
    @Mock private DoctorScheduleRepository scheduleRepository;
    @Mock private PatientRepository patientRepository;
    @Mock private ReceptionRepository receptionRepository;
    @Mock private EmailService emailService;
    @Mock private CheckInService checkInService;
    @Mock private StaffRepository staffRepository;
    @Mock private RoomRepository roomRepository;
    @Mock private MedicalRecordRepository medicalRecordRepository;
    @Mock private PrescriptionRepository prescriptionRepository;
    @Mock private MedicineRepository medicineRepository;
    @Mock private ServiceAssignmentRepository assignmentRepository;
    @Mock private ServiceCatalogRepository serviceCatalogRepository;

    private AppointmentServiceImpl appointmentService;
    private DoctorScheduleServiceImpl scheduleService;
    private ReceptionServiceImpl receptionService;
    private PrescriptionServiceImpl prescriptionService;
    private ServiceAssignmentServiceImpl serviceAssignmentService;

    @BeforeEach
    void setUp() {
        appointmentService = new AppointmentServiceImpl(
                appointmentRepository, scheduleRepository, patientRepository, receptionRepository, emailService);
        scheduleService = new DoctorScheduleServiceImpl(scheduleRepository, appointmentRepository);
        receptionService = new ReceptionServiceImpl(
                receptionRepository, patientRepository, appointmentRepository, appointmentService,
                checkInService, staffRepository, scheduleRepository, roomRepository);
        prescriptionService = new PrescriptionServiceImpl(
                prescriptionRepository, medicineRepository, medicalRecordRepository);
        serviceAssignmentService = new ServiceAssignmentServiceImpl(
                assignmentRepository, medicalRecordRepository, serviceCatalogRepository);
    }

    @Test
    void rejectsOverlappingSameDayBookingAcrossDifferentDoctors() {
        LocalDate tomorrow = LocalDate.now().plusDays(1);
        Patient p = new Patient();
        p.setId("BN001");
        when(patientRepository.findByIdAndDeletedFalse("BN001")).thenReturn(Optional.of(p));

        Doctor doc2 = new Doctor();
        doc2.setId("BS002");
        DoctorSchedule shift2 = new DoctorSchedule();
        shift2.setId("LT200");
        shift2.setDoctor(doc2);
        shift2.setExaminationDate(tomorrow);
        shift2.setStartTime(LocalTime.of(7, 30));
        shift2.setEndTime(LocalTime.of(9, 30));
        shift2.setMaxPatients(10);
        shift2.setStatus("MoDangKy");
        shift2.setDeleted(false);

        when(scheduleRepository.findById("LT200")).thenReturn(Optional.of(shift2));

        Appointment existing = Appointment.builder()
                .id("LH050")
                .patientId("BN001")
                .doctorId("BS001")
                .scheduleId("LT100")
                .appointmentDate(tomorrow)
                .appointmentTime(LocalTime.of(7, 30))
                .status(AppointmentStatus.BOOKED)
                .build();
        when(appointmentRepository.findByPatientIdAndAppointmentDateAndDeletedFalse("BN001", tomorrow))
                .thenReturn(List.of(existing));

        Appointment duplicateSlot = Appointment.builder()
                .patientId("BN001")
                .doctorId("BS002")
                .scheduleId("LT200")
                .appointmentDate(tomorrow)
                .appointmentTime(LocalTime.of(7, 30))
                .build();

        assertThrows(IllegalStateException.class, () -> appointmentService.createAppointment(duplicateSlot));
    }

    @Test
    void rejectsPastScheduleAndSpecialtyMismatch() {
        Doctor doc = new Doctor();
        doc.setId("BS001");
        Specialty spTim = new Specialty();
        spTim.setId("CK_TIM");
        spTim.setStatus(SpecialtyStatus.ACTIVE);
        doc.setSpecialty(spTim);

        Room roomNoi = new Room();
        roomNoi.setId("PK101");
        roomNoi.setStatus(RoomStatus.ACTIVE);
        Specialty spNoi = new Specialty();
        spNoi.setId("CK_NOI");
        roomNoi.setSpecialty(spNoi);

        DoctorSchedule past = new DoctorSchedule();
        past.setDoctor(doc);
        Room roomTim = new Room();
        roomTim.setId("PK102");
        roomTim.setStatus(RoomStatus.ACTIVE);
        roomTim.setSpecialty(spTim);
        past.setRoom(roomTim);
        past.setExaminationDate(LocalDate.now().minusDays(1));
        past.setStartTime(LocalTime.of(7, 30));
        past.setEndTime(LocalTime.of(9, 30));
        past.setMaxPatients(10);
        assertThrows(IllegalArgumentException.class, () -> scheduleService.createSchedule(past));

        DoctorSchedule mismatch = new DoctorSchedule();
        mismatch.setDoctor(doc);
        mismatch.setRoom(roomNoi);
        mismatch.setExaminationDate(LocalDate.now().plusDays(1));
        mismatch.setStartTime(LocalTime.of(7, 30));
        mismatch.setEndTime(LocalTime.of(9, 30));
        mismatch.setMaxPatients(10);
        assertThrows(IllegalArgumentException.class, () -> scheduleService.createSchedule(mismatch));
    }

    @Test
    void rejectsNonTodayReceptionAndRevertingCompletedQueueStatus() {
        Reception futureRec = new Reception();
        futureRec.setEmployeeId("NV001");
        futureRec.setRoomId("PK101");
        futureRec.setDoctorId("BS002");
        futureRec.setReceptionDate(LocalDate.now().plusDays(1));
        assertThrows(IllegalStateException.class, () -> receptionService.createReception(futureRec));

        Reception done = new Reception();
        done.setId("TD099");
        done.setReceptionDate(LocalDate.now());
        done.setQueueStatus("DaKham");
        done.setDeleted(false);
        when(receptionRepository.findById("TD099")).thenReturn(Optional.of(done));
        assertThrows(IllegalStateException.class, () -> receptionService.updateQueueStatus("TD099", "ChoKham"));
    }

    @Test
    void rejectsDuplicatePrescriptionAndInactiveServiceAssignment() {
        MedicalRecord record = new MedicalRecord();
        record.setId("BA099");
        record.setDeleted(false);
        when(medicalRecordRepository.findById("BA099")).thenReturn(Optional.of(record));
        when(prescriptionRepository.findByMedicalRecordIdAndDeletedFalse("BA099"))
                .thenReturn(Optional.of(new Prescription()));

        Prescription rx = new Prescription();
        rx.setMedicalRecordId("BA099");
        rx.setDetails(List.of(new PrescriptionDetail()));
        assertThrows(IllegalStateException.class, () -> prescriptionService.createPrescription(rx));

        ServiceCatalog inactiveService = new ServiceCatalog();
        inactiveService.setId("DV_OLD");
        inactiveService.setName("Dich vu cu");
        inactiveService.setStatus(ServiceCatalogStatus.INACTIVE);
        inactiveService.setDeleted(false);
        when(serviceCatalogRepository.findById("DV_OLD")).thenReturn(Optional.of(inactiveService));

        ServiceAssignment sa = new ServiceAssignment();
        sa.setMedicalRecordId("BA099");
        sa.setServiceId("DV_OLD");
        sa.setQuantity(1);
        assertThrows(IllegalStateException.class, () -> serviceAssignmentService.assignService(sa));
    }
}
