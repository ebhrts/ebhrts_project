package com.school.config;

import com.school.teacher.TeacherRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;
    private final TeacherRepository teacherRepository;

    public SecurityConfig(JwtAuthFilter jwtAuthFilter, TeacherRepository teacherRepository) {
        this.jwtAuthFilter = jwtAuthFilter;
        this.teacherRepository = teacherRepository;
    }

    private AuthorizationManager<RequestAuthorizationContext> classTeacherOrAdmin() {
        return (authentication, context) -> {
            Authentication auth = authentication.get();
            if (auth == null || !auth.isAuthenticated()) {
                return new AuthorizationDecision(false);
            }
            boolean isAdmin = auth.getAuthorities().stream()
                    .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()) || "ROLE_SUPER_ADMIN".equals(a.getAuthority()));
            if (isAdmin) {
                return new AuthorizationDecision(true);
            }
            boolean isTeacher = auth.getAuthorities().stream()
                    .anyMatch(a -> "ROLE_TEACHER".equals(a.getAuthority()));
            if (!isTeacher) {
                return new AuthorizationDecision(false);
            }
            boolean isClassTeacher = teacherRepository.findByEmployeeCodeIgnoreCase(auth.getName())
                    .filter(t -> Boolean.TRUE.equals(t.getActive()))
                    .map(t -> t.getClassTeacherFor() != null && !t.getClassTeacherFor().isBlank())
                    .orElse(false);
            return new AuthorizationDecision(isClassTeacher);
        };
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/error").permitAll()
                        .requestMatchers("/api/auth/login").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/notices/**").authenticated()
                        .requestMatchers("/api/notices/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/timetable/student/me").hasRole("STUDENT")
                        .requestMatchers(HttpMethod.GET, "/api/timetable/teacher/me").hasRole("TEACHER")
                        .requestMatchers(HttpMethod.GET, "/api/timetable/metadata").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/timetable/class/**").hasAnyRole("ADMIN", "STUDENT")
                        .requestMatchers(HttpMethod.GET, "/api/timetable/teacher/**").hasAnyRole("ADMIN", "TEACHER")
                        .requestMatchers(HttpMethod.GET, "/api/timetable/**").hasRole("ADMIN")
                        .requestMatchers("/api/timetable/**").hasRole("ADMIN")
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/teachers/me/students").access(classTeacherOrAdmin())
                        .requestMatchers("/api/attendance/class", "/api/attendance/save", "/api/attendance/report/monthly").access(classTeacherOrAdmin())
                        .requestMatchers("/api/fees/teacher/**").access(classTeacherOrAdmin())
                        .requestMatchers("/api/fees/student/concerns/**", "/api/fees/student/me/**").hasRole("STUDENT")
                        .requestMatchers("/api/fees/student/**").hasAnyRole("STUDENT", "ADMIN", "SUPER_ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/fees/*/payments").hasAnyRole("STUDENT", "ADMIN", "SUPER_ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/fees/*/payments").hasAnyRole("STUDENT", "TEACHER", "ADMIN", "SUPER_ADMIN")
                        .requestMatchers("/api/fees", "/api/fees/pending", "/api/fees/*").hasAnyRole("ADMIN", "SUPER_ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/exams/student/**").hasAnyRole("STUDENT", "ADMIN")
                        .requestMatchers("/api/exams/**").hasAnyRole("TEACHER", "ADMIN")
                        .requestMatchers("/api/teachers/**").hasAnyRole("TEACHER", "ADMIN")
                        .requestMatchers("/api/student/diary/**").hasRole("STUDENT")
                        .requestMatchers("/api/students/**").hasAnyRole("STUDENT", "ADMIN")
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
