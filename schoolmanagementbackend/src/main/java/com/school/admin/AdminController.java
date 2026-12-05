package com.school.admin;

import com.school.admin.dto.AdminProfileDto;
import com.school.admin.dto.AdminProfileUpdateRequest;
import com.school.admin.dto.DashboardStatsDto;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/dashboard/stats")
    public ResponseEntity<DashboardStatsDto> getDashboardStats() {
        return ResponseEntity.ok(adminService.getDashboardStats());
    }

    @GetMapping("/admin/profile")
    public ResponseEntity<AdminProfileDto> getProfile(Authentication authentication) {
        String username = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(adminService.getProfile(username));
    }

    @PutMapping("/admin/profile")
    public ResponseEntity<AdminProfileDto> updateProfile(
            Authentication authentication,
            @Valid @RequestBody AdminProfileUpdateRequest request) {
        String username = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(adminService.updateProfile(username, request));
    }
}
