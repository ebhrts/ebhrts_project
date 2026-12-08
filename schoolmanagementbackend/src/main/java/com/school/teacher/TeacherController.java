package com.school.teacher;

import com.school.teacher.dto.TeacherResponseDto;
import com.school.teacher.dto.TeacherSummaryDto;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class TeacherController {

    private final TeacherService teacherService;

    public TeacherController(TeacherService teacherService) {
        this.teacherService = teacherService;
    }

    @PostMapping("/admin/teachers")
    public ResponseEntity<Teacher> createTeacher(@RequestBody Teacher teacher) {
        return ResponseEntity.status(HttpStatus.CREATED).body(teacherService.createTeacher(teacher));
    }

    @GetMapping({"/admin/teachers", "/teachers"})
    public ResponseEntity<Page<TeacherSummaryDto>> getAllTeachers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean classTeacherOnly) {
        return ResponseEntity.ok(teacherService.getTeachersPage(page, size, search, classTeacherOnly));
    }

    @GetMapping("/admin/teachers/{id}")
    public ResponseEntity<TeacherResponseDto> getTeacherById(@PathVariable Long id) {
        return ResponseEntity.ok(teacherService.getTeacherResponseById(id));
    }

    @PutMapping("/admin/teachers/{id}")
    public ResponseEntity<?> updateTeacher(@PathVariable Long id, @RequestBody Teacher teacher) {
        try {
            return ResponseEntity.ok(teacherService.updateTeacher(id, teacher));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", ex.getMessage()
            ));
        }
    }

    @DeleteMapping("/admin/teachers/{id}")
    public ResponseEntity<Map<String, Object>> softDeleteTeacher(@PathVariable Long id) {
        teacherService.softDeleteTeacher(id);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Teacher deleted successfully."
        ));
    }

    @GetMapping("/teachers/me")
    public ResponseEntity<Teacher> getCurrentTeacher(Authentication authentication) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        Teacher teacher = teacherService.getTeacherByEmployeeCode(authentication.getName());
        if (teacher == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(teacher);
    }

    @PutMapping("/teachers/me")
    public ResponseEntity<?> updateCurrentTeacher(
            Authentication authentication,
            @RequestBody TeacherSelfUpdateRequest request) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        try {
            return ResponseEntity.ok(teacherService.updateCurrentTeacher(authentication.getName(), request));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", ex.getMessage()
            ));
        }
    }

    @GetMapping("/teachers/me/students")
    public ResponseEntity<ClassStudentsResponse> getMyClassStudents(Authentication authentication) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        ClassStudentsResponse response = teacherService.getClassStudentsForTeacher(authentication.getName());
        if (response == null) {
            return ResponseEntity.notFound().build();
        }
        if (response.getClassTeacherFor() == null || response.getClassTeacherFor().isBlank()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(response);
    }

    @PutMapping("/teachers/me/students/{studentId}")
    public ResponseEntity<?> updateMyClassStudent(
            Authentication authentication,
            @PathVariable Long studentId,
            @RequestBody UpdateClassStudentRequest request) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        try {
            return ResponseEntity.ok(
                    teacherService.updateClassStudent(authentication.getName(), studentId, request));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", ex.getMessage()
            ));
        }
    }

    @PutMapping("/teachers/me/representatives")
    public ResponseEntity<?> assignClassRepresentative(
            Authentication authentication,
            @RequestBody AssignRepresentativeRequest request) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        try {
            return ResponseEntity.ok(
                    teacherService.assignClassRepresentative(authentication.getName(), request));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", ex.getMessage()
            ));
        }
    }
}
