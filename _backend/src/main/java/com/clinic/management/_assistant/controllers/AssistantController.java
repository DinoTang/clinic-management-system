package com.clinic.management._assistant.controllers;

import com.clinic.management._assistant.dtos.ChatReply;
import com.clinic.management._assistant.dtos.ChatRequest;
import com.clinic.management._assistant.interfaces.IAssistantChat;
import com.clinic.management._assistant.services.AssistantChatService.AssistantRateLimitException;
import com.clinic.management._assistant.services.AssistantChatService.AssistantUnavailableException;
import com.clinic.management.common.response.ApiResponse;
import jakarta.validation.Valid;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Trợ lý AI cho app bệnh nhân. Gọi Gemini qua Spring AI; API key chỉ nằm ở backend. */
@RestController
@RequestMapping("/api/assistant")
public class AssistantController {

    private static final Logger log = LoggerFactory.getLogger(AssistantController.class);

    private final IAssistantChat assistantChat;

    public AssistantController(IAssistantChat assistantChat) {
        this.assistantChat = assistantChat;
    }

    /** App dùng để biết nên gọi AI hay dùng câu trả lời mẫu. */
    @GetMapping("/status")
    public ApiResponse<Map<String, Boolean>> status() {
        return new ApiResponse<>(true, "OK", Map.of("available", assistantChat.isAvailable()));
    }

    @PostMapping("/chat")
    public ResponseEntity<ApiResponse<ChatReply>> chat(@Valid @RequestBody ChatRequest request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(new ApiResponse<>(false, "Vui lòng đăng nhập để dùng trợ lý.", null));
        }
        ChatReply reply = assistantChat.chat(auth.getName(), request);
        return ResponseEntity.ok(new ApiResponse<>(true, "OK", reply));
    }

    @ExceptionHandler(AssistantRateLimitException.class)
    public ResponseEntity<ApiResponse<Void>> handleRateLimit(AssistantRateLimitException ex) {
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
            .body(new ApiResponse<>(false, ex.getMessage(), null));
    }

    @ExceptionHandler(AssistantUnavailableException.class)
    public ResponseEntity<ApiResponse<Void>> handleUnavailable(AssistantUnavailableException ex) {
        if (ex.getCause() != null) {
            log.warn("Gọi Gemini thất bại: {}", ex.getCause().toString());
        }
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
            .body(new ApiResponse<>(false, ex.getMessage(), null));
    }
}
