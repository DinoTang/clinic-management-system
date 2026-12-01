package com.clinic.management.config;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Endpoint nhẹ để app Android kiểm tra kết nối tới máy chủ
 * (nút "Kiểm tra kết nối" trong ô Địa chỉ máy chủ).
 */
@RestController
public class HealthController {

    @GetMapping("/api/health")
    public Map<String, String> health() {
        return Map.of("status", "UP", "app", "clinic-management-system");
    }
}
