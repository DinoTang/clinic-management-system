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

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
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

import com.clinic.management._user.entities.User;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
	private final AuthService authService;
	private final GoogleUserMapper googleUserMapper;
	private final GoogleIdTokenVerifier googleIdTokenVerifier;
	private final String frontendUrl;

	public AuthController(
		AuthService authService,
		GoogleUserMapper googleUserMapper,
		GoogleIdTokenVerifier googleIdTokenVerifier
	){
		this(authService, googleUserMapper, googleIdTokenVerifier, "http://localhost:5173");
	}

	@Autowired
	public AuthController(
		AuthService authService,
		GoogleUserMapper googleUserMapper,
		GoogleIdTokenVerifier googleIdTokenVerifier,
		@Value("${app.frontend-url:http://localhost:5173}") String frontendUrl
	){
		this.authService=authService;
		this.googleUserMapper = googleUserMapper;
		this.googleIdTokenVerifier = googleIdTokenVerifier;
		this.frontendUrl = frontendUrl;
	}

	/**
	 * Đăng nhập Google cho app Android (MediGo): app gửi ID Token lấy từ
	 * Google Sign-In native, backend xác minh rồi trả JWT như luồng web.
	 * App mobile kiểm tra user.role theo tên enum ("PATIENT"), nên chuẩn hoá role về name().
	 */
	@PostMapping("/google-mobile")
	public ResponseEntity<?> loginGoogleMobile(
		@Valid @RequestBody GoogleMobileLoginRequest request
	) {
		try {
			GoogleUserInfo googleUser = googleIdTokenVerifier.verify(request.getIdToken());
			LoginResponse login = authService.registerGoogle(googleUser);
			return ResponseEntity.ok(toMobileLoginPayload(login));
		} catch (InvalidGoogleTokenException ex) {
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
				.body(Map.of("message", ex.getMessage()));
		} catch (IllegalStateException ex) {
			return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
				.body(Map.of("message", ex.getMessage()));
		}
	}

	private Map<String, Object> toMobileLoginPayload(LoginResponse login) {
		Map<String, Object> userMap = new LinkedHashMap<>();
		User user = login.getUser();
		if (user != null) {
			userMap.put("id", user.getId());
			userMap.put("username", user.getUsername());
			userMap.put("fullName", user.getFullName());
			userMap.put("email", user.getEmail());
			userMap.put("phone", user.getPhone());
			userMap.put("googleId", user.getGoogleId());
			userMap.put("role", user.getRole() != null ? user.getRole().name() : null);
			userMap.put("status", user.getStatus() != null ? user.getStatus().toString() : null);
		}
		Map<String, Object> payload = new LinkedHashMap<>();
		payload.put("token", login.getToken());
		payload.put("type", login.getType());
		payload.put("user", user != null ? userMap : null);
		payload.put("patientId", login.getPatientId());
		payload.put("doctorId", login.getDoctorId());
		payload.put("staffId", login.getStaffId());
		return payload;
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
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("message", "Phiên đăng nhập Google không hợp lệ hoặc đã hết hạn."));
        }
        GoogleUserInfo googleUser = googleUserMapper.toDto(principal.getAttributes());
        LoginResponse response =  authService.registerGoogle(googleUser);
        return ResponseEntity.ok(response);
    }

	@GetMapping("/login")
	public void getLogin(HttpServletResponse response) throws IOException {
		String baseFrontendUrl = (frontendUrl == null || frontendUrl.isBlank())
			? "http://localhost:5173"
			: frontendUrl.trim().replaceAll("/+$", "");
		response.sendRedirect(baseFrontendUrl + "/");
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
