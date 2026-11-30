package com.clinic.management._email;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * Service gửi email thông báo nghiệp vụ qua Spring Email (JavaMailSender).
 */
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;
    private final String fromEmail;

    public EmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${spring.mail.username:}") String fromEmail
    ) {
        this.mailSender = mailSenderProvider.getIfAvailable();
        this.fromEmail = fromEmail == null ? "" : fromEmail.trim();
    }

    public record BookingEmailPayload(
            String toEmail,
            String patientName,
            String appointmentId,
            String appointmentDate,
            String appointmentTime,
            String shiftWindow,
            String doctorName,
            String specialtyName,
            String roomDisplay,
            String reason
    ) {
    }

    /**
     * Gửi email xác nhận đặt lịch hẹn khám bất đồng bộ để không làm chậm phản hồi API
     * và không làm lỗi giao dịch đặt lịch nếu SMTP chưa cấu hình.
     */
    @Async
    public void sendBookingConfirmationEmail(BookingEmailPayload payload) {
        if (payload == null || isBlank(payload.toEmail())) {
            log.info("Bo qua gui email xac nhan lich hen: benh nhan chua co dia chi email.");
            return;
        }
        if (mailSender == null || isBlank(fromEmail)) {
            log.info("Bo qua gui email toi {} (lich hen {}): chua cau hinh spring.mail.username/password.",
                    payload.toEmail(), payload.appointmentId());
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(fromEmail, "Phòng Khám Đa Khoa MedCare");
            helper.setTo(payload.toEmail().trim());
            helper.setSubject("[MedCare Clinic] Xác nhận đặt lịch hẹn khám #" + payload.appointmentId());
            helper.setText(buildBookingHtml(payload), true);

            mailSender.send(message);
            log.info("Da gui email xac nhan lich hen {} toi {}", payload.appointmentId(), payload.toEmail());
        } catch (Exception ex) {
            log.warn("Khong the gui email xac nhan lich hen {} toi {}: {}",
                    payload.appointmentId(), payload.toEmail(), ex.getMessage());
        }
    }

    private String buildBookingHtml(BookingEmailPayload p) {
        String patientName = esc(orDash(p.patientName()));
        String apptId = esc(orDash(p.appointmentId()));
        String apptDate = esc(orDash(p.appointmentDate()));
        String apptTime = esc(orDash(p.appointmentTime()));
        String shift = esc(orDash(p.shiftWindow()));
        String doctor = esc(orDash(p.doctorName()));
        String specialty = esc(orDash(p.specialtyName()));
        String room = esc(orDash(p.roomDisplay()));
        String reason = esc(isBlank(p.reason()) ? "Khám bệnh theo yêu cầu" : p.reason());
        String qrUrl = "https://api.qrserver.com/v1/create-qr-code/?size=160x160&data="
                + URLEncoder.encode(p.appointmentId() == null ? "" : p.appointmentId(), StandardCharsets.UTF_8);

        return """
                <!DOCTYPE html>
                <html lang="vi">
                <body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">
                  <div style="max-width:600px;margin:24px auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
                    <div style="background:linear-gradient(135deg,#0f766e,#0284c7);padding:24px;color:#ffffff;">
                      <div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;opacity:0.9;">PHÒNG KHÁM ĐA KHOA MEDCARE</div>
                      <h2 style="margin:6px 0 0 0;font-size:20px;">Xác Nhận Đặt Lịch Hẹn Khám</h2>
                    </div>
                    <div style="padding:24px;">
                      <p style="margin-top:0;">Xin chào <strong>%s</strong>,</p>
                      <p>Lịch hẹn khám bệnh của bạn tại <strong>Phòng khám Đa khoa MedCare</strong> đã được ghi nhận thành công với thông tin chi tiết dưới đây:</p>
                      <table style="width:100%%;border-collapse:collapse;margin:16px 0;font-size:14px;">
                        <tr>
                          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;width:40%%;">Mã lịch hẹn</td>
                          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-weight:bold;color:#0f766e;">#%s</td>
                        </tr>
                        <tr>
                          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Ngày khám</td>
                          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-weight:bold;">%s</td>
                        </tr>
                        <tr>
                          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Giờ hẹn / Ca trực</td>
                          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;"><strong>%s</strong> (%s)</td>
                        </tr>
                        <tr>
                          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Bác sĩ phụ trách</td>
                          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-weight:bold;">%s</td>
                        </tr>
                        <tr>
                          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Chuyên khoa</td>
                          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;">%s</td>
                        </tr>
                        <tr>
                          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Phòng khám</td>
                          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;">%s</td>
                        </tr>
                        <tr>
                          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Triệu chứng / Lý do</td>
                          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;">%s</td>
                        </tr>
                      </table>
                      <div style="text-align:center;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px;padding:16px;margin:20px 0;">
                        <div style="font-size:13px;font-weight:bold;color:#334155;margin-bottom:10px;">MÃ QR CHECK-IN TẠI QUẦY LỄ TÂN</div>
                        <img src="%s" alt="QR Check-in %s" width="150" height="150" style="display:inline-block;border-radius:8px;border:1px solid #e2e8f0;background:#fff;padding:6px;"/>
                        <div style="font-size:12px;color:#64748b;margin-top:8px;">Vui lòng đến trước giờ hẹn 10-15 phút và xuất trình mã QR hoặc mã <strong>%s</strong> để nhận số thứ tự.</div>
                      </div>
                      <p style="font-size:12px;color:#64748b;margin-bottom:0;">Trân trọng,<br/><strong>Đội ngũ Phòng khám Đa khoa MedCare</strong></p>
                    </div>
                  </div>
                </body>
                </html>
                """.formatted(
                patientName,
                apptId,
                apptDate,
                apptTime,
                shift,
                doctor,
                specialty,
                room,
                reason,
                qrUrl,
                apptId,
                apptId
        );
    }

    private String esc(String val) {
        return HtmlUtils.htmlEscape(val);
    }

    private String orDash(String val) {
        return isBlank(val) ? "—" : val.trim();
    }

    private boolean isBlank(String val) {
        return val == null || val.isBlank();
    }
}
