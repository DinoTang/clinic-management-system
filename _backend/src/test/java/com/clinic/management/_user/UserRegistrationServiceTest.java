package com.clinic.management._user;

import com.clinic.management._auth.dtos.GoogleUserInfo;
import com.clinic.management._user.entities.User;
import com.clinic.management._user.interfaces.IUserGenerator;
import com.clinic.management._user.repositories.UserRepository;
import com.clinic.management._user.services.UserRegistrationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserRegistrationServiceTest {

    @Mock
    private IUserGenerator userGeneratorService;

    @Mock
    private UserRepository userRepository;

    private UserRegistrationService registrationService;

    @BeforeEach
    void setUp() {
        registrationService = new UserRegistrationService(userGeneratorService, userRepository);
    }

    @Test
    void createByGoogleSetsHashedPasswordForNewUser() {
        when(userRepository.existsByGoogleId("sub-123")).thenReturn(false);
        when(userRepository.existsByEmail("newuser@gmail.com")).thenReturn(false);
        when(userGeneratorService.generateId()).thenReturn("ND00012");
        when(userGeneratorService.hashPassword(anyString())).thenReturn("$2a$10$hashedRandomPassword");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User created = registrationService.createByGoogle(
                new GoogleUserInfo("sub-123", "newuser@gmail.com", "Nguyen Van Moi", null)
        );

        assertEquals("ND00012", created.getId());
        assertEquals("sub-123", created.getGoogleId());
        assertEquals("newuser@gmail.com", created.getEmail());
        assertEquals("newuser@gmail.com", created.getUsername());
        assertNotNull(created.getPassword());
        assertFalse(created.getPassword().isBlank());
    }
}
