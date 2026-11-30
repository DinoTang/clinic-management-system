package com.clinic.management._email;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import java.util.Properties;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.javamail.JavaMailSender;

class EmailServiceTest {

    @SuppressWarnings("unchecked")
    private ObjectProvider<JavaMailSender> providerOf(JavaMailSender sender) {
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(sender);
        return provider;
    }

    @Test
    void sendsBookingConfirmationEmailWhenConfigured() throws Exception {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        MimeMessage mimeMessage = new MimeMessage(Session.getInstance(new Properties()));
        when(mailSender.createMimeMessage()).thenReturn(mimeMessage);

        EmailService service = new EmailService(providerOf(mailSender), "clinic@example.com");
        EmailService.BookingEmailPayload payload = new EmailService.BookingEmailPayload(
                "patient@example.com",
                "Nguyễn Văn A",
                "LH025",
                "01/12/2026",
                "08:30",
                "07:30 - 11:30",
                "BS. Trần Văn Nam",
                "Tim mạch",
                "Phòng Tim Mạch 1 (PK102)",
                "Đau tức ngực"
        );

        service.sendBookingConfirmationEmail(payload);

        verify(mailSender).send(mimeMessage);
        assertEquals("[MedCare Clinic] Xác nhận đặt lịch hẹn khám #LH025", mimeMessage.getSubject());
        assertTrue(mimeMessage.getAllRecipients()[0].toString().contains("patient@example.com"));
    }

    @Test
    void skipsSendingWhenSmtpUsernameNotConfigured() {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        EmailService service = new EmailService(providerOf(mailSender), "");
        EmailService.BookingEmailPayload payload = new EmailService.BookingEmailPayload(
                "patient@example.com",
                "Nguyễn Văn A",
                "LH025",
                "01/12/2026",
                "08:30",
                "07:30 - 11:30",
                "BS. Trần Văn Nam",
                "Tim mạch",
                "PK102",
                "Đau đầu"
        );

        assertDoesNotThrow(() -> service.sendBookingConfirmationEmail(payload));
        verify(mailSender, never()).createMimeMessage();
    }
}
