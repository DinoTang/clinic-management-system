package com.clinic.management._appointment;

import com.clinic.management.common.enums.AppointmentStatus;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;

import java.util.Map;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/appointments")
@CrossOrigin(origins = "http://localhost:5173")
public class AppointmentController {

    private final AppointmentService appointmentService;

    public AppointmentController(AppointmentService appointmentService) {
        this.appointmentService = appointmentService;
    }

    @GetMapping
    public List<Appointment> getAllAppointments() {
        return appointmentService.getAllAppointments();
    }

    @GetMapping("/v2")
    public ResponseEntity<Page<Appointment>> findAll(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        @RequestParam(required = false) String status,
        @RequestParam(required = false) String search
    ) {
        AppointmentStatus statusEnum = (status == null || status.isBlank() || status.equalsIgnoreCase("all"))
            ? null : parseAppointmentStatus(status);

        Page<Appointment> appointments = appointmentService.findAll(
            page, size, statusEnum, search
        );

        return ResponseEntity.ok(appointments);
    }

    private AppointmentStatus parseAppointmentStatus(String raw) {
        String normalized = raw.trim().toUpperCase();
        return switch (normalized) {
            case "DADAT" -> AppointmentStatus.BOOKED;
            case "DADEN" -> AppointmentStatus.ARRIVED;
            case "DAKHAM" -> AppointmentStatus.EXAMINED;
            case "HOANTAT" -> AppointmentStatus.COMPLETED;
            case "DAHUY" -> AppointmentStatus.CANCELLED;
            default -> AppointmentStatus.valueOf(normalized);
        };
    }

    @GetMapping("/{id}")
    public ResponseEntity<Appointment> getAppointmentById(@PathVariable String id) {
        Appointment appointment = appointmentService.getAppointmentById(id);
        if (appointment == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(appointment);
    }

    @GetMapping("/by-doctor/{doctorId}")
    public List<Appointment> getAppointmentsByDoctor(@PathVariable String doctorId) {
        return appointmentService.getAppointmentsByDoctor(doctorId);
    }

    @GetMapping("/by-patient/{patientId}")
    public List<Appointment> getAppointmentsByPatient(@PathVariable String patientId) {
        return appointmentService.getAppointmentsByPatient(patientId);
    }

    @GetMapping("/by-schedule/{scheduleId}")
    public List<Appointment> getAppointmentsBySchedule(@PathVariable String scheduleId) {
        return appointmentService.getAppointmentsBySchedule(scheduleId);
    }

    @GetMapping("/by-date")
    public List<Appointment> getAppointmentsByDate(
            @RequestParam("date") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return appointmentService.getAppointmentsByDate(date);
    }


    @PutMapping("/{id}")
    public ResponseEntity<Appointment> updateAppointment(@PathVariable String id, @RequestBody Appointment appointment) {
        Appointment updated = appointmentService.updateAppointment(id, appointment);
        if (updated == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAppointment(@PathVariable String id) {
        appointmentService.deleteAppointment(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping
    public ResponseEntity<?> createAppointment(@RequestBody Appointment appointment) {
        try {
            Appointment created = appointmentService.createAppointment(appointment);
            return ResponseEntity.ok(created);
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
}