package com.clinic.management._reception;

import com.clinic.management._appointment.AppointmentRepository;
import com.clinic.management._appointment.AppointmentService;
import com.clinic.management._checkin.CheckInService;
import com.clinic.management._patient.Patient;
import com.clinic.management._patient.PatientRepository;
import com.clinic.management._room.entities.Room;
import com.clinic.management._room.repositories.RoomRepository;
import com.clinic.management._schedule.DoctorSchedule;
import com.clinic.management._schedule.DoctorScheduleRepository;
import com.clinic.management._schedule.DoctorScheduleService;
import com.clinic.management._staff.repositories.StaffRepository;
import com.clinic.management.common.enums.AppointmentStatus;
import com.clinic.management.common.enums.RoomStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;

@Service
public class ReceptionServiceImpl implements ReceptionService {

    private static final String STATUS_CANCELLED = "DaHuy";
    private static final String STATUS_ARRIVED = "DaDen";
    private static final String STATUS_QUEUE_DONE = "DaKham";
    private static final String STATUS_APPOINTMENT_COMPLETED = "HoanTat";
    private static final String STATUS_EXPIRED = "QuaHan";
    private static final Set<String> VALID_QUEUE_STATUSES = Set.of("ChoKham", "DangKham", "BoQua", "DaKham", "QuaHan");

    private final ReceptionRepository receptionRepository;
    private final PatientRepository patientRepository;
    private final AppointmentRepository appointmentRepository;
    private final AppointmentService appointmentService;
    private final CheckInService checkInService;
    private final StaffRepository staffRepository;
    private final DoctorScheduleRepository doctorScheduleRepository;
    private final RoomRepository roomRepository;

    public ReceptionServiceImpl(ReceptionRepository receptionRepository,
                                PatientRepository patientRepository,
                                AppointmentRepository appointmentRepository,
                                AppointmentService appointmentService,
                                CheckInService checkInService,
                                StaffRepository staffRepository,
                                DoctorScheduleRepository doctorScheduleRepository,
                                RoomRepository roomRepository) {
        this.receptionRepository = receptionRepository;
        this.patientRepository = patientRepository;
        this.appointmentRepository = appointmentRepository;
        this.appointmentService = appointmentService;
        this.checkInService = checkInService;
        this.staffRepository = staffRepository;
        this.doctorScheduleRepository = doctorScheduleRepository;
        this.roomRepository = roomRepository;
    }

    @Override
    public List<Reception> getAllReceptions() {
        expirePastReceptions();
        return receptionRepository.findByDeletedFalse();
    }

    @Override
    public Reception getReceptionById(String id) {
        return receptionRepository.findById(id)
                .filter(r -> !Boolean.TRUE.equals(r.getDeleted()))
                .orElse(null);
    }

    @Override
    public List<Reception> getReceptionsByDate(LocalDate date) {
        expirePastReceptions();
        return receptionRepository.findByDate(date);
    }

    @Override
    public List<Reception> getQueueByRoomAndDate(String roomId, LocalDate date) {
        expirePastReceptions();
        return receptionRepository.findByRoomAndDate(roomId, date);
    }

    @Override
    public List<Reception> getQueueByDoctorAndDate(String doctorId, LocalDate date) {
        expirePastReceptions();
        return receptionRepository.findByDoctorAndDate(doctorId, date);
    }

    @Override
    @Transactional
    public Reception createReception(Reception reception) {
        if (reception == null) {
            throw new IllegalArgumentException("Thông tin tiếp đón không được để trống");
        }
        if (reception.getPatientId() == null || reception.getPatientId().isBlank()) {
            reception.setPatientId(generateNextPatientId());
        }
        requireValue(reception.getEmployeeId(), "Mã nhân viên không được để trống");
        if (staffRepository.findById(reception.getEmployeeId()).isEmpty()) {
            staffRepository.findByUserIdAndDeletedFalse(reception.getEmployeeId())
                    .or(() -> staffRepository.findByUserId(reception.getEmployeeId()))
                    .ifPresent(s -> reception.setEmployeeId(s.getId()));
        }
        requireValue(reception.getRoomId(), "Mã phòng không được để trống");
        requireValue(reception.getDoctorId(), "Mã bác sĩ không được để trống");

        LocalDate today = LocalDate.now();
        LocalDate targetDate = (reception.getReceptionDate() != null) ? reception.getReceptionDate() : today;
        if (!targetDate.equals(today)) {
            throw new IllegalStateException("Chỉ được tiếp nhận khám trong ngày hôm nay (" + today + "), không thể tiếp nhận cho ngày " + targetDate + ".");
        }

        Room room = roomRepository.findById(reception.getRoomId())
                .filter(r -> !r.isDeleted())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy phòng khám: " + reception.getRoomId()));
        if (room.getStatus() == RoomStatus.INACTIVE) {
            throw new IllegalStateException("Phòng khám " + room.getId() + " hiện đang ngừng hoạt động.");
        }

        LocalTime now = LocalTime.now();
        List<DoctorSchedule> schedules = doctorScheduleRepository.findByDoctorIdAndExaminationDate(reception.getDoctorId(), targetDate);
        boolean hasDuty = schedules != null && schedules.stream().anyMatch(s ->
                !Boolean.TRUE.equals(s.getDeleted())
                && !"Huy".equalsIgnoreCase(s.getStatus())
                && !"DaHuy".equalsIgnoreCase(s.getStatus())
                && !"CANCELLED".equalsIgnoreCase(s.getStatus())
                && !"DaKetThuc".equalsIgnoreCase(s.getStatus())
                && !DoctorScheduleService.isScheduleEnded(s, targetDate, now)
        );
        if (!hasDuty) {
            throw new IllegalStateException("Bác sĩ " + reception.getDoctorId() + " hiện không còn ca trực khả dụng trong ngày " + targetDate + ". Vui lòng chọn bác sĩ đang có lịch trực!");
        }

        if (reception.getAppointmentId() == null
                || reception.getAppointmentId().trim().isEmpty()
                || "null".equalsIgnoreCase(reception.getAppointmentId().trim())) {
            reception.setAppointmentId(null);
        }

        if (patientRepository.findByIdAndDeletedFalse(reception.getPatientId()).isEmpty()) {
            if (patientRepository.existsById(reception.getPatientId())) {
                throw new IllegalArgumentException("Bệnh nhân đã bị xóa: " + reception.getPatientId());
            }
            Patient newPatient = new Patient();
            newPatient.setId(reception.getPatientId());
            newPatient.setFullName(
                    (reception.getPatientName() != null && !reception.getPatientName().isBlank())
                            ? reception.getPatientName()
                            : "Bệnh nhân " + reception.getPatientId()
            );
            newPatient.setPhoneNumber(reception.getPatientPhone());
            newPatient.setGender(reception.getPatientGender());
            newPatient.setDateOfBirth(reception.getPatientDob());
            newPatient.setAddress(reception.getPatientAddress());
            newPatient.setUser(null);
            newPatient.setDeleted(false);
            patientRepository.save(newPatient);
        }

        if (reception.getId() == null || reception.getId().isBlank()) {
            reception.setId(generateNextReceptionId());
        }

        if (reception.getReceptionDate() == null) {
            reception.setReceptionDate(LocalDate.now());
        }

        if (reception.getQueueNumber() == null || reception.getQueueNumber() <= 0) {
            Integer maxQueue = receptionRepository.findMaxQueue(
                    reception.getRoomId(), reception.getReceptionDate()
            );
            int currentMax = (maxQueue != null) ? maxQueue : 0;
            reception.setQueueNumber(currentMax + 1);
        }

        if (reception.getQueueStatus() == null || reception.getQueueStatus().isBlank()) {
            reception.setQueueStatus("ChoKham");
        }

        reception.setDeleted(false);
        if (reception.getAppointmentId() != null) {
            var appointment = appointmentRepository.findById(reception.getAppointmentId())
                    .filter(a -> !Boolean.TRUE.equals(a.getDeleted()))
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Không tìm thấy lịch hẹn: " + reception.getAppointmentId()));

            if (appointmentService.expireIfOverdue(appointment)
                    || appointment.getStatus() == AppointmentStatus.NO_SHOW) {
                throw new IllegalStateException(
                        "Lịch hẹn " + appointment.getId() + " đã quá khung giờ khám (Không đến), không thể tiếp đón.");
            }
            if (appointment.getStatus() == AppointmentStatus.CANCELLED) {
                throw new IllegalStateException(
                        "Lịch hẹn " + appointment.getId() + " đã bị huỷ, không thể tiếp đón.");
            }
            if (appointment.getStatus() == AppointmentStatus.COMPLETED
                    || appointment.getStatus() == AppointmentStatus.EXAMINED) {
                throw new IllegalStateException(
                        "Lịch hẹn " + appointment.getId() + " đã hoàn tất khám bệnh, không thể tiếp đón lại.");
            }

            List<Reception> existing = receptionRepository.findByAppointmentIdAndDeletedFalse(appointment.getId());
            boolean inQueue = existing.stream()
                    .anyMatch(r -> "ChoKham".equalsIgnoreCase(r.getQueueStatus()) || "DangKham".equalsIgnoreCase(r.getQueueStatus()));
            if (inQueue) {
                throw new IllegalStateException(
                        "Lịch hẹn " + appointment.getId() + " đã được tiếp đón và đang trong hàng đợi.");
            }
            boolean examined = existing.stream()
                    .anyMatch(r -> STATUS_QUEUE_DONE.equalsIgnoreCase(r.getQueueStatus()));
            if (examined) {
                throw new IllegalStateException(
                        "Lịch hẹn " + appointment.getId() + " đã hoàn tất khám bệnh, không thể tiếp đón lại.");
            }

            AppointmentService.CheckInWindowIssue windowIssue = appointmentService.validateCheckInWindow(appointment);
            if (windowIssue != null) {
                throw new IllegalStateException(windowIssue.message());
            }

            appointment.setStatus(AppointmentStatus.ARRIVED);
            appointmentRepository.save(appointment);
        }

        Reception saved = receptionRepository.save(reception);
        if (saved.getAppointmentId() != null) {
            checkInService.linkReception(saved.getAppointmentId(), saved.getId());
        }
        return saved;
    }

    @Override
    @Transactional
    public Reception updateReception(String id, Reception reception) {
        Reception existing = receptionRepository.findById(id)
                .filter(r -> !Boolean.TRUE.equals(r.getDeleted()))
                .orElse(null);
        if (existing == null) {
            return null;
        }

        existing.setRoomId(reception.getRoomId());
        existing.setDoctorId(reception.getDoctorId());
        existing.setInitialSymptoms(reception.getInitialSymptoms());
        existing.setPulse(reception.getPulse());
        existing.setTemperature(reception.getTemperature());
        existing.setBloodPressure(reception.getBloodPressure());
        existing.setWeight(reception.getWeight());
        existing.setHeight(reception.getHeight());
        existing.setQueueStatus(reception.getQueueStatus());
        if (reception.getDeferredAt() != null) {
            existing.setDeferredAt(reception.getDeferredAt());
        }
        if (reception.getDeferCount() != null) {
            existing.setDeferCount(reception.getDeferCount());
        }

        return receptionRepository.save(existing);
    }
    @Override
    @Transactional
    public void expirePastReceptions() {
        LocalDate today = LocalDate.now();
        List<Reception> pastUnfinished = receptionRepository.findPastUnfinished(today);
        if (pastUnfinished != null && !pastUnfinished.isEmpty()) {
            for (Reception r : pastUnfinished) {
                r.setQueueStatus(STATUS_EXPIRED);
                receptionRepository.save(r);
                if (r.getAppointmentId() != null) {
                    appointmentRepository.findById(r.getAppointmentId())
                            .filter(a -> !Boolean.TRUE.equals(a.getDeleted()))
                            .ifPresent(appointment -> {
                                if (appointment.getStatus() != AppointmentStatus.CANCELLED
                                        && appointment.getStatus() != AppointmentStatus.COMPLETED
                                        && appointment.getStatus() != AppointmentStatus.EXAMINED) {
                                    appointment.setStatus(AppointmentStatus.NO_SHOW);
                                    appointmentRepository.save(appointment);
                                }
                            });
                }
            }
        }
        appointmentService.expireOverdueAppointments();
    }

    @Override
    @Transactional
    public Reception updateQueueStatus(String id, String status) {
        Reception reception = receptionRepository.findById(id)
                .filter(r -> !Boolean.TRUE.equals(r.getDeleted()))
                .orElse(null);
        if (reception == null) {
            return null;
        }

        if (reception.getReceptionDate() != null && reception.getReceptionDate().isBefore(LocalDate.now())) {
            reception.setQueueStatus(STATUS_EXPIRED);
            receptionRepository.save(reception);
            throw new IllegalStateException("Lượt tiếp đón ngày " + reception.getReceptionDate() + " đã quá hạn do ca khám đã kết thúc. Không thể thực hiện khám lại!");
        }
        if (STATUS_EXPIRED.equalsIgnoreCase(reception.getQueueStatus())) {
            throw new IllegalStateException("Lượt tiếp đón đã quá hạn, không thể thay đổi trạng thái!");
        }
        if (status == null || VALID_QUEUE_STATUSES.stream().noneMatch(v -> v.equalsIgnoreCase(status.trim()))) {
            throw new IllegalArgumentException("Trạng thái hàng đợi không hợp lệ: " + status);
        }

        String oldStatus = reception.getQueueStatus();
        if (STATUS_QUEUE_DONE.equalsIgnoreCase(oldStatus) && !STATUS_QUEUE_DONE.equalsIgnoreCase(status)) {
            throw new IllegalStateException("Lượt tiếp đón đã hoàn tất khám (DaKham), không thể chuyển ngược trạng thái!");
        }
        reception.setQueueStatus(status);

        // BR: Nếu trả về ChoKham từ DangKham hoặc BoQua (bệnh nhân vắng mặt / trả về chờ)
        // -> Đưa bệnh nhân xuống cuối hàng chờ mà vẫn giữ nguyên số thứ tự SOTHUTU
        if ("ChoKham".equalsIgnoreCase(status) && ("DangKham".equalsIgnoreCase(oldStatus) || "BoQua".equalsIgnoreCase(oldStatus))) {
            reception.setDeferredAt(LocalDateTime.now());
            reception.setDeferCount((reception.getDeferCount() == null ? 0 : reception.getDeferCount()) + 1);
        }

        Reception saved = receptionRepository.save(reception);

        // BR: bác sĩ hoàn tất khám (DaKham) → đánh dấu lịch hẹn liên quan là hoàn tất
        // để ứng dụng bệnh nhân thấy trạng thái mới (cùng transaction).
        if (STATUS_QUEUE_DONE.equalsIgnoreCase(status) && saved.getAppointmentId() != null) {
            appointmentRepository.findById(saved.getAppointmentId())
                    .filter(a -> !Boolean.TRUE.equals(a.getDeleted()))
                    .ifPresent(appointment -> {
                        if (appointment.getStatus() != AppointmentStatus.CANCELLED) {
                            appointment.setStatus(AppointmentStatus.COMPLETED);
                            appointmentRepository.save(appointment);
                        }
                    });
        }
        return saved;
    }

    @Override
    @Transactional
    public Reception deferReception(String id) {
        Reception reception = receptionRepository.findById(id)
                .filter(r -> !Boolean.TRUE.equals(r.getDeleted()))
                .orElse(null);
        if (reception == null) {
            return null;
        }
        if (reception.getReceptionDate() != null && reception.getReceptionDate().isBefore(LocalDate.now())) {
            reception.setQueueStatus(STATUS_EXPIRED);
            receptionRepository.save(reception);
            throw new IllegalStateException("Lượt tiếp đón ngày " + reception.getReceptionDate() + " đã quá hạn do ca khám đã kết thúc. Không thể thao tác!");
        }
        reception.setQueueStatus("ChoKham");
        reception.setDeferredAt(LocalDateTime.now());
        reception.setDeferCount((reception.getDeferCount() == null ? 0 : reception.getDeferCount()) + 1);
        return receptionRepository.save(reception);
    }

    @Override
    @Transactional
    public void deleteReception(String id) {
        receptionRepository.findById(id).ifPresent(r -> {
            r.setDeleted(true);
            receptionRepository.save(r);
        });
    }

    private String generateNextReceptionId() {
        String maxId = receptionRepository.findMaxId();
        int nextNum = maxId == null ? 1 : Integer.parseInt(maxId.substring(2)) + 1;
        return String.format("TD%03d", nextNum);
    }

    private String generateNextPatientId() {
        String maxId = patientRepository.findMaxPatientId();
        int nextNum = maxId == null ? 1 : Integer.parseInt(maxId.substring(2)) + 1;
        return String.format("BN%03d", nextNum);
    }

    private void requireValue(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(message);
        }
    }
}
