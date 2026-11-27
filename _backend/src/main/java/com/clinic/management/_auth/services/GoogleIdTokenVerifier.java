package com.clinic.management._auth.services;

import com.clinic.management._auth.dtos.GoogleUserInfo;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Xác minh Google ID Token do app Android gửi lên.
 *
 * Kiểm tra: chữ ký (khoá công khai của Google), hạn dùng, issuer và
 * audience. Audience phải là Web Client ID (cùng client-id mà luồng
 * OAuth2 trên web đang dùng) hoặc một ID trong app.google.allowed-client-ids.
 */
@Service
public class GoogleIdTokenVerifier {

    private static final String GOOGLE_JWK_SET_URI = "https://www.googleapis.com/oauth2/v3/certs";
    private static final Set<String> GOOGLE_ISSUERS =
            Set.of("https://accounts.google.com", "accounts.google.com");

    private final NimbusJwtDecoder decoder;
    private final Set<String> allowedAudiences;

    public GoogleIdTokenVerifier(
            @Value("${spring.security.oauth2.client.registration.google.client-id:}") String webClientId,
            @Value("${app.google.allowed-client-ids:}") String extraClientIds) {

        Set<String> audiences = new LinkedHashSet<>();
        if (webClientId != null && !webClientId.isBlank()) {
            audiences.add(webClientId.trim());
        }
        Arrays.stream(extraClientIds.split(","))
                .map(String::trim)
                .filter(id -> !id.isEmpty())
                .forEach(audiences::add);
        this.allowedAudiences = Set.copyOf(audiences);

        // JWK Set được tải lười (lần xác minh đầu tiên), không gọi mạng khi khởi động.
        this.decoder = NimbusJwtDecoder.withJwkSetUri(GOOGLE_JWK_SET_URI).build();
        this.decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                new JwtTimestampValidator(),
                issuerValidator(),
                audienceValidator()));
    }

    /** Web Client ID mà app cần để xin ID Token (không phải bí mật). */
    public String getWebClientId() {
        return allowedAudiences.stream().findFirst().orElse("");
    }

    public GoogleUserInfo verify(String idToken) {
        if (allowedAudiences.isEmpty()) {
            throw new IllegalStateException(
                    "Backend chưa cấu hình spring.security.oauth2.client.registration.google.client-id");
        }

        Jwt jwt;
        try {
            jwt = decoder.decode(idToken);
        } catch (JwtException ex) {
            throw new InvalidGoogleTokenException("Google ID Token không hợp lệ: " + ex.getMessage());
        }

        Object emailVerified = jwt.getClaims().get("email_verified");
        boolean verified = Boolean.TRUE.equals(emailVerified) || "true".equals(String.valueOf(emailVerified));
        String email = jwt.getClaimAsString("email");
        if (email == null || email.isBlank() || !verified) {
            throw new InvalidGoogleTokenException("Tài khoản Google chưa xác minh email");
        }

        return new GoogleUserInfo(
                jwt.getSubject(),
                email,
                jwt.getClaimAsString("name"),
                jwt.getClaimAsString("picture"));
    }

    private OAuth2TokenValidator<Jwt> issuerValidator() {
        return jwt -> {
            String issuer = jwt.getClaimAsString("iss");
            return issuer != null && GOOGLE_ISSUERS.contains(issuer)
                    ? OAuth2TokenValidatorResult.success()
                    : OAuth2TokenValidatorResult.failure(
                            new OAuth2Error("invalid_token", "Issuer không phải Google", null));
        };
    }

    private OAuth2TokenValidator<Jwt> audienceValidator() {
        return jwt -> {
            List<String> audience = jwt.getAudience();
            boolean ok = audience != null && audience.stream().anyMatch(allowedAudiences::contains);
            return ok
                    ? OAuth2TokenValidatorResult.success()
                    : OAuth2TokenValidatorResult.failure(
                            new OAuth2Error("invalid_token",
                                    "Audience không khớp Web Client ID của backend", null));
        };
    }

    public static class InvalidGoogleTokenException extends RuntimeException {
        public InvalidGoogleTokenException(String message) {
            super(message);
        }
    }
}
