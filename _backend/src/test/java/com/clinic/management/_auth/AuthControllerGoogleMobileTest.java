package com.clinic.management._auth;

import com.clinic.management._auth.controllers.AuthController;
import com.clinic.management._auth.dtos.GoogleMobileLoginRequest;
import com.clinic.management._auth.dtos.GoogleUserInfo;
import com.clinic.management._auth.dtos.LoginResponse;
import com.clinic.management._auth.mappers.GoogleUserMapper;
import com.clinic.management._auth.services.AuthService;
import com.clinic.management._auth.services.GoogleIdTokenVerifier;
import com.clinic.management._user.entities.User;
import com.clinic.management.common.enums.Role;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthControllerGoogleMobileTest {

    @Mock
    private AuthService authService;

    @Mock
    private GoogleUserMapper googleUserMapper;

    @Mock
    private GoogleIdTokenVerifier googleIdTokenVerifier;

    @Test
    void loginGoogleMobileReturnsEnumNamePatientRole() {
        AuthController controller = new AuthController(authService, googleUserMapper, googleIdTokenVerifier);

        GoogleUserInfo info = new GoogleUserInfo("sub-1", "patient@gmail.com", "Patient Google", null);
        User user = new User();
        user.setId("ND00028");
        user.setEmail("patient@gmail.com");
        user.setFullName("Patient Google");
        user.setRole(Role.PATIENT);

        LoginResponse loginResponse = new LoginResponse("jwt-token", user);
        loginResponse.setPatientId("BN015");

        when(googleIdTokenVerifier.verify("id-token-123")).thenReturn(info);
        when(authService.registerGoogle(info)).thenReturn(loginResponse);

        GoogleMobileLoginRequest req = new GoogleMobileLoginRequest();
        req.setIdToken("id-token-123");

        ResponseEntity<?> response = controller.loginGoogleMobile(req);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        Map<?, ?> body = assertInstanceOf(Map.class, response.getBody());
        assertEquals("jwt-token", body.get("token"));
        assertEquals("BN015", body.get("patientId"));
        Map<?, ?> userMap = assertInstanceOf(Map.class, body.get("user"));
        assertEquals("PATIENT", userMap.get("role"));
    }
}
