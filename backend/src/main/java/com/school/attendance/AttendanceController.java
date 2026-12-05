
package com.school.attendance;

import com.school.attendance.dto.AttendanceRequest;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/attendance")
@CrossOrigin(origins = "http://localhost:5173")
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    // SAVE ATTENDANCE
    @PostMapping("/save")
    public ResponseEntity<?> saveAttendance(
            @RequestBody AttendanceRequest request) {
        try {
            return ResponseEntity.ok(
                    attendanceService.saveAttendance(request)
            );
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // UPDATE ATTENDANCE
    @PutMapping("/update")
    public ResponseEntity<?> updateAttendance(
            @RequestBody AttendanceRequest request) {
        try {
            return ResponseEntity.ok(
                    attendanceService.saveAttendance(request)
            );
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // GET ATTENDANCE BY DATE
    @GetMapping("/date")
    public ResponseEntity<?> getAttendanceByDate(
            @RequestParam LocalDate date) {
        try {
            return ResponseEntity.ok(
                    attendanceService.getAttendanceByDate(date)
            );
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // GET STUDENT ATTENDANCE HISTORY
    @GetMapping("/student/{studentId}")
    public ResponseEntity<?> getStudentAttendance(
            @PathVariable Long studentId) {
        try {
            return ResponseEntity.ok(
                    attendanceService.getStudentAttendance(studentId)
            );
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // GET STUDENT ATTENDANCE BY DATE RANGE
    @GetMapping("/student/{studentId}/range")
    public ResponseEntity<?> getAttendanceByDateRange(
            @PathVariable Long studentId,
            @RequestParam LocalDate startDate,
            @RequestParam LocalDate endDate) {
        try {
            return ResponseEntity.ok(
                    attendanceService.getAttendanceByDateRange(
                            studentId, startDate, endDate
                    )
            );
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // GET STUDENT ATTENDANCE PERCENTAGE
    @GetMapping("/student/{studentId}/percentage")
    public ResponseEntity<?> getAttendancePercentage(
            @PathVariable Long studentId) {
        try {
            return ResponseEntity.ok(
                    attendanceService.getAttendancePercentage(studentId)
            );
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }
}
