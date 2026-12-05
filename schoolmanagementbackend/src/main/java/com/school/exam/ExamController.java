
package com.school.exam;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/exams")
@CrossOrigin(origins = "http://localhost:5173")
public class ExamController {

    private final ExamService examService;

    public ExamController(ExamService examService) {
        this.examService = examService;
    }

    // CREATE EXAM
    @PostMapping
    public ResponseEntity<?> createExam(@RequestBody Exam exam) {
        try {
            Exam savedExam = examService.createExam(exam);
            return ResponseEntity.status(HttpStatus.CREATED).body(savedExam);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // GET ALL EXAMS
    @GetMapping
    public ResponseEntity<List<Exam>> getAllExams() {
        return ResponseEntity.ok(examService.getAllExams());
    }

    // GET EXAM BY ID
    @GetMapping("/{id}")
    public ResponseEntity<?> getExamById(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(examService.getExamById(id));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        }
    }

    // GET EXAMS BY CLASS AND SECTION
    @GetMapping("/class")
    public ResponseEntity<List<Exam>> getExamsByClass(
            @RequestParam String className,
            @RequestParam String section) {

        return ResponseEntity.ok(
                examService.getExamsByClassAndSection(className, section));
    }

    // UPDATE EXAM
    @PutMapping("/{id}")
    public ResponseEntity<?> updateExam(
            @PathVariable Long id,
            @RequestBody Exam exam) {
        try {
            return ResponseEntity.ok(
                    examService.updateExam(id, exam));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // DELETE EXAM
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteExam(@PathVariable Long id) {
        try {
            examService.deleteExam(id);
            return ResponseEntity.ok("Exam deleted successfully");
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        }
    }

    // ENTER STUDENT MARKS
    @PostMapping("/{examId}/marks")
    public ResponseEntity<?> saveMarks(
            @PathVariable Long examId,
            @RequestBody ExamMark mark) {
        try {
            mark.setExamId(examId);
            ExamMark savedMark = examService.saveMarks(mark);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(savedMark);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // GET ALL MARKS FOR AN EXAM
    @GetMapping("/{examId}/marks")
    public ResponseEntity<?> getMarksByExam(
            @PathVariable Long examId) {
        try {
            return ResponseEntity.ok(
                    examService.getMarksByExam(examId));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        }
    }

    // GET MARKS OF A STUDENT
    @GetMapping("/student/{studentId}/marks")
    public ResponseEntity<List<ExamMark>> getMarksByStudent(
            @PathVariable Long studentId) {

        return ResponseEntity.ok(
                examService.getMarksByStudent(studentId));
    }

    // GET STUDENTS AND MARKS FOR AN EXAM
    @GetMapping("/{examId}/students")
    public ResponseEntity<?> getStudentsForExam(@PathVariable Long examId) {
        try {
            return ResponseEntity.ok(examService.getStudentsForExam(examId));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        }
    }

    // BATCH SAVE/UPDATE MARKS FOR AN EXAM
    @PostMapping("/{examId}/marks/batch")
    public ResponseEntity<?> saveMarksBatch(
            @PathVariable Long examId,
            @RequestBody List<BatchMarkRequest> requests) {
        try {
            return ResponseEntity.ok(examService.saveMarksBatch(examId, requests));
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

    // GET ALL RESULTS
    @GetMapping("/results")
    public ResponseEntity<List<StudentResult>> getAllResults() {
        return ResponseEntity.ok(examService.getAllResults());
    }

    // GET RESULTS FOR A STUDENT
    @GetMapping("/results/student/{studentId}")
    public ResponseEntity<List<StudentResult>> getResultsByStudent(
            @PathVariable Long studentId) {

        return ResponseEntity.ok(
                examService.getResultsByStudent(studentId));
    }

    // GET RESULT FOR A PARTICULAR EXAM AND STUDENT
    @GetMapping("/{examId}/results/student/{studentId}")
    public ResponseEntity<?> getStudentExamResult(
            @PathVariable Long examId,
            @PathVariable Long studentId) {
        try {
            return ResponseEntity.ok(
                    examService.getStudentExamResult(examId, studentId));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        }
    }

    // CALCULATE AND SAVE OVERALL STUDENT RESULT
    @PostMapping("/{examId}/results/student/{studentId}/calculate")
    public ResponseEntity<?> calculateStudentResult(
            @PathVariable Long examId,
            @PathVariable Long studentId) {
        try {
            StudentResult result =
                    examService.calculateStudentResult(examId, studentId);

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
