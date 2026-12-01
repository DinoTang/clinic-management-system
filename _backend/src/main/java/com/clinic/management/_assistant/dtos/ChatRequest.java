package com.clinic.management._assistant.dtos;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * Câu hỏi mới và lịch sử hội thoại gần nhất do app gửi lên.
 * Backend không lưu hội thoại; app giữ lịch sử và gửi kèm mỗi lần hỏi.
 */
public record ChatRequest(
    @NotBlank(message = "Vui lòng nhập câu hỏi.")
    @Size(max = 1000, message = "Câu hỏi tối đa 1000 ký tự.")
    String message,

    @Valid
    @Size(max = 20, message = "Lịch sử hội thoại tối đa 20 tin nhắn.")
    List<ChatMessageDto> history
) {
}
