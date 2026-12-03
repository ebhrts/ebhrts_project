package com.school.admin;

import com.school.admin.dto.AdminProfileDto;
import com.school.admin.dto.AdminProfileUpdateRequest;
import com.school.auth.User;
import com.school.auth.UserRepository;
import com.school.common.exception.ResourceNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AdminService {

    private static final String DEFAULT_ADMIN_SUBJECT = "Administration";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public AdminProfileDto getProfile(String username) {
        User admin = findAdminUser(username);
        return toProfileDto(admin);
    }

    public AdminProfileDto updateProfile(String username, AdminProfileUpdateRequest request) {
        User admin = findAdminUser(username);
        admin.setFullName(request.getName().trim());
        admin.setEmail(request.getEmail().trim());
        if (request.getMobile() != null) {
            admin.setPhone(request.getMobile().trim());
        }
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            admin.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        }
        User saved = userRepository.save(admin);
        return toProfileDto(saved);
    }

    private User findAdminUser(String username) {
        return userRepository.findByUsername(username)
                .or(() -> userRepository.findFirstByRole("ADMIN"))
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found"));
    }

    private AdminProfileDto toProfileDto(User admin) {
        return new AdminProfileDto(
                admin.getFullName(),
                admin.getEmail(),
                DEFAULT_ADMIN_SUBJECT,
                admin.getPhone()
        );
    }
}
