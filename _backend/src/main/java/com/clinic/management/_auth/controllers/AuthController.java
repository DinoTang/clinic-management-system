package com.clinic.management._auth.controllers;
import com.clinic.management._auth.dtos.LoginRequest;
import com.clinic.management._auth.dtos.LoginResponse;
import com.clinic.management._auth.dtos.PatientLoginRequest;
import com.clinic.management._auth.dtos.RegisterRequest;
import com.clinic.management._auth.services.AuthService;
import com.clinic.management._auth.dtos.PatientRegisterRequest;
import com.clinic.management._auth.dtos.GoogleUserInfo;
import com.clinic.management._auth.mappers.GoogleUserMapper;
import com.clinic.management._auth.dtos.GoogleMobileLoginRequest;
import com.clinic.management._auth.services.GoogleIdTokenVerifier;
import com.clinic.management._auth.services.GoogleIdTokenVerifier.InvalidGoogleTokenException;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.io.IOException;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
	private final AuthService authService;
	private final GoogleUserMapper googleUserMapper;
	private final GoogleIdTokenVerifier googleIdTokenVerifier;

	public AuthController(
		AuthService authService,
		GoogleUserMapper googleUserMapper,
		GoogleIdTokenVerifier googleIdTokenVerifier
	){
		this.authService=authService;
		this.googleUserMapper = googleUserMapper;
		this.googleIdTokenVerifier = googleIdTokenVerifier;
	}

	/**
	 * Đăng nhập Google cho app Android (MediGo): app gửi ID Token lấy từ
	 * Google Sign-In native, backend xác minh rồi trả JWT như luồng web.
	 */
	@PostMapping("/google-mobile")
	public ResponseEntity<?> loginGoogleMobile(
		@Valid @RequestBody GoogleMobileLoginRequest request
	) {
		try {
			GoogleUserInfo googleUser = googleIdTokenVerifier.verify(request.getIdToken());
			return ResponseEntity.ok(authService.registerGoogle(googleUser));
		} catch (InvalidGoogleTokenException ex) {
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
				.body(Map.of("message", ex.getMessage()));
		} catch (IllegalStateException ex) {
			return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
				.body(Map.of("message", ex.getMessage()));
		}
	}

	/** Web Client ID để app Android khởi tạo Google Sign-In (giá trị công khai). */
	@GetMapping("/google-mobile/config")
	public ResponseEntity<Map<String, String>> googleMobileConfig() {
		return ResponseEntity.ok(Map.of("webClientId", googleIdTokenVerifier.getWebClientId()));
	}

	@GetMapping("/oauth-success")
    public ResponseEntity<?> registerGoogle(
            @AuthenticationPrincipal OAuth2User principal) {

        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        GoogleUserInfo googleUser = googleUserMapper.toDto(principal.getAttributes());
        LoginResponse response =  authService.registerGoogle(googleUser);
        return ResponseEntity.ok(response);
    }

	@GetMapping("/login")
	public void getLogin(HttpServletResponse response) throws IOException {
		response.sendRedirect("http://localhost:5173/");
	}

	@PostMapping("/login")
	public ResponseEntity<LoginResponse> loginLocal(
		@Valid
		@RequestBody LoginRequest request){
		LoginResponse result = authService.loginLocal(request);
		return ResponseEntity.ok(result);
	}

	@PostMapping("/patient/login")
	public ResponseEntity<LoginResponse> loginPatient(
		@Valid @RequestBody PatientLoginRequest request
	) {
		LoginResponse result = authService.loginPatient(request);
		return ResponseEntity.ok(result);
	}

	@GetMapping("/me")
	public ResponseEntity<LoginResponse> me(
		@RequestHeader("Authorization")
		String bearerToken
	) {
	    String token = bearerToken.startsWith("Bearer ") ? bearerToken.substring(7) : bearerToken;
	    
	    LoginResponse result = authService.me(token);
	    return ResponseEntity.ok(result);
	}

	@PostMapping("/register")
	public ResponseEntity<Void> register(
		@Valid
		@RequestBody RegisterRequest request
	){
		authService.registerLocal(request);
		return ResponseEntity.status(HttpStatus.CREATED).build();
	}

	@PostMapping("/patient/register")
	public ResponseEntity<Void> registerPatient(
		@Valid
		@RequestBody PatientRegisterRequest request
	) {
		authService.registerPatient(request);
		return ResponseEntity.status(HttpStatus.CREATED).build();
	}
}
