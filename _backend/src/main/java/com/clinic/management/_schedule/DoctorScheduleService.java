package com.clinic.management._schedule;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public interface DoctorScheduleService {
    List<DoctorSchedule> getAllSchedules();
    DoctorSchedule getScheduleById(String id);
    List<DoctorSchedule> getSchedulesByDoctor(String doctorId);
    List<DoctorSchedule> getSchedulesByDate(LocalDate date);
    List<DoctorSchedule> getSchedulesByDoctorAndDate(String doctorId, LocalDate date);
    DoctorSchedule createSchedule(DoctorSchedule schedule);
    DoctorSchedule updateSchedule(String id, DoctorSchedule schedule);
    void deleteSchedule(String id);
    int expireEndedSchedules();

    static boolean isScheduleEnded(DoctorSchedule schedule, LocalDate today, LocalTime now) {
        if (schedule == null || schedule.getExaminationDate() == null) {
            return false;
        }
        LocalDate examDate = schedule.getExaminationDate();
        if (examDate.isBefore(today)) {
            return true;
        }
        return examDate.isEqual(today)
                && schedule.getEndTime() != null
                && !now.isBefore(schedule.getEndTime());
    }
}