package com.school.timetable;

import com.school.timetable.dto.AbsentAllocateTeacherRequest;
import com.school.timetable.dto.AbsentCoverageResponse;
import com.school.timetable.dto.AbsentReplaceWithFreeRequest;
import com.school.timetable.dto.AbsentReplacementResultDto;
import com.school.timetable.dto.AvailableTeachersResponse;
import com.school.timetable.dto.ClassTimetableResponse;
import com.school.timetable.dto.GenerateTimetableRequest;
import com.school.timetable.dto.SubstituteRequest;
import com.school.timetable.dto.SwapPeriodsRequest;
import com.school.timetable.dto.TeacherScheduleResponse;
import com.school.timetable.dto.TimetableMetadataResponse;
import com.school.timetable.dto.TimetablePeriodDto;
import com.school.timetable.dto.UpdatePeriodRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/timetable")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174"})
public class TimetableController {

    private final TimetableService timetableService;

    public TimetableController(TimetableService timetableService) {
        this.timetableService = timetableService;
    }

    @GetMapping("/metadata")
    public ResponseEntity<TimetableMetadataResponse> getMetadata() {
        return ResponseEntity.ok(timetableService.getMetadata());
    }

    @GetMapping("/class/{className}")
    public ResponseEntity<ClassTimetableResponse> getClassTimetable(@PathVariable String className) {
        return ResponseEntity.ok(timetableService.getClassTimetable(className));
    }

    @GetMapping("/classes")
    public ResponseEntity<List<ClassTimetableResponse>> getAllClassTimetables() {
        return ResponseEntity.ok(timetableService.getAllClassTimetables());
    }

    @PostMapping("/generate")
    public ResponseEntity<List<ClassTimetableResponse>> generateTimetable(
            @Valid @RequestBody(required = false) GenerateTimetableRequest request) {
        return ResponseEntity.ok(timetableService.generateTimetable(request));
    }

    @GetMapping("/teacher/{teacherName}")
    public ResponseEntity<TeacherScheduleResponse> getTeacherSchedule(@PathVariable String teacherName) {
        return ResponseEntity.ok(timetableService.getTeacherSchedule(teacherName));
    }

    @GetMapping("/teachers/available")
    public ResponseEntity<AvailableTeachersResponse> getAvailableTeachers(
            @RequestParam String className,
            @RequestParam String dayOfWeek,
            @RequestParam Integer periodNumber) {
        return ResponseEntity.ok(
                timetableService.getAvailableTeachers(className, dayOfWeek, periodNumber)
        );
    }

    @PutMapping("/period")
    public ResponseEntity<ClassTimetableResponse> updatePeriod(
            @Valid @RequestBody UpdatePeriodRequest request) {
        return ResponseEntity.ok(timetableService.updatePeriod(request));
    }

    @DeleteMapping("/period")
    public ResponseEntity<ClassTimetableResponse> deletePeriod(
            @RequestParam String className,
            @RequestParam String dayOfWeek,
            @RequestParam Integer periodNumber) {
        return ResponseEntity.ok(
                timetableService.deletePeriod(className, dayOfWeek, periodNumber)
        );
    }

    @PostMapping("/swap")
    public ResponseEntity<ClassTimetableResponse> swapPeriods(
            @Valid @RequestBody SwapPeriodsRequest request) {
        return ResponseEntity.ok(timetableService.swapPeriods(request));
    }

    @PostMapping("/class/{className}/reset")
    public ResponseEntity<ClassTimetableResponse> resetClassTimetable(@PathVariable String className) {
        return ResponseEntity.ok(timetableService.resetClassTimetable(className));
    }

    @DeleteMapping("/class/{className}")
    public ResponseEntity<ClassTimetableResponse> deleteAndResetClassTimetable(
            @PathVariable String className) {
        return ResponseEntity.ok(timetableService.resetClassTimetable(className));
    }

    @PostMapping("/substitute")
    public ResponseEntity<TimetablePeriodDto> assignSubstitute(
            @Valid @RequestBody SubstituteRequest request) {
        return ResponseEntity.ok(timetableService.assignSubstitute(request));
    }

    @DeleteMapping("/substitute")
    public ResponseEntity<TimetablePeriodDto> resetSubstitute(
            @RequestParam String className,
            @RequestParam String dayOfWeek,
            @RequestParam Integer periodNumber) {
        return ResponseEntity.ok(
                timetableService.resetSubstitute(className, dayOfWeek, periodNumber)
        );
    }

    @GetMapping("/absent-coverage")
    public ResponseEntity<AbsentCoverageResponse> getAbsentCoverage(
            @RequestParam String teacherName,
            @RequestParam(required = false, defaultValue = "ALL") String dayOfWeek) {
        return ResponseEntity.ok(timetableService.getAbsentCoverage(teacherName, dayOfWeek));
    }

    @PostMapping("/absent/replace-with-free")
    public ResponseEntity<AbsentReplacementResultDto> replaceAbsentWithFree(
            @Valid @RequestBody AbsentReplaceWithFreeRequest request) {
        return ResponseEntity.ok(timetableService.replaceAbsentWithFree(request));
    }

    @PostMapping("/absent/allocate-teacher")
    public ResponseEntity<AbsentReplacementResultDto> allocateTeacherForAbsent(
            @Valid @RequestBody AbsentAllocateTeacherRequest request) {
        return ResponseEntity.ok(timetableService.allocateTeacherForAbsent(request));
    }

    @PostMapping("/absent/restore")
    public ResponseEntity<AbsentReplacementResultDto> restoreAbsentTeacher(
            @RequestParam String teacherName,
            @RequestParam(required = false, defaultValue = "ALL") String dayOfWeek) {
        return ResponseEntity.ok(timetableService.restoreAbsentTeacher(teacherName, dayOfWeek));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleBadRequest(IllegalArgumentException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("success", false, "message", ex.getMessage()));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, Object>> handleConflict(IllegalStateException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("success", false, "message", ex.getMessage()));
    }
}
