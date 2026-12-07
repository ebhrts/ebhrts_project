package com.school.exam;

import com.school.admission.Admission;
import com.school.admission.AdmissionRepository;
import com.school.auth.User;
import com.school.auth.UserRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ExamService {

    private static final long DEFAULT_SUBJECT_ID = 1L;

    private final ExamRepository examRepository;
    private final ExamMarkRepository examMarkRepository;
    private final StudentResultRepository studentResultRepository;
    private final AdmissionRepository admissionRepository;
    private final UserRepository userRepository;
    private final JdbcTemplate jdbcTemplate;

    public ExamService(
            ExamRepository examRepository,
            ExamMarkRepository examMarkRepository,
            StudentResultRepository studentResultRepository,
            AdmissionRepository admissionRepository,
            UserRepository userRepository,
            JdbcTemplate jdbcTemplate) {

        this.examRepository = examRepository;
        this.examMarkRepository = examMarkRepository;
        this.studentResultRepository = studentResultRepository;
        this.admissionRepository = admissionRepository;
        this.userRepository = userRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    // CREATE EXAM
    public Exam createExam(Exam exam) {

        if (exam.getName() == null || exam.getName().isBlank()) {
            throw new IllegalArgumentException("Exam name is required");
        }

        if (exam.getClassName() == null || exam.getClassName().isBlank()) {
            throw new IllegalArgumentException("Class name is required");
        }

        if (exam.getSection() == null || exam.getSection().isBlank()) {
            throw new IllegalArgumentException("Section is required");
        }

        if (exam.getSubject() == null || exam.getSubject().isBlank()) {
            throw new IllegalArgumentException("Subject is required");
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

        if (exam.getStatus() == null || exam.getStatus().isBlank()) {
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

        if (updatedExam.getName() == null || updatedExam.getName().isBlank()) {
            throw new IllegalArgumentException("Exam name is required");
        }
        if (updatedExam.getClassName() == null || updatedExam.getClassName().isBlank()) {
            throw new IllegalArgumentException("Class name is required");
        }
        if (updatedExam.getSection() == null || updatedExam.getSection().isBlank()) {
            throw new IllegalArgumentException("Section is required");
        }
        if (updatedExam.getSubject() == null || updatedExam.getSubject().isBlank()) {
            throw new IllegalArgumentException("Subject is required");
        }
        if (updatedExam.getExamDate() == null) {
            throw new IllegalArgumentException("Exam date is required");
        }
        if (updatedExam.getTotalMarks() == null || updatedExam.getTotalMarks() <= 0) {
            throw new IllegalArgumentException("Total marks must be greater than zero");
        }
        if (updatedExam.getDuration() == null || updatedExam.getDuration() <= 0) {
            throw new IllegalArgumentException("Duration must be greater than zero");
        }

        existingExam.setName(updatedExam.getName());
        existingExam.setClassName(updatedExam.getClassName());
        existingExam.setSection(updatedExam.getSection());
        existingExam.setSubject(updatedExam.getSubject());
        existingExam.setExamDate(updatedExam.getExamDate());
        existingExam.setTotalMarks(updatedExam.getTotalMarks());
        existingExam.setDuration(updatedExam.getDuration());
        if (updatedExam.getStatus() != null && !updatedExam.getStatus().isBlank()) {
            existingExam.setStatus(updatedExam.getStatus());
        }

        return examRepository.save(existingExam);
    }

    // DELETE EXAM
    @Transactional
    public void deleteExam(Long id) {

        Exam exam = getExamById(id);
        examRepository.delete(exam);
    }

    private Set<String> getStudentTableColumns() {
        List<String> cols = jdbcTemplate.queryForList(
                "SELECT column_name FROM information_schema.columns " +
                "WHERE table_schema = current_schema() AND table_name = 'students'",
                String.class
        );
        return cols.stream()
                .map(String::toLowerCase)
                .collect(Collectors.toCollection(HashSet::new));
    }

    private List<Map<String, Object>> fetchAllStudentRows() {
        return jdbcTemplate.queryForList("SELECT * FROM students ORDER BY id");
    }

    private boolean studentExistsById(Long studentId) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM students WHERE id = ?",
                Integer.class,
                studentId
        );
        return count != null && count > 0;
    }

    private void insertStudentRow(Set<String> cols, Map<String, Object> values) {
        List<String> insertCols = new ArrayList<>();
        List<Object> insertVals = new ArrayList<>();
        for (Map.Entry<String, Object> entry : values.entrySet()) {
            if (cols.contains(entry.getKey()) && entry.getValue() != null) {
                insertCols.add(entry.getKey());
                insertVals.add(entry.getValue());
            }
        }
        if (insertCols.isEmpty()) {
            return;
        }
        String colList = insertCols.stream()
                .map(c -> "class".equalsIgnoreCase(c) ? "\"class\"" : c)
                .collect(Collectors.joining(", "));
        String placeholders = insertCols.stream().map(c -> "?").collect(Collectors.joining(", "));
        String sql = "INSERT INTO students (" + colList + ") VALUES (" + placeholders + ")";
        jdbcTemplate.update(sql, insertVals.toArray());
    }

    // SYNC ADMITTED STUDENTS AND STUDENT USERS INTO STUDENTS TABLE
    @Transactional
    public void ensureStudentsSynced() {
        Set<String> cols = getStudentTableColumns();
        if (cols.isEmpty()) {
            return;
        }

        List<Map<String, Object>> existingRows = fetchAllStudentRows();
        Set<Long> existingAdmissionIds = new HashSet<>();
        Set<Long> existingUserIds = new HashSet<>();
        Set<String> existingCardNumbers = new HashSet<>();

        for (Map<String, Object> row : existingRows) {
            if (row.get("admission_id") instanceof Number n) {
                existingAdmissionIds.add(n.longValue());
            }
            if (row.get("user_id") instanceof Number n) {
                existingUserIds.add(n.longValue());
            }
            if (row.get("id_card_number") != null) {
                existingCardNumbers.add(String.valueOf(row.get("id_card_number")));
            }
            if (row.get("admission_number") != null) {
                existingCardNumbers.add(String.valueOf(row.get("admission_number")));
            }
        }

        List<Admission> admissions = admissionRepository.findAll();
        Map<Long, String> existingClassByAdmissionId = new HashMap<>();
        Map<String, String> existingClassByCard = new HashMap<>();
        for (Map<String, Object> row : existingRows) {
            String rowClass = firstNonBlank(row.get("class_name"), row.get("class"));
            if (row.get("admission_id") instanceof Number n) {
                existingClassByAdmissionId.put(n.longValue(), rowClass);
            }
            String card = firstNonBlank(row.get("id_card_number"), row.get("admission_number"));
            if (!card.isEmpty()) {
                existingClassByCard.put(card, rowClass);
            }
        }

        for (Admission admission : admissions) {
            String cardNo = admission.getIdCardNumber();
            boolean alreadyExists = existingAdmissionIds.contains(admission.getId())
                    || (cardNo != null && !cardNo.isBlank() && existingCardNumbers.contains(cardNo));
            if (alreadyExists) {
                String admClass = admission.getStudentClass();
                if (admClass != null && !admClass.isBlank()) {
                    String currentClass = existingClassByAdmissionId.getOrDefault(
                            admission.getId(),
                            cardNo != null ? existingClassByCard.getOrDefault(cardNo, "") : ""
                    );
                    if (currentClass.isBlank()) {
                        if (cols.contains("class")) {
                            jdbcTemplate.update(
                                    "UPDATE students SET \"class\" = ? WHERE admission_id = ? OR id_card_number = ?",
                                    admClass, admission.getId(), cardNo
                            );
                        }
                        if (cols.contains("class_name")) {
                            jdbcTemplate.update(
                                    "UPDATE students SET class_name = ? WHERE admission_id = ? OR id_card_number = ?",
                                    admClass, admission.getId(), cardNo
                            );
                        }
                    }
                }
                continue;
            }

            Map<String, Object> values = new HashMap<>();
            String admNo = (cardNo != null && !cardNo.isBlank()) ? cardNo : "ADM-" + admission.getId();
            values.put("admission_number", admNo);
            values.put("id_card_number", cardNo);
            values.put("roll_number", cardNo);
            values.put("first_name", admission.getFirstName());
            values.put("last_name", admission.getLastName());
            values.put("class", admission.getStudentClass());
            values.put("class_name", admission.getStudentClass());
            values.put("date_of_birth", admission.getDateOfBirth() != null ? Date.valueOf(admission.getDateOfBirth()) : null);
            values.put("gender", admission.getGender());
            values.put("phone", admission.getPhoneNumber());
            values.put("phone_number", admission.getPhoneNumber());
            values.put("address", admission.getAddress());
            values.put("father_name", admission.getFatherName());
            values.put("mother_name", admission.getMotherName());
            values.put("admission_id", admission.getId());
            if (cardNo != null && !cardNo.isBlank()) {
                userRepository.findByUsername(cardNo)
                        .ifPresent(user -> values.put("user_id", user.getId()));
            }
            insertStudentRow(cols, values);
            existingAdmissionIds.add(admission.getId());
            if (cardNo != null && !cardNo.isBlank()) {
                existingCardNumbers.add(cardNo);
            }
        }

        List<User> allUsers = userRepository.findAll();
        for (User user : allUsers) {
            if (!"STUDENT".equalsIgnoreCase(user.getRole())) {
                continue;
            }
            boolean alreadyExists = existingUserIds.contains(user.getId())
                    || existingCardNumbers.contains(user.getUsername());
            if (alreadyExists) {
                continue;
            }

            Map<String, Object> values = new HashMap<>();
            values.put("user_id", user.getId());
            values.put("admission_number", user.getUsername());
            values.put("id_card_number", user.getUsername());
            values.put("roll_number", user.getUsername());
            String fullName = user.getFullName() != null ? user.getFullName().trim() : user.getUsername();
            int spaceIdx = fullName.indexOf(' ');
            if (spaceIdx > 0) {
                values.put("first_name", fullName.substring(0, spaceIdx));
                values.put("last_name", fullName.substring(spaceIdx + 1).trim());
            } else {
                values.put("first_name", fullName);
                values.put("last_name", "");
            }
            values.put("phone", user.getPhone());
            values.put("phone_number", user.getPhone());
            insertStudentRow(cols, values);
            existingUserIds.add(user.getId());
            existingCardNumbers.add(user.getUsername());
        }
    }

    // GET STUDENTS AND EXISTING MARKS FOR AN EXAM
    @Transactional
    public List<ExamStudentMarkDto> getStudentsForExam(Long examId) {
        Exam exam = getExamById(examId);
        ensureStudentsSynced();

        List<Map<String, Object>> studentRows = fetchAllStudentRows();
        studentRows.sort(Comparator.comparingLong(r -> ((Number) r.get("id")).longValue()));

        Map<Long, ExamMark> marksByStudent = examMarkRepository.findByExamId(examId)
                .stream()
                .collect(Collectors.toMap(
                        ExamMark::getStudentId,
                        m -> m,
                        (first, second) -> second
                ));

        String targetClass = normalizeClassName(exam.getClassName());
        List<ExamStudentMarkDto> result = new ArrayList<>();
        for (Map<String, Object> row : studentRows) {
            Long studentId = ((Number) row.get("id")).longValue();
            String rowClass = firstNonBlank(row.get("class_name"), row.get("class"));
            String rowSection = firstNonBlank(row.get("section"));

            if (rowClass.isEmpty() || !normalizeClassName(rowClass).equals(targetClass)) {
                continue;
            }
            if (!rowSection.isEmpty() && !rowSection.equalsIgnoreCase(exam.getSection())) {
                continue;
            }

            ExamStudentMarkDto dto = new ExamStudentMarkDto();
            dto.setStudentId(studentId);

            String roll = firstNonBlank(
                    row.get("roll_number"),
                    row.get("id_card_number"),
                    row.get("admission_number"),
                    String.valueOf(studentId)
            );
            dto.setRollNumber(roll);

            String firstName = row.get("first_name") != null ? String.valueOf(row.get("first_name")) : "";
            String lastName = row.get("last_name") != null ? String.valueOf(row.get("last_name")) : "";
            String fullName = (firstName + " " + lastName).trim();
            if (fullName.isEmpty() && row.get("full_name") != null) {
                fullName = String.valueOf(row.get("full_name"));
            }
            dto.setStudentName(fullName.isEmpty() ? "Student #" + studentId : fullName);
            dto.setClassName(!rowClass.isEmpty() ? rowClass : exam.getClassName());
            dto.setSection(!rowSection.isEmpty() ? rowSection : exam.getSection());
            dto.setTotalMarks(exam.getTotalMarks());

            ExamMark existingMark = marksByStudent.get(studentId);
            if (existingMark != null) {
                dto.setMarksObtained(existingMark.getMarksObtained());
                dto.setPercentage(existingMark.getPercentage());
                dto.setGrade(existingMark.getGrade());
                dto.setRemarks(existingMark.getRemarks());
            }

            result.add(dto);
        }

        return result;
    }

    private String normalizeClassName(String value) {
        if (value == null) {
            return "";
        }
        String normalized = value.trim().toLowerCase()
                .replaceAll("^(class|grade)\\s*", "")
                .replaceAll("(\\d+)(st|nd|rd|th)\\b", "$1")
                .trim();
        return normalized;
    }

    private String firstNonBlank(Object... candidates) {
        for (Object candidate : candidates) {
            if (candidate != null) {
                String s = String.valueOf(candidate).trim();
                if (!s.isEmpty() && !"null".equalsIgnoreCase(s)) {
                    return s;
                }
            }
        }
        return "";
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

        Exam exam = getExamById(mark.getExamId());

        if (mark.getStudentId() == null) {
            throw new IllegalArgumentException("Student ID is required");
        }

        if (!studentExistsById(mark.getStudentId())) {
            throw new IllegalArgumentException("Student not found with ID: " + mark.getStudentId());
        }

        if (mark.getSubjectId() == null) {
            mark.setSubjectId(DEFAULT_SUBJECT_ID);
        }

        if (mark.getTotalMarks() == null || mark.getTotalMarks() <= 0) {
            mark.setTotalMarks(exam.getTotalMarks());
        }

        if (mark.getMarksObtained() == null) {
            throw new IllegalArgumentException("Obtained marks are required");
        }

        BigDecimal totalMarks = BigDecimal.valueOf(mark.getTotalMarks());

        if (mark.getMarksObtained().compareTo(BigDecimal.ZERO) < 0 ||
                mark.getMarksObtained().compareTo(totalMarks) > 0) {

            throw new IllegalArgumentException(
                    "Obtained marks must be between zero and total marks (" + mark.getTotalMarks() + ")");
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

        ExamMark saved;
        if (existingMark != null) {
            existingMark.setMarksObtained(mark.getMarksObtained());
            existingMark.setTotalMarks(mark.getTotalMarks());
            existingMark.setPercentage(percentage);
            existingMark.setGrade(calculateGrade(percentage));
            existingMark.setRemarks(mark.getRemarks());
            saved = examMarkRepository.save(existingMark);
        } else {
            saved = examMarkRepository.save(mark);
        }

        // Keep student_results table synchronized
        calculateStudentResult(mark.getExamId(), mark.getStudentId());

        return saved;
    }

    // BATCH SAVE MARKS FOR AN EXAM
    @Transactional
    public List<ExamStudentMarkDto> saveMarksBatch(Long examId, List<BatchMarkRequest> requests) {
        Exam exam = getExamById(examId);

        if (requests == null || requests.isEmpty()) {
            throw new IllegalArgumentException("At least one student mark entry is required");
        }

        for (BatchMarkRequest req : requests) {
            if (req.getMarksObtained() == null) {
                continue;
            }
            ExamMark mark = new ExamMark();
            mark.setExamId(examId);
            mark.setStudentId(req.getStudentId());
            mark.setSubjectId(DEFAULT_SUBJECT_ID);
            mark.setTotalMarks(exam.getTotalMarks());
            mark.setMarksObtained(req.getMarksObtained());
            mark.setRemarks(req.getRemarks());
            saveMarks(mark);
        }

        return getStudentsForExam(examId);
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
        int totalMaximum = 0;

        for (ExamMark mark : marks) {
            totalObtained = totalObtained.add(mark.getMarksObtained());
            totalMaximum += mark.getTotalMarks();
        }

        if (totalMaximum <= 0) {
            throw new IllegalArgumentException(
                    "Total maximum marks must be greater than zero");
        }

        BigDecimal percentage = totalObtained
                .multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(totalMaximum), 2, RoundingMode.HALF_UP);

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

    // GET RESULTS FOR AUTHENTICATED STUDENT
    @Transactional
    public List<StudentExamResultViewDto> getAuthenticatedStudentResults(String username) {
        if (username == null || username.isBlank()) {
            return List.of();
        }

        ensureStudentsSynced();

        Optional<Long> userIdOpt = userRepository.findByUsername(username).map(User::getId);
        Long studentId = null;
        for (Map<String, Object> row : fetchAllStudentRows()) {
            if (userIdOpt.isPresent() && row.get("user_id") instanceof Number n
                    && n.longValue() == userIdOpt.get()) {
                studentId = ((Number) row.get("id")).longValue();
                break;
            }
            if (username.equals(row.get("id_card_number"))
                    || username.equals(row.get("admission_number"))) {
                studentId = ((Number) row.get("id")).longValue();
                break;
            }
        }

        if (studentId == null) {
            return List.of();
        }

        List<ExamMark> marks = examMarkRepository.findByStudentId(studentId);
        if (marks.isEmpty()) {
            return List.of();
        }

        Map<Long, Exam> examsById = examRepository.findAll()
                .stream()
                .collect(Collectors.toMap(Exam::getId, e -> e));

        Map<String, StudentExamResultViewDto> grouped = new LinkedHashMap<>();

        for (ExamMark mark : marks) {
            Exam exam = examsById.get(mark.getExamId());
            if (exam == null) {
                continue;
            }
            String dateStr = exam.getExamDate() != null ? exam.getExamDate().toString() : "";
            String groupKey = exam.getName() + "||" + dateStr;

            StudentExamResultViewDto examDto = grouped.computeIfAbsent(groupKey, k -> {
                StudentExamResultViewDto dto = new StudentExamResultViewDto();
                dto.setExamId(exam.getId());
                dto.setExamName(exam.getName());
                dto.setDate(dateStr);
                dto.setSubjects(new ArrayList<>());
                return dto;
            });

            StudentExamResultViewDto.SubjectMarkView subjectView = new StudentExamResultViewDto.SubjectMarkView();
            subjectView.setSubject(exam.getSubject());
            subjectView.setMarks(mark.getMarksObtained());
            subjectView.setMaxMarks(mark.getTotalMarks());
            BigDecimal pct = mark.getPercentage() != null
                    ? mark.getPercentage()
                    : mark.getMarksObtained()
                        .multiply(BigDecimal.valueOf(100))
                        .divide(BigDecimal.valueOf(mark.getTotalMarks()), 2, RoundingMode.HALF_UP);
            subjectView.setPercentage(pct);
            subjectView.setGrade(mark.getGrade() != null ? mark.getGrade() : calculateGrade(pct));
            subjectView.setStatus(pct.compareTo(BigDecimal.valueOf(35)) >= 0 ? "PASS" : "FAIL");
            examDto.getSubjects().add(subjectView);
        }

        return new ArrayList<>(grouped.values());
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
