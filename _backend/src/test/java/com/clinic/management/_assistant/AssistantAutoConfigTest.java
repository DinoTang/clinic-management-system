package com.clinic.management._assistant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.clinic.management._assistant.config.AssistantConfig;
import com.clinic.management._assistant.dtos.ChatRequest;
import com.clinic.management._assistant.services.AssistantChatService;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.model.google.genai.autoconfigure.chat.GoogleGenAiChatAutoConfiguration;
import org.springframework.ai.model.tool.autoconfigure.ToolCallingAutoConfiguration;
import org.springframework.ai.retry.autoconfigure.SpringAiRetryAutoConfiguration;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

/**
 * Kiểm tra backend vẫn khởi động khi chưa có Gemini API key (trợ lý tắt),
 * và tạo được ChatModel Gemini khi đã bật + có key. Không gọi mạng.
 */
class AssistantAutoConfigTest {

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
        .withUserConfiguration(AssistantConfig.class, AssistantChatService.class)
        .withConfiguration(AutoConfigurations.of(
            SpringAiRetryAutoConfiguration.class,
            ToolCallingAutoConfiguration.class,
            GoogleGenAiChatAutoConfiguration.class));

    @Test
    void startsWithoutApiKeyAndAssistantIsOff() {
        runner.run(context -> {
            assertThat(context).hasNotFailed();
            assertThat(context).doesNotHaveBean(ChatModel.class);
            AssistantChatService service = context.getBean(AssistantChatService.class);
            assertThat(service.isAvailable()).isFalse();
            assertThatThrownBy(() -> service.chat("u", new ChatRequest("xin chào", List.of())))
                .isInstanceOf(AssistantChatService.AssistantUnavailableException.class);
        });
    }

    @Test
    void createsGeminiChatModelWhenEnabled() {
        runner.withPropertyValues(
                "spring.ai.model.chat=google-genai",
                "spring.ai.google.genai.api-key=test-key")
            .run(context -> {
                assertThat(context).hasNotFailed();
                assertThat(context).hasSingleBean(ChatModel.class);
                assertThat(context.getBean(AssistantChatService.class).isAvailable()).isTrue();
                assertThat(context.getEnvironment().getProperty("spring.ai.google.genai.chat.options.model"))
                    .isEqualTo("gemini-3.5-flash-lite");
            });
    }
}
