package com.clinic.management._schedule;

import com.clinic.management._appointment.AppointmentRepository;
import com.clinic.management.common.enums.RoomStatus;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Objects;

@Service
public class DoctorScheduleServiceImpl implements DoctorScheduleService {

    private final DoctorScheduleRepository scheduleRepository;
    private final AppointmentRepository appointmentRepository;

    public DoctorScheduleServiceImpl(
            DoctorScheduleRepository scheduleRepository,
            AppointmentRepository appointmentRepository
    ) {
        this.scheduleRepository = scheduleRepository;
        this.appointmentRepository = appointmentRepository;
    }

    private String generateNextScheduleId() {
        String maxId = scheduleRepository.findMaxScheduleId();
        if (maxId == null || !maxId.startsWith("LT")) {
            return "LT001";
        }
        try {
            int currentNum = Integer.parseInt(maxId.substring(2));
            return String.format("LT%03d", currentNum + 1);
        } catch (NumberFormatException e) {
            return "LT001";
        }
    }

    @Override
    public List<DoctorSchedule> getAllSchedules() {
        expireEndedSchedules();
        return withSlotStats(scheduleRepository.findByDeletedFalse());
    }

    @Override
    public DoctorSchedule getScheduleById(String id) {
        expireEndedSchedules();
        return scheduleRepository.findById(id)
                .filter(s -> !Boolean.TRUE.equals(s.getDeleted()))
                .map(this::withSlotStats)
                .orElse(null);
    }

    @Override
    public List<DoctorSchedule> getSchedulesByDoctor(String doctorId) {
        expireEndedSchedules();
        return withSlotStats(scheduleRepository.findByDoctor_IdAndDeletedFalse(doctorId));
    }

    @Override
    public List<DoctorSchedule> getSchedulesByDate(LocalDate date) {
        expireEndedSchedules();
        return withSlotStats(scheduleRepository.findByExaminationDateAndDeletedFalse(date));
    }
    
    @Override
    public DoctorSchedule createSchedule(DoctorSchedule schedule) {
        validateBasicFields(schedule);
        if (schedule.getExaminationDate().isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("Không thể tạo lịch trực cho ngày trong quá khứ!");
        }
        validateNoOverlap(null, schedule);

        if (!"Huy".equalsIgnoreCase(schedule.getStatus())
                && DoctorScheduleService.isScheduleEnded(schedule, LocalDate.now(), LocalTime.now())) {
            schedule.setStatus("DaKetThuc");
        } else if (schedule.getStatus() == null || schedule.getStatus().isBlank()) {
            schedule.setStatus("MoDangKy");
        }
        schedule.setId(generateNextScheduleId());
        schedule.setDeleted(false);
        return withSlotStats(scheduleRepository.save(schedule));
    }

    @Override
    public DoctorSchedule updateSchedule(String id, DoctorSchedule schedule) {
        DoctorSchedule existing = scheduleRepository.findById(id)
                .filter(s -> !Boolean.TRUE.equals(s.getDeleted()))
                .orElse(null);
        if (existing == null) {
            return null;
        }
        validateBasicFields(schedule);
        validateNoOverlap(id, schedule);

        long booked = appointmentRepository.countActiveAppointmentsByScheduleId(id);
        if (schedule.getMaxPatients() < booked) {
            throw new IllegalArgumentException(
                    "Số slot tối đa (" + schedule.getMaxPatients()
                            + ") không thể nhỏ hơn số bệnh nhân đã đăng ký (" + booked + ")!");
        }

        existing.setDoctor(schedule.getDoctor());
        existing.setRoom(schedule.getRoom());
        existing.setExaminationDate(schedule.getExaminationDate());
        existing.setStartTime(schedule.getStartTime());
        existing.setEndTime(schedule.getEndTime());
        existing.setMaxPatients(schedule.getMaxPatients());
        if ("Huy".equalsIgnoreCase(schedule.getStatus())) {
            existing.setStatus("Huy");
        } else if (DoctorScheduleService.isScheduleEnded(schedule, LocalDate.now(), LocalTime.now())) {
            existing.setStatus("DaKetThuc");
        } else {
            existing.setStatus(booked >= schedule.getMaxPatients() ? "DaDay" : "MoDangKy");
        }
        return withSlotStats(scheduleRepository.save(existing));
    }

    @Override
    public void deleteSchedule(String id) {
        DoctorSchedule existing = scheduleRepository.findById(id).orElse(null);
        if (existing != null) {
            existing.setDeleted(true);
            scheduleRepository.save(existing);
        }
    }

    @Override
    public List<DoctorSchedule> getSchedulesByDoctorAndDate(String doctorId, LocalDate date) {
        expireEndedSchedules();
        return withSlotStats(scheduleRepository.findByDoctorIdAndExaminationDate(doctorId, date));
    }

    @Override
    @EventListener(ApplicationReadyEvent.class)
    @Scheduled(fixedDelay = 60000)
    @Transactional
    public int expireEndedSchedules() {
        List<DoctorSchedule> schedules = scheduleRepository.findByDeletedFalse();
        if (schedules == null || schedules.isEmpty()) {
            return 0;
        }
        LocalDate today = LocalDate.now();
        LocalTime now = LocalTime.now();
        int updated = 0;
        for (DoctorSchedule schedule : schedules) {
            if (Boolean.TRUE.equals(schedule.getDeleted())) {
                continue;
            }
            String status = schedule.getStatus();
            if ("Huy".equalsIgnoreCase(status) || "DaKetThuc".equalsIgnoreCase(status)) {
                continue;
            }
            if (DoctorScheduleService.isScheduleEnded(schedule, today, now)) {
                schedule.setStatus("DaKetThuc");
                scheduleRepository.save(schedule);
                updated++;
            }
        }
        return updated;
    }

    private void validateBasicFields(DoctorSchedule schedule) {
        if (schedule.getDoctor() == null || schedule.getDoctor().getId() == null || schedule.getDoctor().getId().isBlank()) {
            throw new IllegalArgumentException("Bác sĩ không được để trống!");
        }
        if (schedule.getRoom() == null || schedule.getRoom().getId() == null || schedule.getRoom().getId().isBlank()) {
            throw new IllegalArgumentException("Phòng khám không được để trống!");
        }
        if (schedule.getExaminationDate() == null) {
            throw new IllegalArgumentException("Ngày khám không được để trống!");
        }
        if (schedule.getStartTime() == null || schedule.getEndTime() == null) {
            throw new IllegalArgumentException("Vui lòng chọn ca trực (giờ bắt đầu và giờ kết thúc)!");
        }
        if (!schedule.getEndTime().isAfter(schedule.getStartTime())) {
            throw new IllegalArgumentException("Giờ kết thúc phải sau giờ bắt đầu!");
        }
        if (schedule.getMaxPatients() == null || schedule.getMaxPatients() <= 0) {
            throw new IllegalArgumentException("Số slot tối đa phải lớn hơn 0!");
        }
        if (schedule.getDoctor().isDeleted()) {
            throw new IllegalArgumentException("Bác sĩ " + schedule.getDoctor().getId() + " đã ngừng hoạt động!");
        }
        if (schedule.getRoom().isDeleted() || schedule.getRoom().getStatus() == RoomStatus.INACTIVE) {
            throw new IllegalArgumentException("Phòng khám " + schedule.getRoom().getId() + " hiện đang ngừng hoạt động!");
        }
        if (schedule.getDoctor().getSpecialty() != null
                && schedule.getRoom().getSpecialty() != null
                && !Objects.equals(schedule.getDoctor().getSpecialty().getId(), schedule.getRoom().getSpecialty().getId())) {
            throw new IllegalArgumentException("Phòng khám " + schedule.getRoom().getId()
                    + " không thuộc chuyên khoa của bác sĩ " + schedule.getDoctor().getId() + "!");
        }
    }

    private void validateNoOverlap(String excludeScheduleId, DoctorSchedule target) {
        List<DoctorSchedule> sameDay = scheduleRepository.findByExaminationDateAndDeletedFalse(target.getExaminationDate());
        LocalTime newStart = target.getStartTime();
        LocalTime newEnd = target.getEndTime();
        String doctorId = target.getDoctor().getId();
        String roomId = target.getRoom().getId();

        for (DoctorSchedule other : sameDay) {
            if (excludeScheduleId != null && Objects.equals(excludeScheduleId, other.getId())) {
                continue;
            }
            if ("Huy".equalsIgnoreCase(other.getStatus())) {
                continue;
            }
            if (other.getStartTime() == null || other.getEndTime() == null) {
                continue;
            }
            boolean overlaps = other.getStartTime().isBefore(newEnd) && newStart.isBefore(other.getEndTime());
            if (!overlaps) {
                continue;
            }
            if (other.getDoctor() != null && Objects.equals(doctorId, other.getDoctor().getId())) {
                throw new IllegalArgumentException("Bác sĩ " + doctorId + " đã có lịch trực trùng khung giờ "
                        + other.getStartTime() + " - " + other.getEndTime() + " ngày " + target.getExaminationDate() + "!");
            }
            if (other.getRoom() != null && Objects.equals(roomId, other.getRoom().getId())) {
                throw new IllegalArgumentException("Phòng " + roomId + " đã được phân lịch trùng khung giờ "
                        + other.getStartTime() + " - " + other.getEndTime() + " ngày " + target.getExaminationDate() + "!");
            }
        }
    }

    private List<DoctorSchedule> withSlotStats(List<DoctorSchedule> list) {
        list.forEach(this::withSlotStats);
        return list;
    }

    private DoctorSchedule withSlotStats(DoctorSchedule schedule) {
        long booked = appointmentRepository.countActiveAppointmentsByScheduleId(schedule.getId());
        long max = schedule.getMaxPatients() != null ? schedule.getMaxPatients() : 0L;
        schedule.setBookedCount(booked);
        schedule.setRemainingSlots(Math.max(0L, max - booked));
        return schedule;
    }
}