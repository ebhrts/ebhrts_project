package com.school.attendance;

import com.school.attendance.dto.AssignedClassResponse;
import com.school.attendance.dto.AttendanceHistoryDto;
import com.school.attendance.dto.MonthlyAttendanceReportDto;
import com.school.attendance.dto.SaveAttendanceRequest;
import com.school.attendance.dto.StudentAttendanceDto;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/attendance")
@CrossOrigin(origins = "*")
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    @GetMapping("/teacher/assigned-class")
    public ResponseEntity<?> getTeacherAssignedClass(Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "message", "Authentication required."));
        }
        try {
            AssignedClassResponse response = attendanceService.getTeacherAssignedClass(authentication);
            return ResponseEntity.ok(response);
        } catch (AttendanceForbiddenException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", ex.getMessage()));
        }
    }

    @GetMapping("/class")
    public ResponseEntity<?> getClassAttendance(
            @RequestParam(required = false) String className,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "message", "Authentication required."));
        }
        try {
            List<StudentAttendanceDto> students =
                    attendanceService.getClassAttendance(className, date, authentication);
            return ResponseEntity.ok(students);
        } catch (AttendanceForbiddenException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", ex.getMessage()
            ));
        }
    }

    @PostMapping("/save")
    public ResponseEntity<Map<String, Object>> saveAttendance(
            @Valid @RequestBody SaveAttendanceRequest request,
            Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "message", "Authentication required."));
        }
        try {
            int savedCount = attendanceService.saveAttendance(request, authentication);
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Attendance saved successfully.",
                    "savedCount", savedCount
            ));
        } catch (AttendanceForbiddenException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "success", false,
                    "message", ex.getMessage()
            ));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", ex.getMessage()
            ));
        }
    }

    @GetMapping("/student/{studentId}")
    public ResponseEntity<?> getStudentAttendanceHistory(
            @PathVariable Long studentId,
            Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "message", "Authentication required."));
        }
        try {
            List<AttendanceHistoryDto> history =
                    attendanceService.getStudentAttendanceHistory(studentId, authentication);
            return ResponseEntity.ok(history);
        } catch (AttendanceForbiddenException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", ex.getMessage()));
        }
    }

    @GetMapping("/report/monthly")
    public ResponseEntity<?> getMonthlyAttendanceReport(
            @RequestParam(required = false) String className,
            @RequestParam String month,
            @RequestParam(required = false) Integer year,
            Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "message", "Authentication required."));
        }
        try {
            MonthlyAttendanceReportDto report =
                    attendanceService.getMonthlyAttendanceReport(className, month, year, authentication);
            return ResponseEntity.ok(report);
        } catch (AttendanceForbiddenException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", ex.getMessage()
            ));
        }
    }
}
