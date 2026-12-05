package com.school.admin;

import com.school.admin.dto.AdminProfileDto;
import com.school.admin.dto.DashboardStatsDto;
import com.school.auth.User;
import com.school.auth.UserRepository;
import com.school.common.exception.ResourceNotFoundException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class AdminService {

    private static final String DEFAULT_ADMIN_SUBJECT = "Administration";

    private final UserRepository userRepository;
    private final JdbcTemplate jdbcTemplate;

    public AdminService(
            UserRepository userRepository,
            JdbcTemplate jdbcTemplate) {
        this.userRepository = userRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    public DashboardStatsDto getDashboardStats() {
        Long admissionsCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM admissions", Long.class);
        Long teachersCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM teachers", Long.class);
        long totalAdmissions = admissionsCount != null ? admissionsCount : 0L;
        long totalTeachers = teachersCount != null ? teachersCount : 0L;
        long totalStudents = totalAdmissions;
        return new DashboardStatsDto(totalAdmissions, totalTeachers, totalStudents);
    }

    public AdminProfileDto getProfile(String username) {
        User admin = findAdminUser(username);
        return toProfileDto(admin);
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
                DEFAULT_ADMIN_SUBJECT
        );
    }
}
