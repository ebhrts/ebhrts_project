package com.school.attendance;

import com.school.attendance.dto.AttendanceConcernDto;
import com.school.attendance.dto.AttendanceCorrectionAuditDto;
import com.school.attendance.dto.CorrectAttendanceRequest;
import com.school.attendance.dto.CreateConcernRequest;
import com.school.attendance.dto.UpdateConcernRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/attendance")
@CrossOrigin(origins = "*")
public class AttendanceConcernController {

    private final AttendanceConcernService concernService;

    public AttendanceConcernController(AttendanceConcernService concernService) {
        this.concernService = concernService;
    }

    @GetMapping("/student/assigned-teacher")
    public ResponseEntity<?> getAssignedTeacherForStudent(Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "message", "Authentication required."));
        }
        try {
            return ResponseEntity.ok(concernService.getAssignedTeacherForStudent(authentication));
        } catch (AttendanceForbiddenException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", ex.getMessage()));
        }
    }

    @PostMapping("/concerns")
    public ResponseEntity<?> createConcern(
            @Valid @RequestBody CreateConcernRequest request,
            Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "message", "Authentication required."));
        }
        try {
            AttendanceConcernDto created = concernService.createConcern(request, authentication);
            return ResponseEntity.status(HttpStatus.CREATED).body(created);
        } catch (AttendanceForbiddenException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", ex.getMessage()));
        } catch (AttendanceConflictException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("success", false, "message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "message", ex.getMessage()));
        }
    }

    @GetMapping("/concerns/my")
    public ResponseEntity<?> getMyConcerns(Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "message", "Authentication required."));
        }
        try {
            List<AttendanceConcernDto> concerns = concernService.getMyConcerns(authentication);
            return ResponseEntity.ok(concerns);
        } catch (AttendanceForbiddenException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", ex.getMessage()));
        }
    }

    @GetMapping("/concerns/teacher")
    public ResponseEntity<?> getTeacherConcerns(Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "message", "Authentication required."));
        }
        try {
            List<AttendanceConcernDto> concerns = concernService.getTeacherConcerns(authentication);
            return ResponseEntity.ok(concerns);
        } catch (AttendanceForbiddenException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", ex.getMessage()));
        }
    }

    @PutMapping("/concerns/{concernId}")
    public ResponseEntity<?> updateConcern(
            @PathVariable Long concernId,
            @Valid @RequestBody UpdateConcernRequest request,
            Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "message", "Authentication required."));
        }
        try {
            AttendanceConcernDto updated = concernService.updateConcern(concernId, request, authentication);
            return ResponseEntity.ok(updated);
        } catch (AttendanceForbiddenException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "message", ex.getMessage()));
        }
    }

    @PostMapping("/concerns/{concernId}/correct")
    public ResponseEntity<?> correctAttendance(
            @PathVariable Long concernId,
            @Valid @RequestBody CorrectAttendanceRequest request,
            Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "message", "Authentication required."));
        }
        try {
            AttendanceConcernDto updated =
                    concernService.correctAttendance(concernId, request, authentication);
            return ResponseEntity.ok(updated);
        } catch (AttendanceForbiddenException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "message", ex.getMessage()));
        }
    }

    @GetMapping("/concerns/{concernId}/audit")
    public ResponseEntity<?> getConcernAuditHistory(
            @PathVariable Long concernId,
            Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "message", "Authentication required."));
        }
        try {
            List<AttendanceCorrectionAuditDto> history =
                    concernService.getConcernAuditHistory(concernId, authentication);
            return ResponseEntity.ok(history);
        } catch (AttendanceForbiddenException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", ex.getMessage()));
        }
    }
}
