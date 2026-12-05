package com.school.auth;

import com.school.auth.dto.AuthResponse;
import com.school.auth.dto.LoginRequest;
import com.school.config.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public AuthResponse login(LoginRequest request) {
        String username = request.getUsername().trim();
        Optional<User> userOpt = userRepository.findByUsername(username);

        if (userOpt.isEmpty()) {
            return AuthResponse.error("Invalid username or password.");
        }

        User user = userOpt.get();
        if (!Boolean.TRUE.equals(user.getActive())) {
            return AuthResponse.error("Account is inactive. Please contact the administrator.");
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            return AuthResponse.error("Invalid username or password.");
        }

        if (request.getRole() != null && !request.getRole().isBlank()
                && !user.getRole().equalsIgnoreCase(request.getRole().trim())) {
            return AuthResponse.error("Selected role does not match this account.");
        }

        String token = jwtService.generateToken(user.getUsername(), user.getRole());
        return AuthResponse.ok(token, user.getUsername(), user.getRole());
    }
}
