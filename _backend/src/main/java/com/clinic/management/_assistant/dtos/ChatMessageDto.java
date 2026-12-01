package com.clinic.management._assistant.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Một tin nhắn trước đó trong cuộc trò chuyện. role = "user" hoặc "assistant". */
public record ChatMessageDto(
    @NotBlank @Pattern(regexp = "user|assistant") String role,
    @NotBlank @Size(max = 2000) String content
) {
}
