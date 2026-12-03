package com.school.admin;

import com.school.admin.dto.AdminProfileDto;
import com.school.admin.dto.AdminProfileUpdateRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/profile")
    public ResponseEntity<AdminProfileDto> getProfile(Authentication authentication) {
        String username = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(adminService.getProfile(username));
    }

    @PutMapping("/profile")
    public ResponseEntity<AdminProfileDto> updateProfile(
            Authentication authentication,
            @Valid @RequestBody AdminProfileUpdateRequest request) {
        String username = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(adminService.updateProfile(username, request));
    }
}
