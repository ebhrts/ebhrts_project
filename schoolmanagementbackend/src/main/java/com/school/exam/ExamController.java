
package com.school.exam;

import java.util.List;
import java.util.Map;

import com.school.exam.dto.ClassPerformanceAnalyticsDto;
import com.school.exam.dto.ExamPermissionDto;
import com.school.exam.dto.MeritListResponseDto;
import com.school.exam.dto.ReportCardDto;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/exams")
@CrossOrigin(origins = "http://localhost:5173")
public class ExamController {

    private final ExamService examService;

    public ExamController(ExamService examService) {
        this.examService = examService;
    }

    // EXAM PERMISSIONS FOR CURRENT USER
    @GetMapping("/permissions")
    public ResponseEntity<ExamPermissionDto> getExamPermissions(Authentication authentication) {
        return ResponseEntity.ok(examService.getExamPermissions(authentication));
    }

    // CREATE EXAM (Class Teacher Only for assigned class & section)
    @PostMapping
    public ResponseEntity<?> createExam(@RequestBody Exam exam, Authentication authentication) {
        try {
            examService.verifyClassTeacherAuthorization(authentication, exam.getClassName(), exam.getSection());
            Exam savedExam = examService.createExam(exam);
            return ResponseEntity.status(HttpStatus.CREATED).body(savedExam);
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("success", false, "message", e.getReason() != null ? e.getReason() : "Forbidden"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // GET ALL EXAMS (FILTERED BY CLASS TEACHER ASSIGNMENT)
    @GetMapping
    public ResponseEntity<List<Exam>> getAllExams(Authentication authentication) {
        return ResponseEntity.ok(examService.getExamsForUser(authentication));
    }

    // GET EXAM BY ID
    @GetMapping("/{id}")
    public ResponseEntity<?> getExamById(@PathVariable Long id, Authentication authentication) {
        try {
            Exam exam = examService.getExamById(id);
            examService.verifyClassTeacherAuthorization(authentication, exam.getClassName(), exam.getSection());
            return ResponseEntity.ok(exam);
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("success", false, "message", e.getReason() != null ? e.getReason() : "Forbidden"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        }
    }

    // GET EXAMS BY CLASS AND SECTION
    @GetMapping("/class")
    public ResponseEntity<?> getExamsByClass(
            @RequestParam String className,
            @RequestParam String section,
            Authentication authentication) {
        try {
            examService.verifyClassTeacherAuthorization(authentication, className, section);
            return ResponseEntity.ok(
                    examService.getExamsByClassAndSection(className, section));
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("success", false, "message", e.getReason() != null ? e.getReason() : "Forbidden"));
        }
    }

    // UPDATE EXAM (Class Teacher Only for assigned class & section)
    @PutMapping("/{id}")
    public ResponseEntity<?> updateExam(
            @PathVariable Long id,
            @RequestBody Exam exam,
            Authentication authentication) {
        try {
            Exam existing = examService.getExamById(id);
            examService.verifyClassTeacherAuthorization(authentication, existing.getClassName(), existing.getSection());
            examService.verifyClassTeacherAuthorization(authentication, exam.getClassName(), exam.getSection());
            return ResponseEntity.ok(
                    examService.updateExam(id, exam));
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("success", false, "message", e.getReason() != null ? e.getReason() : "Forbidden"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // DELETE EXAM (Class Teacher Only for assigned class & section)
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteExam(@PathVariable Long id, Authentication authentication) {
        try {
            Exam existing = examService.getExamById(id);
            examService.verifyClassTeacherAuthorization(authentication, existing.getClassName(), existing.getSection());
            examService.deleteExam(id);
            return ResponseEntity.ok("Exam deleted successfully");
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("success", false, "message", e.getReason() != null ? e.getReason() : "Forbidden"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        }
    }

    // ENTER STUDENT MARKS
    @PostMapping("/{examId}/marks")
    public ResponseEntity<?> saveMarks(
            @PathVariable Long examId,
            @RequestBody ExamMark mark,
            Authentication authentication) {
        try {
            Exam exam = examService.getExamById(examId);
            examService.verifyClassTeacherAuthorization(authentication, exam.getClassName(), exam.getSection());
            if (mark.getStudentId() != null) {
                examService.verifyStudentBelongsToTeacherClass(authentication, mark.getStudentId());
            }
            mark.setExamId(examId);
            ExamMark savedMark = examService.saveMarks(mark);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(savedMark);

        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("success", false, "message", e.getReason() != null ? e.getReason() : "Forbidden"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // GET ALL MARKS FOR AN EXAM
    @GetMapping("/{examId}/marks")
    public ResponseEntity<?> getMarksByExam(
            @PathVariable Long examId,
            Authentication authentication) {
        try {
            Exam exam = examService.getExamById(examId);
            examService.verifyClassTeacherAuthorization(authentication, exam.getClassName(), exam.getSection());
            return ResponseEntity.ok(
                    examService.getMarksByExam(examId));
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("success", false, "message", e.getReason() != null ? e.getReason() : "Forbidden"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        }
    }

    // GET MARKS OF A STUDENT
    @GetMapping("/student/{studentId}/marks")
    public ResponseEntity<?> getMarksByStudent(
            @PathVariable Long studentId,
            Authentication authentication) {
        try {
            return ResponseEntity.ok(
                    examService.getMarksByStudentForUser(studentId, authentication));
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("success", false, "message", e.getReason() != null ? e.getReason() : "Forbidden"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        }
    }

    // GET STUDENTS AND MARKS FOR AN EXAM
    @GetMapping("/{examId}/students")
    public ResponseEntity<?> getStudentsForExam(
            @PathVariable Long examId,
            Authentication authentication) {
        try {
            Exam exam = examService.getExamById(examId);
            examService.verifyClassTeacherAuthorization(authentication, exam.getClassName(), exam.getSection());
            return ResponseEntity.ok(examService.getStudentsForExam(examId));
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("success", false, "message", e.getReason() != null ? e.getReason() : "Forbidden"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        }
    }

    // BATCH SAVE/UPDATE MARKS FOR AN EXAM
    @PostMapping("/{examId}/marks/batch")
    public ResponseEntity<?> saveMarksBatch(
            @PathVariable Long examId,
            @RequestBody List<BatchMarkRequest> requests,
            Authentication authentication) {
        try {
            Exam exam = examService.getExamById(examId);
            examService.verifyClassTeacherAuthorization(authentication, exam.getClassName(), exam.getSection());
            if (requests != null) {
                for (BatchMarkRequest req : requests) {
                    if (req.getStudentId() != null) {
                        examService.verifyStudentBelongsToTeacherClass(authentication, req.getStudentId());
                    }
                }
            }
            return ResponseEntity.ok(examService.saveMarksBatch(examId, requests));
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("success", false, "message", e.getReason() != null ? e.getReason() : "Forbidden"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // GET AUTHENTICATED STUDENT RESULTS
    @GetMapping("/student")
    public ResponseEntity<List<StudentExamResultViewDto>> getMyResults(Authentication authentication) {
        String username = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(examService.getAuthenticatedStudentResults(username));
    }

    // GET ALL RESULTS (FILTERED BY CLASS TEACHER ASSIGNMENT)
    @GetMapping("/results")
    public ResponseEntity<List<StudentResult>> getAllResults(Authentication authentication) {
        return ResponseEntity.ok(examService.getResultsForUser(authentication));
    }

    // GET RESULTS FOR A STUDENT
    @GetMapping("/results/student/{studentId}")
    public ResponseEntity<?> getResultsByStudent(
            @PathVariable Long studentId,
            Authentication authentication) {
        try {
            return ResponseEntity.ok(
                    examService.getResultsByStudentForUser(studentId, authentication));
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("success", false, "message", e.getReason() != null ? e.getReason() : "Forbidden"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        }
    }

    // GET RESULT FOR A PARTICULAR EXAM AND STUDENT
    @GetMapping("/{examId}/results/student/{studentId}")
    public ResponseEntity<?> getStudentExamResult(
            @PathVariable Long examId,
            @PathVariable Long studentId,
            Authentication authentication) {
        try {
            Exam exam = examService.getExamById(examId);
            examService.verifyClassTeacherAuthorization(authentication, exam.getClassName(), exam.getSection());
            return ResponseEntity.ok(
                    examService.getStudentExamResult(examId, studentId));
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("success", false, "message", e.getReason() != null ? e.getReason() : "Forbidden"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        }
    }

    // CALCULATE AND SAVE OVERALL STUDENT RESULT
    @PostMapping("/{examId}/results/student/{studentId}/calculate")
    public ResponseEntity<?> calculateStudentResult(
            @PathVariable Long examId,
            @PathVariable Long studentId,
            Authentication authentication) {
        try {
            Exam exam = examService.getExamById(examId);
            examService.verifyClassTeacherAuthorization(authentication, exam.getClassName(), exam.getSection());
            examService.verifyStudentBelongsToTeacherClass(authentication, studentId);
            StudentResult result =
                    examService.calculateStudentResult(examId, studentId);

            return ResponseEntity.ok(result);

        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("success", false, "message", e.getReason() != null ? e.getReason() : "Forbidden"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // CLASS PERFORMANCE ANALYTICS (TEACHER / ADMIN)
    @GetMapping("/analytics")
    public ResponseEntity<?> getClassPerformanceAnalytics(
            @RequestParam String examName,
            @RequestParam String className,
            @RequestParam String section,
            Authentication authentication) {
        try {
            examService.verifyClassTeacherAuthorization(authentication, className, section);
            ClassPerformanceAnalyticsDto dto =
                    examService.getClassPerformanceAnalytics(examName, className, section);
            return ResponseEntity.ok(dto);
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("success", false, "message", e.getReason() != null ? e.getReason() : "Forbidden"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", e.getMessage()));
        }
    }

    // MERIT LIST & RANKING (TEACHER / ADMIN)
    @GetMapping("/merit-list")
    public ResponseEntity<?> getMeritList(
            @RequestParam String examName,
            @RequestParam String className,
            @RequestParam String section,
            Authentication authentication) {
        try {
            examService.verifyClassTeacherAuthorization(authentication, className, section);
            MeritListResponseDto dto = examService.getMeritList(examName, className, section);
            return ResponseEntity.ok(dto);
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("success", false, "message", e.getReason() != null ? e.getReason() : "Forbidden"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", e.getMessage()));
        }
    }

    // TEACHER REPORT CARD DATA (TEACHER / ADMIN)
    @GetMapping("/report-card")
    public ResponseEntity<?> getTeacherReportCard(
            @RequestParam String examName,
            @RequestParam String className,
            @RequestParam String section,
            @RequestParam Long studentId,
            Authentication authentication) {
        try {
            examService.verifyClassTeacherAuthorization(authentication, className, section);
            ReportCardDto dto = examService.getTeacherReportCard(examName, className, section, studentId);
            return ResponseEntity.ok(dto);
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("success", false, "message", e.getReason() != null ? e.getReason() : "Forbidden"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", e.getMessage()));
        }
    }

    // STUDENT DIGITAL MARKSHEET DATA (AUTHENTICATED STUDENT ONLY)
    @GetMapping("/student/marksheet")
    public ResponseEntity<?> getStudentMarksheet(
            @RequestParam String examName,
            Authentication authentication) {
        try {
            String username = authentication != null ? authentication.getName() : null;
            ReportCardDto dto = examService.getStudentMarksheet(username, examName);
            return ResponseEntity.ok(dto);
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("success", false, "message", e.getReason() != null ? e.getReason() : "Not found"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", e.getMessage()));
        }
    }
}
