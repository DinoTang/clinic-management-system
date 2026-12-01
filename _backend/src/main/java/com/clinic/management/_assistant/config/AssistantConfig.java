package com.clinic.management._assistant.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.PropertySource;

/**
 * Nạp cấu hình mặc định của trợ lý AI (ai-assistant.properties).
 * {@code @PropertySource} có độ ưu tiên thấp nhất nên application.properties luôn ghi đè được.
 */
@Configuration
@PropertySource(value = "classpath:ai-assistant.properties", encoding = "UTF-8")
public class AssistantConfig {
}
