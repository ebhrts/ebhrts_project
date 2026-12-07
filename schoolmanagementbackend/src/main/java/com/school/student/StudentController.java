package com.school.student;

import com.school.student.dto.ChangePasswordRequest;
import com.school.student.dto.StudentProfileDto;
import com.school.student.dto.UpdateStudentProfileRequest;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/students")
@CrossOrigin(origins = "*")
public class StudentController {

    private final StudentService studentService;

    public StudentController(StudentService studentService) {
        this.studentService = studentService;
    }

    @GetMapping("/me")
    public ResponseEntity<StudentProfileDto> getCurrentStudent(Authentication authentication) {
        String username = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(studentService.getCurrentStudentProfile(username));
    }

    @PutMapping("/me")
    public ResponseEntity<?> updateCurrentStudentProfile(
            Authentication authentication,
            @Valid @RequestBody UpdateStudentProfileRequest request) {
        String username = authentication != null ? authentication.getName() : null;
        try {
            return ResponseEntity.ok(studentService.updateCurrentStudentProfile(username, request));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", ex.getMessage() != null ? ex.getMessage() : "Invalid request."
            ));
        }
    }

    @PutMapping("/me/password")
    public ResponseEntity<Map<String, Object>> changePassword(
            Authentication authentication,
            @Valid @RequestBody ChangePasswordRequest request) {
        String username = authentication != null ? authentication.getName() : null;
        try {
            studentService.changePassword(username, request);
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Password updated successfully."
            ));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", ex.getMessage() != null ? ex.getMessage() : "Invalid request."
            ));
        }
        finally{}
    }
}
