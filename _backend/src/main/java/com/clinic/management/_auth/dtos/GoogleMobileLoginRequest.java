package com.clinic.management._auth.dtos;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * Yêu cầu đăng nhập Google từ app Android (MediGo).
 * App dùng Google Sign-In native để lấy ID Token rồi gửi lên đây.
 */
@Data
public class GoogleMobileLoginRequest {

    @NotBlank(message = "Thiếu Google ID Token")
    private String idToken;
}
