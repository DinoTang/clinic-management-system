package com.clinic.management._assistant.interfaces;

import com.clinic.management._assistant.dtos.ChatReply;
import com.clinic.management._assistant.dtos.ChatRequest;

public interface IAssistantChat {

    /** Trợ lý đã được cấu hình (có API key và đã bật) hay chưa. */
    boolean isAvailable();

    ChatReply chat(String username, ChatRequest request);
}
