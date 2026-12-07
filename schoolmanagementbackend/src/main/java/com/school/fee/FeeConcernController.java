package com.school.fee;

import com.school.fee.dto.CreateFeeConcernRequest;
import com.school.fee.dto.FeeConcernDto;
import com.school.fee.dto.TeacherFeeConcernsResponse;
import com.school.fee.dto.UpdateFeeConcernRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/fees")
public class FeeConcernController {

    private final FeeConcernService feeConcernService;

    public FeeConcernController(FeeConcernService feeConcernService) {
        this.feeConcernService = feeConcernService;
    }

    @PostMapping("/student/concerns")
    public ResponseEntity<FeeConcernDto> submitStudentConcern(
            Authentication authentication,
            @RequestBody CreateFeeConcernRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(feeConcernService.submitStudentConcern(authentication, request));
    }

    @GetMapping("/student/concerns")
    public ResponseEntity<List<FeeConcernDto>> getStudentConcerns(Authentication authentication) {
        return ResponseEntity.ok(feeConcernService.getStudentConcerns(authentication));
    }

    @GetMapping("/teacher/concerns")
    public ResponseEntity<TeacherFeeConcernsResponse> getTeacherFeeConcerns(Authentication authentication) {
        return ResponseEntity.ok(feeConcernService.getTeacherFeeConcerns(authentication));
    }

    @GetMapping("/teacher/concerns/{concernId}")
    public ResponseEntity<FeeConcernDto> getTeacherFeeConcernById(
            Authentication authentication,
            @PathVariable Long concernId) {
        return ResponseEntity.ok(feeConcernService.getTeacherFeeConcernById(authentication, concernId));
    }

    @PutMapping("/teacher/concerns/{concernId}")
    public ResponseEntity<FeeConcernDto> updateTeacherFeeConcern(
            Authentication authentication,
            @PathVariable Long concernId,
            @RequestBody UpdateFeeConcernRequest request) {
        return ResponseEntity.ok(feeConcernService.updateTeacherFeeConcern(authentication, concernId, request));
    }
}
