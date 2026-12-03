package com.clinic.management._appointment;

import com.clinic.management._checkin.CheckInLog;
import com.clinic.management._email.EmailService;
import com.clinic.management._patient.Patient;
import com.clinic.management._patient.PatientRepository;
import com.clinic.management._reception.Reception;
import com.clinic.management._reception.ReceptionRepository;
import com.clinic.management._schedule.DoctorSchedule;
import com.clinic.management._schedule.DoctorScheduleRepository;
import com.clinic.management._schedule.DoctorScheduleService;
import com.clinic.management.common.enums.AppointmentStatus;
import com.clinic.management.common.enums.SpecialtyStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AppointmentServiceImpl implements AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final DoctorScheduleRepository scheduleRepository;
    private final PatientRepository patientRepository;
    private final ReceptionRepository receptionRepository;
    private final EmailService emailService;

    private synchronized String generateNextAppointmentId() {
        String latestId = appointmentRepository.findLatestAppointmentId();
        int nextNumber = 1;
        if (latestId != null && latestId.startsWith("LH")) {
            try {
                nextNumber = Integer.parseInt(latestId.substring(2)) + 1;
            } catch (NumberFormatException ignored) {
            }
        }
        return String.format("LH%03d", nextNumber);
    }

    @Override
    public List<Appointment> getAllAppointments() {
        expireOverdueAppointments();
        return appointmentRepository.findByDeletedFalse();
    }

    @Override
    public Page<Appointment> findAll(int page, int size, AppointmentStatus status, String search) {
        expireOverdueAppointments();
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));

        return appointmentRepository.findAll((root, query, cb) -> cb.and(
            cb.or(cb.isFalse(root.get("deleted")), cb.isNull(root.get("deleted"))),
            status == null
                ? cb.conjunction() : cb.equal(root.get("status"), status),
            search == null || search.isBlank()
            ? cb.conjunction()
            : cb.or(
                cb.like(cb.lower(root.get("id")), "%" + search.toLowerCase() + "%"),
                cb.like(cb.lower(root.get("patientId")), "%" + search.toLowerCase() + "%"),
                cb.like(cb.lower(root.get("doctorId")), "%" + search.toLowerCase() + "%"),
                cb.like(cb.lower(root.get("scheduleId")), "%" + search.toLowerCase() + "%"),
                cb.like(cb.lower(root.get("reason")), "%" + search.toLowerCase() + "%")
            )
        ), pageable);
    }

    @Override
    public Appointment getAppointmentById(String id) {
        Appointment appointment = appointmentRepository.findById(id)
                .filter(a -> !Boolean.TRUE.equals(a.getDeleted()))
                .orElse(null);
        if (appointment != null) {
            expireIfOverdue(appointment);
        }
        return appointment;
    }

    @Override
    public List<Appointment> getAppointmentsByDoctor(String doctorId) {
        expireOverdueAppointments();
        return appointmentRepository.findByDoctorIdAndDeletedFalse(doctorId);
    }

    @Override
    public List<Appointment> getAppointmentsByPatient(String patientId) {
        expireOverdueAppointments();
        return appointmentRepository.findByPatientIdAndDeletedFalse(patientId);
    }

    @Override
    public List<Appointment> getAppointmentsBySchedule(String scheduleId) {
        expireOverdueAppointments();
        return appointmentRepository.findByScheduleIdAndDeletedFalse(scheduleId);
    }

    @Override
    public List<Appointment> getAppointmentsByDate(LocalDate date) {
        expireOverdueAppointments();
        return appointmentRepository.findByAppointmentDateAndDeletedFalse(date);
    }

    @Override
    @Transactional
    public Appointment createAppointment(Appointment appointment) {
        if (appointment == null
                || isBlank(appointment.getPatientId())
                || isBlank(appointment.getDoctorId())
                || isBlank(appointment.getScheduleId())
                || appointment.getAppointmentDate() == null
                || appointment.getAppointmentTime() == null) {
            throw new IllegalArgumentException("Bệnh nhân, bác sĩ, ca trực, ngày và giờ hẹn là bắt buộc.");
        }
        Patient patient = patientRepository.findByIdAndDeletedFalse(appointment.getPatientId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bệnh nhân: " + appointment.getPatientId()));

        DoctorSchedule schedule = scheduleRepository.findById(appointment.getScheduleId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy thông tin ca trực: " + appointment.getScheduleId()));

        if (Boolean.TRUE.equals(schedule.getDeleted())) {
            throw new IllegalStateException("Ca trực này hiện không còn khả dụng!");
        }
        if ("Huy".equalsIgnoreCase(schedule.getStatus())) {
            throw new IllegalStateException("Ca trực này đã bị hủy, vui lòng chọn ca khác!");
        }
        if ("DaKetThuc".equalsIgnoreCase(schedule.getStatus())) {
            throw new IllegalStateException("Ca khám này đã kết thúc, vui lòng chọn ca khác!");
        }
        LocalDate today = LocalDate.now();
        LocalTime now = LocalTime.now();
        if (DoctorScheduleService.isScheduleEnded(schedule, today, now)) {
            throw new IllegalStateException("Ca khám này đã qua khung giờ nhận khách, vui lòng chọn ca khác!");
        }
        if (schedule.getDoctor() == null
                || !appointment.getDoctorId().equals(schedule.getDoctor().getId())
                || !appointment.getAppointmentDate().equals(schedule.getExaminationDate())
                || schedule.getStartTime() == null
                || schedule.getEndTime() == null
                || appointment.getAppointmentTime().isBefore(schedule.getStartTime())
                || !appointment.getAppointmentTime().isBefore(schedule.getEndTime())) {
            throw new IllegalArgumentException("Ngày, giờ hoặc bác sĩ không khớp với ca trực đã chọn.");
        }
        if (schedule.getDoctor().isDeleted()) {
            throw new IllegalStateException("Bác sĩ thuộc ca trực này hiện không còn hoạt động.");
        }
        if (schedule.getDoctor().getSpecialty() != null
                && (schedule.getDoctor().getSpecialty().isDeleted()
                || schedule.getDoctor().getSpecialty().getStatus() == SpecialtyStatus.INACTIVE)) {
            throw new IllegalStateException("Chuyên khoa thuộc ca trực này hiện đang ngừng hoạt động.");
        }

        boolean alreadyBooked = appointmentRepository.existsByPatientIdAndScheduleIdAndDeletedFalseAndStatusNotIn(
                appointment.getPatientId(),
                appointment.getScheduleId(),
                List.of(AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW)
        );
        if (alreadyBooked) {
            throw new IllegalStateException("Bệnh nhân này đã có lịch hẹn trong ca trực hiện tại!");
        }

        validateNoSameDayTimeConflict(appointment, schedule);

        long currentBookings = appointmentRepository.countActiveAppointmentsByScheduleId(appointment.getScheduleId());
        if ("DaDay".equalsIgnoreCase(schedule.getStatus())
                || (schedule.getMaxPatients() != null && currentBookings >= schedule.getMaxPatients())) {
            if (!"DaDay".equalsIgnoreCase(schedule.getStatus())
                    && schedule.getMaxPatients() != null
                    && currentBookings >= schedule.getMaxPatients()) {
                schedule.setStatus("DaDay");
                scheduleRepository.save(schedule);
            }
            throw new IllegalStateException("Ca khám này đã hết slot (Tối đa: " + schedule.getMaxPatients() + " BN)!");
        }

        if (appointment.getId() == null || appointment.getId().isBlank()) {
            appointment.setId(generateNextAppointmentId());
        }
        appointment.setDeleted(false);

        if (appointment.getStatus() == null) {
            appointment.setStatus(AppointmentStatus.BOOKED);
        }
        Appointment savedAppointment = appointmentRepository.save(appointment);

        syncScheduleSlotStatus(schedule.getId());

        emailService.sendBookingConfirmationEmail(buildBookingEmailPayload(savedAppointment, patient, schedule));

        return savedAppointment;
    }

    private EmailService.BookingEmailPayload buildBookingEmailPayload(
            Appointment appointment,
            Patient patient,
            DoctorSchedule schedule
    ) {
        String toEmail = (patient.getEmail() != null && !patient.getEmail().isBlank())
                ? patient.getEmail()
                : (patient.getUser() != null ? patient.getUser().getEmail() : null);

        String patientName = (patient.getFullName() != null && !patient.getFullName().isBlank())
                ? patient.getFullName()
                : (patient.getUser() != null ? patient.getUser().getFullName() : patient.getId());

        String doctorName = (schedule.getDoctor() != null && schedule.getDoctor().getUser() != null)
                ? schedule.getDoctor().getUser().getFullName()
                : appointment.getDoctorId();

        String specialtyName = (schedule.getDoctor() != null && schedule.getDoctor().getSpecialty() != null)
                ? schedule.getDoctor().getSpecialty().getName()
                : "";

        String roomDisplay = "";
        if (schedule.getRoom() != null) {
            String roomName = schedule.getRoom().getRoomName() != null
                    ? schedule.getRoom().getRoomName()
                    : schedule.getRoom().getId();
            String roomNum = schedule.getRoom().getRoomNumber() != null
                    ? " (" + schedule.getRoom().getRoomNumber() + ")"
                    : "";
            roomDisplay = roomName + roomNum;
        }

        DateTimeFormatter dateFmt = DateTimeFormatter.ofPattern("dd/MM/yyyy");
        DateTimeFormatter timeFmt = DateTimeFormatter.ofPattern("HH:mm");
        String apptDate = appointment.getAppointmentDate() != null
                ? appointment.getAppointmentDate().format(dateFmt)
                : "";
        String apptTime = appointment.getAppointmentTime() != null
                ? appointment.getAppointmentTime().format(timeFmt)
                : "";
        String shiftWindow = (schedule.getStartTime() != null && schedule.getEndTime() != null)
                ? schedule.getStartTime().format(timeFmt) + " - " + schedule.getEndTime().format(timeFmt)
                : "";

        return new EmailService.BookingEmailPayload(
                toEmail,
                patientName,
                appointment.getId(),
                apptDate,
                apptTime,
                shiftWindow,
                doctorName,
                specialtyName,
                roomDisplay,
                appointment.getReason()
        );
    }

    @Override
    public Appointment updateAppointment(String id, Appointment appointment) {
        Appointment existing = appointmentRepository.findById(id).orElse(null);
        if (existing == null) {
            return null;
        }
        existing.setPatientId(appointment.getPatientId());
        existing.setDoctorId(appointment.getDoctorId());
        existing.setScheduleId(appointment.getScheduleId());
        existing.setAppointmentDate(appointment.getAppointmentDate());
        existing.setAppointmentTime(appointment.getAppointmentTime());
        existing.setReason(appointment.getReason());
        if (appointment.getStatus() != null) {
            existing.setStatus(appointment.getStatus());
        }
        Appointment saved = appointmentRepository.save(existing);
        syncScheduleSlotStatus(saved.getScheduleId());
        return saved;
    }

    @Override
    public void deleteAppointment(String id) {
        Appointment existing = appointmentRepository.findById(id).orElse(null);
        if (existing != null) {
            existing.setDeleted(true);
            appointmentRepository.save(existing);
            syncScheduleSlotStatus(existing.getScheduleId());
        }
    }

    @Override
    @Transactional
    public void syncScheduleSlotStatus(String scheduleId) {
        if (isBlank(scheduleId)) {
            return;
        }
        scheduleRepository.findById(scheduleId)
                .filter(s -> !Boolean.TRUE.equals(s.getDeleted()))
                .ifPresent(schedule -> {
                    if ("Huy".equalsIgnoreCase(schedule.getStatus())
                            || "DaKetThuc".equalsIgnoreCase(schedule.getStatus())) {
                        return;
                    }
                    if (DoctorScheduleService.isScheduleEnded(schedule, LocalDate.now(), LocalTime.now())) {
                        schedule.setStatus("DaKetThuc");
                        scheduleRepository.save(schedule);
                        return;
                    }
                    long activeCount = appointmentRepository.countActiveAppointmentsByScheduleId(schedule.getId());
                    Integer max = schedule.getMaxPatients();
                    if (max != null && activeCount >= max) {
                        if (!"DaDay".equalsIgnoreCase(schedule.getStatus())) {
                            schedule.setStatus("DaDay");
                            scheduleRepository.save(schedule);
                        }
                    } else if ("DaDay".equalsIgnoreCase(schedule.getStatus())) {
                        schedule.setStatus("MoDangKy");
                        scheduleRepository.save(schedule);
                    }
                });
    }

    @Override
    @EventListener(ApplicationReadyEvent.class)
    @Scheduled(fixedDelay = 60000)
    @Transactional
    public int expireOverdueAppointments() {
        List<Appointment> candidates = appointmentRepository.findByDeletedFalseAndStatusIn(
                List.of(AppointmentStatus.BOOKED, AppointmentStatus.ARRIVED)
        );
        if (candidates == null || candidates.isEmpty()) {
            return 0;
        }
        LocalDate today = LocalDate.now();
        LocalTime now = LocalTime.now();
        int updated = 0;
        for (Appointment appointment : candidates) {
            if (processOverdueAppointment(appointment, today, now)) {
                updated++;
            }
        }
        return updated;
    }

    @Override
    @Transactional
    public boolean expireIfOverdue(Appointment appointment) {
        if (appointment == null || Boolean.TRUE.equals(appointment.getDeleted())) {
            return false;
        }
        return processOverdueAppointment(appointment, LocalDate.now(), LocalTime.now());
    }

    private boolean processOverdueAppointment(Appointment appointment, LocalDate today, LocalTime now) {
        if (appointment.getStatus() != AppointmentStatus.BOOKED
                && appointment.getStatus() != AppointmentStatus.ARRIVED) {
            return false;
        }

        DoctorSchedule schedule = (appointment.getScheduleId() != null && !appointment.getScheduleId().isBlank())
                ? scheduleRepository.findById(appointment.getScheduleId()).orElse(null)
                : null;

        if (!isPastExaminationWindow(appointment, schedule, today, now)) {
            return false;
        }

        List<Reception> receptions = receptionRepository.findByAppointmentIdAndDeletedFalse(appointment.getId());
        boolean hasExamined = receptions.stream().anyMatch(r -> "DaKham".equalsIgnoreCase(r.getQueueStatus()));
        if (hasExamined) {
            appointment.setStatus(AppointmentStatus.COMPLETED);
            appointmentRepository.save(appointment);
            return false;
        }
        boolean currentlyExamining = receptions.stream().anyMatch(r -> "DangKham".equalsIgnoreCase(r.getQueueStatus()));
        if (currentlyExamining) {
            return false;
        }

        for (Reception r : receptions) {
            if ("ChoKham".equalsIgnoreCase(r.getQueueStatus()) || "BoQua".equalsIgnoreCase(r.getQueueStatus())) {
                r.setQueueStatus("QuaHan");
                receptionRepository.save(r);
            }
        }

        appointment.setStatus(AppointmentStatus.NO_SHOW);
        appointmentRepository.save(appointment);
        syncScheduleSlotStatus(appointment.getScheduleId());
        return true;
    }

    private boolean isPastExaminationWindow(Appointment appointment, DoctorSchedule schedule, LocalDate today, LocalTime now) {
        LocalDate apptDate = appointment.getAppointmentDate();
        if (apptDate == null) {
            return false;
        }
        if (apptDate.isBefore(today)) {
            return true;
        }
        if (apptDate.isEqual(today)) {
            LocalTime cutoff = (schedule != null && schedule.getEndTime() != null)
                    ? schedule.getEndTime()
                    : appointment.getAppointmentTime();
            return cutoff != null && now.isAfter(cutoff);
        }
        return false;
    }

    private static final int EARLY_CHECKIN_MINUTES = 30;
    private static final DateTimeFormatter DATE_VN_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter TIME_HM_FMT = DateTimeFormatter.ofPattern("HH:mm");

    @Override
    public CheckInWindowIssue validateCheckInWindow(Appointment appointment) {
        return validateCheckInWindow(appointment, LocalDate.now(), LocalTime.now());
    }

    /**
     * Kiểm tra lịch hẹn có đúng ngày hôm nay và nằm trong khung ca cho phép
     * (từ 30 phút trước giờ bắt đầu ca cho đến hết giờ kết thúc ca) hay không.
     */
    CheckInWindowIssue validateCheckInWindow(Appointment appointment, LocalDate today, LocalTime now) {
        if (appointment == null) {
            return null;
        }

        DoctorSchedule schedule = !isBlank(appointment.getScheduleId())
                ? scheduleRepository.findById(appointment.getScheduleId()).orElse(null)
                : null;

        if (schedule != null && (Boolean.TRUE.equals(schedule.getDeleted()) || "Huy".equalsIgnoreCase(schedule.getStatus()))) {
            return new CheckInWindowIssue(
                    CheckInLog.RESULT_SCHEDULE_CANCELLED,
                    "Ca trực của lịch hẹn " + appointment.getId() + " đã bị huỷ, vui lòng liên hệ quầy lễ tân để đổi lịch."
            );
        }

        LocalDate targetDate = appointment.getAppointmentDate() != null
                ? appointment.getAppointmentDate()
                : (schedule != null ? schedule.getExaminationDate() : null);

        if (targetDate != null && targetDate.isAfter(today)) {
            return new CheckInWindowIssue(
                    CheckInLog.RESULT_WRONG_DATE,
                    "Lịch hẹn " + appointment.getId() + " có ngày khám "
                            + targetDate.format(DATE_VN_FMT) + ", chưa đến ngày check-in."
            );
        }

        if (targetDate != null && targetDate.isBefore(today)) {
            return new CheckInWindowIssue(
                    CheckInLog.RESULT_EXPIRED,
                    "Lịch hẹn " + appointment.getId() + " đã quá ngày khám ("
                            + targetDate.format(DATE_VN_FMT) + "), không thể tiếp đón."
            );
        }

        LocalTime startTime = (schedule != null && schedule.getStartTime() != null)
                ? schedule.getStartTime()
                : appointment.getAppointmentTime();
        LocalTime endTime = schedule != null ? schedule.getEndTime() : null;

        if (startTime != null) {
            LocalTime earliestAllowed = startTime.isBefore(LocalTime.of(0, EARLY_CHECKIN_MINUTES))
                    ? LocalTime.MIN
                    : startTime.minusMinutes(EARLY_CHECKIN_MINUTES);
            if (now.isBefore(earliestAllowed)) {
                String shiftWindow = endTime != null
                        ? startTime.format(TIME_HM_FMT) + " - " + endTime.format(TIME_HM_FMT)
                        : startTime.format(TIME_HM_FMT);
                return new CheckInWindowIssue(
                        CheckInLog.RESULT_WRONG_SHIFT,
                        "Lịch hẹn " + appointment.getId() + " thuộc ca " + shiftWindow
                                + " hôm nay. Chỉ được check-in từ " + earliestAllowed.format(TIME_HM_FMT)
                                + " (trước giờ khám " + EARLY_CHECKIN_MINUTES + " phút)."
                );
            }
        }

        if (endTime != null && now.isAfter(endTime)) {
            return new CheckInWindowIssue(
                    CheckInLog.RESULT_EXPIRED,
                    "Lịch hẹn " + appointment.getId() + " đã quá giờ kết thúc ca ("
                            + endTime.format(TIME_HM_FMT) + "), không thể tiếp đón."
            );
        }

        return null;
    }

    private void validateNoSameDayTimeConflict(Appointment newAppt, DoctorSchedule newSchedule) {
        List<Appointment> sameDay = appointmentRepository.findByPatientIdAndAppointmentDateAndDeletedFalse(
                newAppt.getPatientId(), newAppt.getAppointmentDate()
        );
        if (sameDay == null || sameDay.isEmpty()) {
            return;
        }
        LocalTime newStart = newSchedule.getStartTime();
        LocalTime newEnd = newSchedule.getEndTime();
        for (Appointment other : sameDay) {
            if (other.getStatus() == AppointmentStatus.CANCELLED || other.getStatus() == AppointmentStatus.NO_SHOW) {
                continue;
            }
            if (newSchedule.getId() != null && newSchedule.getId().equals(other.getScheduleId())) {
                continue;
            }
            DoctorSchedule otherSchedule = !isBlank(other.getScheduleId())
                    ? scheduleRepository.findById(other.getScheduleId()).orElse(null)
                    : null;
            LocalTime otherStart = (otherSchedule != null && otherSchedule.getStartTime() != null)
                    ? otherSchedule.getStartTime()
                    : other.getAppointmentTime();
            LocalTime otherEnd = (otherSchedule != null && otherSchedule.getEndTime() != null)
                    ? otherSchedule.getEndTime()
                    : null;

            boolean overlaps = (otherStart != null && otherEnd != null)
                    ? otherStart.isBefore(newEnd) && newStart.isBefore(otherEnd)
                    : (otherStart != null && !otherStart.isBefore(newStart) && otherStart.isBefore(newEnd));
            if (overlaps) {
                throw new IllegalStateException(
                        "Bệnh nhân đã có lịch hẹn (" + other.getId() + ") trùng khung giờ trong ngày "
                                + newAppt.getAppointmentDate() + "!");
            }
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
