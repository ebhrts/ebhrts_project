package com.school.student.diary;

import com.school.student.diary.dto.CreateDiaryEntryRequest;
import com.school.student.diary.dto.StudentDiaryDto;
import com.school.student.diary.dto.UpdateDiaryEntryRequest;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.Map;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestController
@RequestMapping("/api/student/diary")
@CrossOrigin(origins = "*")
public class StudentDiaryController {

    private final StudentDiaryService diaryService;

    public StudentDiaryController(StudentDiaryService diaryService) {
        this.diaryService = diaryService;
    }

    @PostMapping
    public ResponseEntity<StudentDiaryDto> createTodayEntry(
            Authentication authentication,
            @Valid @RequestBody CreateDiaryEntryRequest request) {
        String username = authentication != null ? authentication.getName() : null;
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(diaryService.createTodayEntry(username, request));
    }

    @GetMapping("/today")
    public ResponseEntity<Map<String, Object>> getTodayEntry(Authentication authentication) {
        String username = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(diaryService.getTodayEntrySummary(username));
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getEntryByDate(
            Authentication authentication,
            @RequestParam("date") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        String username = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(diaryService.getEntryByDateSummary(username, date));
    }

    @PutMapping("/{id}")
    public ResponseEntity<StudentDiaryDto> updateEntry(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody UpdateDiaryEntryRequest request) {
        String username = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(diaryService.updateEntry(username, id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deleteEntry(
            Authentication authentication,
            @PathVariable Long id) {
        String username = authentication != null ? authentication.getName() : null;
        diaryService.deleteEntry(username, id);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Diary entry deleted successfully."
        ));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleBadRequest(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(Map.of(
                "success", false,
                "message", ex.getMessage() != null ? ex.getMessage() : "Invalid diary request."
        ));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, Object>> handleConflict(IllegalStateException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                "success", false,
                "message", ex.getMessage() != null ? ex.getMessage() : "Diary entry already exists for today."
        ));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, Object>> handleForbidden(AccessDeniedException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                "success", false,
                "message", ex.getMessage() != null ? ex.getMessage() : "Access denied."
        ));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, Object>> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        return ResponseEntity.badRequest().body(Map.of(
                "success", false,
                "message", "Invalid date format. Please use YYYY-MM-DD."
        ));
    }
}
