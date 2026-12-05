package com.school.attendance;

import com.school.attendance.dto.AttendanceHistoryDto;
import com.school.attendance.dto.MonthlyAttendanceReportDto;
import com.school.attendance.dto.SaveAttendanceRequest;
import com.school.attendance.dto.StudentAttendanceDto;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.format.annotation.DateTimeFormat;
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

    @GetMapping("/class")
    public ResponseEntity<?> getClassAttendance(
            @RequestParam String className,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        try {
            List<StudentAttendanceDto> students = attendanceService.getClassAttendance(className, date);
            return ResponseEntity.ok(students);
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
        try {
            String username = authentication != null ? authentication.getName() : null;
            int savedCount = attendanceService.saveAttendance(request, username);
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Attendance saved successfully.",
                    "savedCount", savedCount
            ));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", ex.getMessage()
            ));
        }
    }

    @GetMapping("/student/{studentId}")
    public ResponseEntity<List<AttendanceHistoryDto>> getStudentAttendanceHistory(
            @PathVariable Long studentId) {
        return ResponseEntity.ok(attendanceService.getStudentAttendanceHistory(studentId));
    }

    @GetMapping("/report/monthly")
    public ResponseEntity<?> getMonthlyAttendanceReport(
            @RequestParam String className,
            @RequestParam String month) {
        try {
            MonthlyAttendanceReportDto report =
                    attendanceService.getMonthlyAttendanceReport(className, month);
            return ResponseEntity.ok(report);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", ex.getMessage()
            ));
        }
    }
}
