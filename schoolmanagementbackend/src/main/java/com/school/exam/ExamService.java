	
	package com.school.exam;
	
	import java.math.BigDecimal;
	import java.math.RoundingMode;
	import java.util.List;
	
	import org.springframework.stereotype.Service;
	import org.springframework.transaction.annotation.Transactional;
	
	@Service
	public class ExamService {
	
	    private final ExamRepository examRepository;
	    private final ExamMarkRepository examMarkRepository;
	    private final StudentResultRepository studentResultRepository;
	
	    public ExamService(
	            ExamRepository examRepository,
	            ExamMarkRepository examMarkRepository,
	            StudentResultRepository studentResultRepository) {
	
	        this.examRepository = examRepository;
	        this.examMarkRepository = examMarkRepository;
	        this.studentResultRepository = studentResultRepository;
	    }
	
	    // CREATE EXAM
	    public Exam createExam(Exam exam) {
	
	        if (exam.getName() == null || exam.getName().isBlank()) {
	            throw new IllegalArgumentException("Exam name is required");
	        }
	
	        if (exam.getExamDate() == null) {
	            throw new IllegalArgumentException("Exam date is required");
	        }
	
	        if (exam.getTotalMarks() == null || exam.getTotalMarks() <= 0) {
	            throw new IllegalArgumentException(
	                    "Total marks must be greater than zero");
	        }
	
	        if (exam.getDuration() == null || exam.getDuration() <= 0) {
	            throw new IllegalArgumentException(
	                    "Duration must be greater than zero");
	        }
	
	        if (exam.getStatus() == null) {
	            exam.setStatus("UPCOMING");
	        }
	
	        return examRepository.save(exam);
	    }
	
	    // GET ALL EXAMS
	    public List<Exam> getAllExams() {
	        return examRepository.findAll();
	    }
	
	    // GET EXAM BY ID
	    public Exam getExamById(Long id) {
	
	        return examRepository.findById(id)
	                .orElseThrow(() ->
	                        new IllegalArgumentException(
	                                "Exam not found with ID: " + id));
	    }
	
	    // GET EXAMS BY CLASS AND SECTION
	    public List<Exam> getExamsByClassAndSection(
	            String className, String section) {
	
	        return examRepository.findByClassNameAndSection(
	                className, section);
	    }
	
	    // UPDATE EXAM
	    public Exam updateExam(Long id, Exam updatedExam) {
	
	        Exam existingExam = getExamById(id);
	
	        existingExam.setName(updatedExam.getName());
	        existingExam.setClassName(updatedExam.getClassName());
	        existingExam.setSection(updatedExam.getSection());
	        existingExam.setSubject(updatedExam.getSubject());
	        existingExam.setExamDate(updatedExam.getExamDate());
	        existingExam.setTotalMarks(updatedExam.getTotalMarks());
	        existingExam.setDuration(updatedExam.getDuration());
	        existingExam.setStatus(updatedExam.getStatus());
	
	        return examRepository.save(existingExam);
	    }
	
	    // DELETE EXAM
	    @Transactional
	    public void deleteExam(Long id) {
	
	        Exam exam = getExamById(id);
	        examRepository.delete(exam);
	    }
	
	    // GET MARKS FOR AN EXAM
	    public List<ExamMark> getMarksByExam(Long examId) {
	
	        getExamById(examId);
	        return examMarkRepository.findByExamId(examId);
	    }
	
	    // GET MARKS FOR A STUDENT
	    public List<ExamMark> getMarksByStudent(Long studentId) {
	
	        return examMarkRepository.findByStudentId(studentId);
	    }
	
	    // AUTOMATIC GRADE CALCULATION
	    private String calculateGrade(BigDecimal percentage) {
	
	        if (percentage.compareTo(BigDecimal.valueOf(90)) >= 0) {
	            return "A+";
	        } else if (percentage.compareTo(BigDecimal.valueOf(80)) >= 0) {
	            return "A";
	        } else if (percentage.compareTo(BigDecimal.valueOf(70)) >= 0) {
	            return "B";
	        } else if (percentage.compareTo(BigDecimal.valueOf(60)) >= 0) {
	            return "C";
	        } else if (percentage.compareTo(BigDecimal.valueOf(50)) >= 0) {
	            return "D";
	        } else if (percentage.compareTo(BigDecimal.valueOf(35)) >= 0) {
	            return "E";
	        } else {
	            return "F";
	        }
	    }
	
	    // ENTER STUDENT MARKS
	    @Transactional
	    public ExamMark saveMarks(ExamMark mark) {
	
	        getExamById(mark.getExamId());
	
	        if (mark.getStudentId() == null) {
	            throw new IllegalArgumentException("Student ID is required");
	        }
	
	        if (mark.getSubjectId() == null) {
	            throw new IllegalArgumentException("Subject ID is required");
	        }
	
	        if (mark.getMarksObtained() == null ||
	                mark.getTotalMarks() == null ||
	                mark.getTotalMarks() <= 0) {
	
	            throw new IllegalArgumentException("Valid marks are required");
	        }
	
	        BigDecimal totalMarks =
	                BigDecimal.valueOf(mark.getTotalMarks());
	
	        if (mark.getMarksObtained().compareTo(BigDecimal.ZERO) < 0 ||
	                mark.getMarksObtained().compareTo(totalMarks) > 0) {
	
	            throw new IllegalArgumentException(
	                    "Obtained marks must be between zero and total marks");
	        }
	
	        // CALCULATE PERCENTAGE
	        BigDecimal percentage = mark.getMarksObtained()
	                .multiply(BigDecimal.valueOf(100))
	                .divide(totalMarks, 2, RoundingMode.HALF_UP);
	
	        mark.setPercentage(percentage);
	
	        // CALCULATE GRADE AUTOMATICALLY
	        mark.setGrade(calculateGrade(percentage));
	
	        // CHECK WHETHER MARKS ALREADY EXIST
	        ExamMark existingMark = examMarkRepository
	                .findByExamIdAndStudentIdAndSubjectId(
	                        mark.getExamId(),
	                        mark.getStudentId(),
	                        mark.getSubjectId())
	                .orElse(null);
	
	        // UPDATE EXISTING MARKS
	        if (existingMark != null) {
	
	            existingMark.setMarksObtained(mark.getMarksObtained());
	            existingMark.setTotalMarks(mark.getTotalMarks());
	            existingMark.setPercentage(percentage);
	            existingMark.setGrade(calculateGrade(percentage));
	            existingMark.setRemarks(mark.getRemarks());
	
	            return examMarkRepository.save(existingMark);
	        }
	
	        // SAVE NEW MARKS
	        return examMarkRepository.save(mark);
	    }
	
	    // CALCULATE OVERALL RESULT
	    @Transactional
	    public StudentResult calculateStudentResult(
	            Long examId, Long studentId) {
	
	        getExamById(examId);
	
	        List<ExamMark> marks =
	                examMarkRepository.findByExamIdAndStudentId(
	                        examId, studentId);
	
	        if (marks == null || marks.isEmpty()) {
	            throw new IllegalArgumentException(
	                    "No marks found for this student in this exam");
	        }
	
	        BigDecimal totalObtained = BigDecimal.ZERO;
	        BigDecimal totalMaximum = BigDecimal.ZERO;
	
	        for (ExamMark mark : marks) {
	
	            totalObtained = totalObtained.add(
	                    mark.getMarksObtained());
	
	            totalMaximum = totalMaximum.add(
	                    BigDecimal.valueOf(mark.getTotalMarks()));
	        }
	
	        if (totalMaximum.compareTo(BigDecimal.ZERO) <= 0) {
	            throw new IllegalArgumentException(
	                    "Total maximum marks must be greater than zero");
	        }

	        BigDecimal percentage = totalObtained
	                .multiply(BigDecimal.valueOf(100))
	                .divide(totalMaximum, 2, RoundingMode.HALF_UP);
	
	        String overallGrade = calculateGrade(percentage);
	
	        String resultStatus =
	                percentage.compareTo(BigDecimal.valueOf(35)) >= 0
	                        ? "PASS"
	                        : "FAIL";
	
	        // CHECK EXISTING RESULT
	        StudentResult result = studentResultRepository
	                .findByExamIdAndStudentId(examId, studentId)
	                .orElse(new StudentResult());
	
	        result.setExamId(examId);
	        result.setStudentId(studentId);
	        result.setTotalMarksObtained(totalObtained);
	        result.setTotalMaxMarks(totalMaximum);
	        result.setPercentage(percentage);
	        result.setOverallGrade(overallGrade);
	        result.setResultStatus(resultStatus);
	
	        return studentResultRepository.save(result);
	    }
	
	    // GET ALL RESULTS
	    public List<StudentResult> getAllResults() {
	
	        return studentResultRepository.findAll();
	    }
	
	    // GET RESULTS BY STUDENT
	    public List<StudentResult> getResultsByStudent(Long studentId) {
	
	        return studentResultRepository.findByStudentId(studentId);
	    }
	
	    // GET RESULT BY EXAM AND STUDENT
	    public StudentResult getStudentExamResult(
	            Long examId, Long studentId) {
	
	        return studentResultRepository
	                .findByExamIdAndStudentId(examId, studentId)
	                .orElseThrow(() ->
	                        new IllegalArgumentException("Result not found"));
	    }
	}
