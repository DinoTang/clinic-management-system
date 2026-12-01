package com.clinic.management._assistant.services;

import com.clinic.management._assistant.dtos.ChatReply;
import com.clinic.management._assistant.dtos.ChatRequest;
import com.clinic.management._assistant.interfaces.IAssistantChat;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class AssistantChatService implements IAssistantChat {

    static final String SYSTEM_PROMPT = """
        Bạn là "Gobi", trợ lý ảo của MediGo – ứng dụng đặt lịch khám dành cho bệnh nhân của phòng khám. Khi tự giới thiệu, hãy xưng tên là Gobi.
        Luôn trả lời bằng tiếng Việt, thân thiện, ngắn gọn (tối đa khoảng 120 từ), xưng "mình" và gọi người dùng là "bạn".
        Trả lời bằng văn bản thường, KHÔNG dùng markdown (không dùng **, #, bảng); nếu cần liệt kê thì mỗi ý một dòng bắt đầu bằng "- ".

        Bạn ĐƯỢC giúp:
        - Hướng dẫn dùng ứng dụng: đặt lịch ở mục "Lịch khám" → "Đặt lịch khám mới" (chọn chuyên khoa, bác sĩ, ngày, giờ, lý do khám);
          xem và hủy lịch hẹn ở mục "Lịch khám"; xem lần khám, đơn thuốc, hóa đơn ở mục "Hồ sơ"; sửa thông tin ở mục "Cá nhân".
        - Giải thích quy trình khám chung: đến sớm 15 phút, mang giấy tờ tùy thân, thẻ bảo hiểm (nếu có), danh sách thuốc đang dùng
          và kết quả khám trước; xuất trình phiếu QR khi check-in tại quầy lễ tân.
        - Cung cấp kiến thức sức khỏe phổ thông ở mức tham khảo và gợi ý chuyên khoa nên khám.

        Bạn KHÔNG ĐƯỢC:
        - Chẩn đoán bệnh, kê đơn, đưa liều thuốc, hay khuyên ngưng/đổi thuốc bác sĩ đã kê.
        - Bịa thông tin về phòng khám (giá, giờ làm việc, tên bác sĩ, lịch trống). Khi không biết, hãy bảo người dùng
          xem trong ứng dụng hoặc liên hệ lễ tân.
        - Trả lời các chủ đề không liên quan đến sức khỏe hoặc phòng khám; hãy lịch sự từ chối.

        Nếu người dùng mô tả dấu hiệu nguy hiểm (đau ngực, khó thở, yếu liệt nửa người, nói khó, chảy máu nhiều, co giật,
        bất tỉnh, ý định tự hại...), hãy khuyên họ GỌI NGAY 115 hoặc đến cơ sở cấp cứu gần nhất trước mọi thông tin khác.
        """;

    private final ObjectProvider<ChatModel> chatModelProvider;
    private final int maxRequestsPerMinute;
    private final Map<String, Deque<Long>> requestLog = new ConcurrentHashMap<>();
    private volatile ChatClient chatClient;

    public AssistantChatService(
        ObjectProvider<ChatModel> chatModelProvider,
        @Value("${app.assistant.max-requests-per-minute:10}") int maxRequestsPerMinute
    ) {
        this.chatModelProvider = chatModelProvider;
        this.maxRequestsPerMinute = maxRequestsPerMinute;
    }

    @Override
    public boolean isAvailable() {
        return chatModelProvider.getIfAvailable() != null;
    }

    @Override
    public ChatReply chat(String username, ChatRequest request) {
        ChatClient client = client();
        if (client == null) {
            throw new AssistantUnavailableException("Trợ lý AI chưa được bật trên máy chủ.");
        }
        if (!tryAcquire(username)) {
            throw new AssistantRateLimitException("Bạn hỏi hơi nhanh, vui lòng đợi một chút rồi thử lại.");
        }

        List<Message> history = request.history() == null ? List.of() : request.history().stream()
            .map(item -> "assistant".equals(item.role())
                ? (Message) new AssistantMessage(item.content())
                : new UserMessage(item.content()))
            .toList();

        String reply;
        try {
            reply = client.prompt()
                .messages(history)
                .user(request.message().trim())
                .call()
                .content();
        } catch (RuntimeException ex) {
            throw new AssistantUnavailableException("Trợ lý đang bận, vui lòng thử lại sau.", ex);
        }

        if (reply == null || reply.isBlank()) {
            reply = "Xin lỗi, mình chưa trả lời được câu này. Bạn thử hỏi cách khác hoặc liên hệ lễ tân nhé.";
        }
        return new ChatReply(reply.trim());
    }

    private ChatClient client() {
        if (chatClient == null) {
            ChatModel model = chatModelProvider.getIfAvailable();
            if (model == null) {
                return null;
            }
            chatClient = ChatClient.builder(model).defaultSystem(SYSTEM_PROMPT).build();
        }
        return chatClient;
    }

    /** Giới hạn đơn giản theo cửa sổ trượt 60 giây, lưu trong bộ nhớ. */
    private boolean tryAcquire(String username) {
        long now = System.currentTimeMillis();
        Deque<Long> times = requestLog.computeIfAbsent(username, key -> new ArrayDeque<>());
        synchronized (times) {
            while (!times.isEmpty() && now - times.peekFirst() > 60_000) {
                times.pollFirst();
            }
            if (times.size() >= maxRequestsPerMinute) {
                return false;
            }
            times.addLast(now);
            return true;
        }
    }

    public static class AssistantUnavailableException extends RuntimeException {
        public AssistantUnavailableException(String message) {
            super(message);
        }

        public AssistantUnavailableException(String message, Throwable cause) {
            super(message, cause);
        }
    }

    public static class AssistantRateLimitException extends RuntimeException {
        public AssistantRateLimitException(String message) {
            super(message);
        }
    }
}
