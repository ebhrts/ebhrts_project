package com.school.exam;

import com.school.admission.Admission;
import com.school.admission.AdmissionRepository;
import com.school.attendance.Attendance;
import com.school.attendance.AttendanceRepository;
import com.school.auth.User;
import com.school.auth.UserRepository;
import com.school.exam.dto.ClassPerformanceAnalyticsDto;
import com.school.exam.dto.ExamPermissionDto;
import com.school.exam.dto.MeritListResponseDto;
import com.school.exam.dto.ReportCardDto;
import com.school.teacher.Teacher;
import com.school.teacher.TeacherService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ExamService {

    private static final long DEFAULT_SUBJECT_ID = 1L;
    private static final Pattern CLASS_TEACHER_PATTERN =
            Pattern.compile("^(?:class\\s*)?(\\d+)(?:st|nd|rd|th)?(?:\\s*-?\\s*([a-z]))?$", Pattern.CASE_INSENSITIVE);

    private final ExamRepository examRepository;
    private final ExamMarkRepository examMarkRepository;
    private final StudentResultRepository studentResultRepository;
    private final AdmissionRepository admissionRepository;
    private final UserRepository userRepository;
    private final JdbcTemplate jdbcTemplate;
    private final TeacherService teacherService;
    private final AttendanceRepository attendanceRepository;

    public ExamService(
            ExamRepository examRepository,
            ExamMarkRepository examMarkRepository,
            StudentResultRepository studentResultRepository,
            AdmissionRepository admissionRepository,
            UserRepository userRepository,
            JdbcTemplate jdbcTemplate,
            TeacherService teacherService,
            AttendanceRepository attendanceRepository) {

        this.examRepository = examRepository;
        this.examMarkRepository = examMarkRepository;
        this.studentResultRepository = studentResultRepository;
        this.admissionRepository = admissionRepository;
        this.userRepository = userRepository;
        this.jdbcTemplate = jdbcTemplate;
        this.teacherService = teacherService;
        this.attendanceRepository = attendanceRepository;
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

        String normClass = normalizeClassName(exam.getClassName());
        boolean duplicateExists = examRepository.findAll().stream()
                .anyMatch(existing ->
                        existing.getName() != null
                                && existing.getName().trim().equalsIgnoreCase(exam.getName().trim())
                                && normalizeClassName(existing.getClassName()).equals(normClass)
                                && existing.getSection() != null
                                && existing.getSection().trim().equalsIgnoreCase(exam.getSection().trim())
                                && existing.getSubject() != null
                                && existing.getSubject().trim().equalsIgnoreCase(exam.getSubject().trim()));
        if (duplicateExists) {
            throw new IllegalArgumentException(
                    "An examination for " + exam.getName().trim() + " (" + exam.getSubject().trim()
                            + ") already exists for Class " + exam.getClassName() + " - " + exam.getSection() + ".");
        }

        return examRepository.save(exam);
    }

    // GET ALL EXAMS (FILTERED BY CLASS TEACHER ASSIGNMENT)
    public List<Exam> getAllExams() {
        return examRepository.findAll();
    }

    public List<Exam> getExamsForUser(Authentication authentication) {
        if (authentication == null) {
            return List.of();
        }
        if (hasRole(authentication, "ROLE_ADMIN")) {
            return examRepository.findAll();
        }
        if (!hasRole(authentication, "ROLE_TEACHER")) {
            return List.of();
        }

        Teacher teacher = teacherService.getTeacherByEmployeeCode(authentication.getName());
        if (teacher == null || teacher.getClassTeacherFor() == null || teacher.getClassTeacherFor().isBlank()) {
            return List.of();
        }

        String[] assigned = parseClassTeacherAssignment(teacher.getClassTeacherFor());
        String assignedGrade = assigned[0];
        String assignedSection = assigned[1];
        if (assignedGrade.isEmpty()) {
            return List.of();
        }

        return examRepository.findAll().stream()
                .filter(exam -> {
                    String examGrade = normalizeClassName(exam.getClassName());
                    if (!assignedGrade.equals(examGrade)) {
                        return false;
                    }
                    if (assignedSection != null && !assignedSection.isBlank()) {
                        return exam.getSection() != null
                                && assignedSection.equalsIgnoreCase(exam.getSection().trim());
                    }
                    return true;
                })
                .toList();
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

            if (!matchesExamClassAndSection(rowClass, rowSection, exam.getClassName(), exam.getSection())) {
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

    private boolean matchesExamClassAndSection(
            String studentClass,
            String studentSection,
            String examClass,
            String examSection) {
        if (studentClass == null || studentClass.isBlank() || examClass == null || examClass.isBlank()) {
            return false;
        }
        String[] parsedStudent = parseClassTeacherAssignment(studentClass);
        String studentGrade = parsedStudent[0];
        String embeddedSection = parsedStudent[1];
        String effectiveStudentSection = (studentSection != null && !studentSection.isBlank())
                ? studentSection.trim()
                : embeddedSection;

        String targetGrade = parseClassTeacherAssignment(examClass)[0];
        if (targetGrade.isEmpty() || !studentGrade.equalsIgnoreCase(targetGrade)) {
            return false;
        }
        if (effectiveStudentSection != null && !effectiveStudentSection.isBlank()
                && examSection != null && !examSection.isBlank()) {
            return effectiveStudentSection.equalsIgnoreCase(examSection.trim());
        }
        return true;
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
        recalculateExamRanks(mark.getExamId());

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
            String groupKey = exam.getName() != null ? exam.getName().trim().toLowerCase() : String.valueOf(exam.getId());

            StudentExamResultViewDto examDto = grouped.computeIfAbsent(groupKey, k -> {
                StudentExamResultViewDto dto = new StudentExamResultViewDto();
                dto.setExamId(exam.getId());
                dto.setExamName(exam.getName().trim());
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

    public List<StudentResult> getResultsForUser(Authentication authentication) {
        if (authentication == null) {
            return List.of();
        }
        if (hasRole(authentication, "ROLE_ADMIN")) {
            return studentResultRepository.findAll();
        }
        Set<Long> allowedExamIds = getExamsForUser(authentication).stream()
                .map(Exam::getId)
                .collect(Collectors.toSet());
        if (allowedExamIds.isEmpty()) {
            return List.of();
        }
        return studentResultRepository.findAll().stream()
                .filter(r -> allowedExamIds.contains(r.getExamId()))
                .toList();
    }

    public List<ExamMark> getMarksByStudentForUser(Long studentId, Authentication authentication) {
        verifyStudentBelongsToTeacherClass(authentication, studentId);
        if (authentication != null && hasRole(authentication, "ROLE_ADMIN")) {
            return examMarkRepository.findByStudentId(studentId);
        }
        Set<Long> allowedExamIds = getExamsForUser(authentication).stream()
                .map(Exam::getId)
                .collect(Collectors.toSet());
        return examMarkRepository.findByStudentId(studentId).stream()
                .filter(m -> allowedExamIds.contains(m.getExamId()))
                .toList();
    }

    public List<StudentResult> getResultsByStudentForUser(Long studentId, Authentication authentication) {
        verifyStudentBelongsToTeacherClass(authentication, studentId);
        if (authentication != null && hasRole(authentication, "ROLE_ADMIN")) {
            return studentResultRepository.findByStudentId(studentId);
        }
        Set<Long> allowedExamIds = getExamsForUser(authentication).stream()
                .map(Exam::getId)
                .collect(Collectors.toSet());
        return studentResultRepository.findByStudentId(studentId).stream()
                .filter(r -> allowedExamIds.contains(r.getExamId()))
                .toList();
    }

    public void verifyStudentBelongsToTeacherClass(Authentication authentication, Long studentId) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Authentication required.");
        }
        if (hasRole(authentication, "ROLE_ADMIN")) {
            return;
        }
        if (!hasRole(authentication, "ROLE_TEACHER")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only assigned Class Teachers can access student examination records.");
        }
        Teacher teacher = teacherService.getTeacherByEmployeeCode(authentication.getName());
        if (teacher == null || teacher.getClassTeacherFor() == null || teacher.getClassTeacherFor().isBlank()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only an assigned Class Teacher can access student examination records.");
        }
        String[] assigned = parseClassTeacherAssignment(teacher.getClassTeacherFor());
        String assignedGrade = assigned[0];
        String assignedSection = assigned[1];

        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT * FROM students WHERE id = ?",
                studentId
        );
        if (rows.isEmpty()) {
            throw new IllegalArgumentException("Student not found with ID: " + studentId);
        }
        Map<String, Object> row = rows.get(0);
        String rowClass = firstNonBlank(row.get("class_name"), row.get("class"));
        String rowSection = firstNonBlank(row.get("section"));

        if (!matchesExamClassAndSection(rowClass, rowSection, assignedGrade, assignedSection)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You are only authorized to access students in your assigned class ("
                            + teacher.getClassTeacherFor().trim() + ").");
        }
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

    // =========================================================================
    // CLASS TEACHER AUTHORIZATION & PERMISSIONS
    // =========================================================================

    public ExamPermissionDto getExamPermissions(Authentication authentication) {
        ExamPermissionDto dto = new ExamPermissionDto();
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            dto.setCanCreateExam(false);
            dto.setClassTeacher(false);
            dto.setMessage("Authentication required.");
            return dto;
        }

        if (hasRole(authentication, "ROLE_ADMIN")) {
            dto.setCanCreateExam(true);
            dto.setClassTeacher(true);
            dto.setMessage("Administrator has full exam management permissions.");
            return dto;
        }

        if (!hasRole(authentication, "ROLE_TEACHER")) {
            dto.setCanCreateExam(false);
            dto.setClassTeacher(false);
            dto.setMessage("Only assigned Class Teachers can create examinations.");
            return dto;
        }

        Teacher teacher = teacherService.getTeacherByEmployeeCode(authentication.getName());
        if (teacher == null || teacher.getClassTeacherFor() == null || teacher.getClassTeacherFor().isBlank()) {
            dto.setCanCreateExam(false);
            dto.setClassTeacher(false);
            dto.setMessage("You are not assigned as a Class Teacher. Only the assigned Class Teacher can create examinations.");
            return dto;
        }

        String[] parsed = parseClassTeacherAssignment(teacher.getClassTeacherFor());
        dto.setCanCreateExam(true);
        dto.setClassTeacher(true);
        dto.setAssignedClass(parsed[0]);
        dto.setAssignedSection(parsed[1]);
        dto.setClassTeacherFor(teacher.getClassTeacherFor().trim());
        dto.setMessage("Authorized as Class Teacher for " + teacher.getClassTeacherFor().trim());
        return dto;
    }

    public void verifyClassTeacherAuthorization(Authentication authentication, String className, String section) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Authentication required.");
        }

        if (hasRole(authentication, "ROLE_ADMIN")) {
            return;
        }

        if (!hasRole(authentication, "ROLE_TEACHER")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only assigned Class Teachers are permitted to create or manage examinations.");
        }

        Teacher teacher = teacherService.getTeacherByEmployeeCode(authentication.getName());
        if (teacher == null || teacher.getClassTeacherFor() == null || teacher.getClassTeacherFor().isBlank()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only an assigned Class Teacher can create examinations. You do not have a class teacher assignment.");
        }

        String[] assigned = parseClassTeacherAssignment(teacher.getClassTeacherFor());
        String assignedGrade = assigned[0];
        String assignedSection = assigned[1];

        String requestedGrade = normalizeClassName(className);
        String requestedSection = section != null ? section.trim() : "";

        boolean gradeMatches = !assignedGrade.isEmpty() && assignedGrade.equals(requestedGrade);
        boolean sectionMatches = assignedSection == null || assignedSection.isBlank()
                || assignedSection.equalsIgnoreCase(requestedSection);

        if (!gradeMatches || !sectionMatches) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You are only authorized to create or modify examinations for your assigned class ("
                            + teacher.getClassTeacherFor().trim() + ").");
        }
    }

    private String[] parseClassTeacherAssignment(String classTeacherFor) {
        if (classTeacherFor == null) {
            return new String[]{"", null};
        }
        String trimmed = classTeacherFor.trim().replaceAll("\\s+", " ");
        Matcher matcher = CLASS_TEACHER_PATTERN.matcher(trimmed);
        if (matcher.matches()) {
            String grade = matcher.group(1) != null ? matcher.group(1) : "";
            String sec = matcher.group(2) != null ? matcher.group(2).toUpperCase() : null;
            return new String[]{grade, sec};
        }
        return new String[]{normalizeClassName(trimmed), null};
    }

    private boolean hasRole(Authentication authentication, String role) {
        return authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(role::equalsIgnoreCase);
    }

    // =========================================================================
    // AUTOMATIC RANKING, ANALYTICS, MERIT LIST & REPORT CARD
    // =========================================================================

    @Transactional
    public void recalculateExamRanks(Long examId) {
        List<StudentResult> results = studentResultRepository.findByExamId(examId);
        List<StudentResult> eligible = results.stream()
                .filter(r -> r.getResultStatus() != null && "PASS".equalsIgnoreCase(r.getResultStatus()))
                .filter(r -> r.getPercentage() != null && r.getTotalMarksObtained() != null)
                .sorted(Comparator
                        .comparing(StudentResult::getPercentage, Comparator.reverseOrder())
                        .thenComparing(StudentResult::getTotalMarksObtained, Comparator.reverseOrder())
                        .thenComparing(StudentResult::getStudentId))
                .toList();

        int currentRank = 0;
        for (int i = 0; i < eligible.size(); i++) {
            StudentResult curr = eligible.get(i);
            if (i == 0) {
                currentRank = 1;
            } else {
                StudentResult prev = eligible.get(i - 1);
                if (curr.getPercentage().compareTo(prev.getPercentage()) != 0
                        || curr.getTotalMarksObtained().compareTo(prev.getTotalMarksObtained()) != 0) {
                    currentRank = i + 1;
                }
            }
            curr.setRank(currentRank);
            studentResultRepository.save(curr);
        }

        for (StudentResult r : results) {
            if ((r.getResultStatus() == null || !"PASS".equalsIgnoreCase(r.getResultStatus()))
                    && r.getRank() != null) {
                r.setRank(null);
                studentResultRepository.save(r);
            }
        }
    }

    private static class StudentEvaluationRecord {
        Long studentId;
        String rollNumber;
        String studentName;
        String className;
        String section;
        String status; // EVALUATED, ABSENT, INCOMPLETE
        BigDecimal totalMarksObtained = BigDecimal.ZERO;
        int totalMaxMarks = 0;
        BigDecimal percentage = BigDecimal.ZERO;
        String overallGrade;
        String resultStatus; // PASS, FAIL, ABSENT, INCOMPLETE
        Integer rank;
        int completedSubjects = 0;
        int totalSubjects = 0;
        List<ReportCardDto.ReportCardSubjectDto> subjectDetails = new ArrayList<>();
        String combinedRemarks;
    }

    private static class ClassEvaluationContext {
        String examName;
        String className;
        String section;
        String examDate;
        List<Exam> exams;
        List<StudentEvaluationRecord> allStudents;
        List<StudentEvaluationRecord> rankedStudents;
        List<StudentEvaluationRecord> absentStudents;
        List<StudentEvaluationRecord> incompleteStudents;
        Map<Long, List<ExamMark>> marksByExamId;
        Map<Long, Set<Long>> absentByExamId;
    }

    private ClassEvaluationContext evaluateClassExamination(String examName, String className, String section) {
        if (examName == null || examName.isBlank() || className == null || className.isBlank()
                || section == null || section.isBlank()) {
            throw new IllegalArgumentException("Examination name, class, and section are required.");
        }

        String normTargetClass = normalizeClassName(className);
        String trimmedExamName = examName.trim();
        String trimmedSection = section.trim();

        List<Exam> matchingExams = examRepository.findAll().stream()
                .filter(e -> e.getName() != null && e.getName().trim().equalsIgnoreCase(trimmedExamName))
                .filter(e -> normalizeClassName(e.getClassName()).equals(normTargetClass))
                .filter(e -> e.getSection() != null && e.getSection().trim().equalsIgnoreCase(trimmedSection))
                .sorted(Comparator
                        .comparing(Exam::getExamDate, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(Exam::getId))
                .toList();

        if (matchingExams.isEmpty()) {
            throw new IllegalArgumentException(
                    "No examination found for " + trimmedExamName + " in Class " + className + " - " + trimmedSection);
        }

        ensureStudentsSynced();

        List<Map<String, Object>> studentRows = fetchAllStudentRows().stream()
                .filter(row -> {
                    String rowClass = firstNonBlank(row.get("class_name"), row.get("class"));
                    String rowSection = firstNonBlank(row.get("section"));
                    return matchesExamClassAndSection(rowClass, rowSection, className, trimmedSection);
                })
                .sorted(Comparator.comparingLong(r -> ((Number) r.get("id")).longValue()))
                .toList();

        List<Long> examIds = matchingExams.stream().map(Exam::getId).toList();
        List<ExamMark> allMarks = examMarkRepository.findByExamIdIn(examIds);

        Map<Long, List<ExamMark>> marksByExamId = new HashMap<>();
        Map<Long, Map<Long, ExamMark>> markByStudentAndExam = new HashMap<>();
        for (ExamMark mark : allMarks) {
            marksByExamId.computeIfAbsent(mark.getExamId(), k -> new ArrayList<>()).add(mark);
            markByStudentAndExam
                    .computeIfAbsent(mark.getStudentId(), k -> new HashMap<>())
                    .put(mark.getExamId(), mark);
        }

        Map<Long, Map<Long, StudentResult>> resultByStudentAndExam = new HashMap<>();
        for (Long eId : examIds) {
            for (StudentResult sr : studentResultRepository.findByExamId(eId)) {
                resultByStudentAndExam
                        .computeIfAbsent(sr.getStudentId(), k -> new HashMap<>())
                        .put(eId, sr);
            }
        }

        List<Long> studentIds = studentRows.stream()
                .map(r -> ((Number) r.get("id")).longValue())
                .toList();

        Map<Long, Set<Long>> absentByExamId = new HashMap<>();
        if (!studentIds.isEmpty()) {
            Map<LocalDate, List<Exam>> examsByDate = matchingExams.stream()
                    .filter(e -> e.getExamDate() != null)
                    .collect(Collectors.groupingBy(Exam::getExamDate));

            for (Map.Entry<LocalDate, List<Exam>> entry : examsByDate.entrySet()) {
                List<Attendance> dayAttendance = attendanceRepository.findByStudentIdInAndAttendanceDate(
                        studentIds, entry.getKey());
                Set<Long> absentStudentIdsOnDate = dayAttendance.stream()
                        .filter(a -> "ABSENT".equalsIgnoreCase(a.getStatus()))
                        .map(a -> a.getStudent().getId())
                        .collect(Collectors.toSet());
                for (Exam ex : entry.getValue()) {
                    absentByExamId.computeIfAbsent(ex.getId(), k -> new HashSet<>()).addAll(absentStudentIdsOnDate);
                }
            }
        }

        for (Exam ex : matchingExams) {
            for (StudentResult sr : studentResultRepository.findByExamId(ex.getId())) {
                if ("ABSENT".equalsIgnoreCase(sr.getResultStatus())) {
                    absentByExamId.computeIfAbsent(ex.getId(), k -> new HashSet<>()).add(sr.getStudentId());
                }
            }
            for (ExamMark m : marksByExamId.getOrDefault(ex.getId(), List.of())) {
                if (m.getRemarks() != null && m.getRemarks().trim().equalsIgnoreCase("ABSENT")) {
                    absentByExamId.computeIfAbsent(ex.getId(), k -> new HashSet<>()).add(m.getStudentId());
                }
            }
        }

        List<StudentEvaluationRecord> allRecords = new ArrayList<>();
        List<StudentEvaluationRecord> evaluatedRecords = new ArrayList<>();
        List<StudentEvaluationRecord> absentRecords = new ArrayList<>();
        List<StudentEvaluationRecord> incompleteRecords = new ArrayList<>();

        for (Map<String, Object> row : studentRows) {
            Long studentId = ((Number) row.get("id")).longValue();
            String roll = firstNonBlank(
                    row.get("roll_number"),
                    row.get("id_card_number"),
                    row.get("admission_number"),
                    String.valueOf(studentId));
            String firstName = row.get("first_name") != null ? String.valueOf(row.get("first_name")) : "";
            String lastName = row.get("last_name") != null ? String.valueOf(row.get("last_name")) : "";
            String fullName = (firstName + " " + lastName).trim();
            if (fullName.isEmpty() && row.get("full_name") != null) {
                fullName = String.valueOf(row.get("full_name"));
            }
            if (fullName.isEmpty()) {
                fullName = "Student #" + studentId;
            }

            StudentEvaluationRecord rec = new StudentEvaluationRecord();
            rec.studentId = studentId;
            rec.rollNumber = roll;
            rec.studentName = fullName;
            rec.className = matchingExams.get(0).getClassName();
            rec.section = trimmedSection;
            rec.totalSubjects = matchingExams.size();

            int presentCount = 0;
            int absentCount = 0;
            int missingCount = 0;
            boolean allSubjectsPassed = true;
            List<String> remarksList = new ArrayList<>();

            Map<Long, ExamMark> studentMarks = markByStudentAndExam.getOrDefault(studentId, Map.of());
            Map<Long, StudentResult> studentResults = resultByStudentAndExam.getOrDefault(studentId, Map.of());

            for (Exam ex : matchingExams) {
                ExamMark mark = studentMarks.get(ex.getId());
                boolean markedAbsent = absentByExamId.getOrDefault(ex.getId(), Set.of()).contains(studentId);
                StudentResult sr = studentResults.get(ex.getId());
                if (sr != null && "ABSENT".equalsIgnoreCase(sr.getResultStatus())) {
                    markedAbsent = true;
                }

                ReportCardDto.ReportCardSubjectDto subDto = new ReportCardDto.ReportCardSubjectDto();
                subDto.setSubject(ex.getSubject());
                subDto.setMaxMarks(ex.getTotalMarks());

                if (markedAbsent && (mark == null || (mark.getRemarks() != null
                        && mark.getRemarks().trim().equalsIgnoreCase("ABSENT")))) {
                    absentCount++;
                    subDto.setMarksObtained(null);
                    subDto.setPercentage(null);
                    subDto.setGrade("AB");
                    subDto.setStatus("ABSENT");
                    subDto.setRemarks("Absent");
                } else if (mark != null && mark.getMarksObtained() != null) {
                    presentCount++;
                    int max = mark.getTotalMarks() != null && mark.getTotalMarks() > 0
                            ? mark.getTotalMarks()
                            : ex.getTotalMarks();
                    BigDecimal pct = mark.getPercentage() != null
                            ? mark.getPercentage()
                            : mark.getMarksObtained()
                                    .multiply(BigDecimal.valueOf(100))
                                    .divide(BigDecimal.valueOf(max), 2, RoundingMode.HALF_UP);
                    String grade = mark.getGrade() != null ? mark.getGrade() : calculateGrade(pct);
                    boolean subPass = pct.compareTo(BigDecimal.valueOf(35)) >= 0;
                    if (!subPass) {
                        allSubjectsPassed = false;
                    }

                    rec.totalMarksObtained = rec.totalMarksObtained.add(mark.getMarksObtained());
                    rec.totalMaxMarks += max;

                    subDto.setMarksObtained(mark.getMarksObtained());
                    subDto.setPercentage(pct);
                    subDto.setGrade(grade);
                    subDto.setStatus(subPass ? "PASS" : "FAIL");
                    subDto.setRemarks(mark.getRemarks());
                    if (mark.getRemarks() != null && !mark.getRemarks().isBlank()) {
                        remarksList.add(ex.getSubject() + ": " + mark.getRemarks().trim());
                    }
                } else {
                    missingCount++;
                    subDto.setMarksObtained(null);
                    subDto.setPercentage(null);
                    subDto.setGrade("—");
                    subDto.setStatus("PENDING");
                    subDto.setRemarks("Marks not entered");
                }
                rec.subjectDetails.add(subDto);
            }

            rec.completedSubjects = presentCount;
            rec.combinedRemarks = remarksList.isEmpty() ? null : String.join(" | ", remarksList);

            if (absentCount > 0 && presentCount == 0) {
                rec.status = "ABSENT";
                rec.resultStatus = "ABSENT";
                rec.overallGrade = "AB";
                absentRecords.add(rec);
            } else if (missingCount > 0 || absentCount > 0 || rec.totalMaxMarks <= 0) {
                rec.status = "INCOMPLETE";
                rec.resultStatus = "INCOMPLETE";
                rec.overallGrade = "—";
                incompleteRecords.add(rec);
            } else {
                rec.status = "EVALUATED";
                rec.percentage = rec.totalMarksObtained
                        .multiply(BigDecimal.valueOf(100))
                        .divide(BigDecimal.valueOf(rec.totalMaxMarks), 2, RoundingMode.HALF_UP);
                rec.overallGrade = calculateGrade(rec.percentage);
                boolean passed = allSubjectsPassed && rec.percentage.compareTo(BigDecimal.valueOf(35)) >= 0;
                rec.resultStatus = passed ? "PASS" : "FAIL";
                evaluatedRecords.add(rec);
            }

            allRecords.add(rec);
        }

        // Rank only PASSED evaluated students with tie-handling (failed students receive no rank)
        evaluatedRecords.sort(Comparator
                .comparing((StudentEvaluationRecord r) -> r.percentage, Comparator.reverseOrder())
                .thenComparing(r -> r.totalMarksObtained, Comparator.reverseOrder())
                .thenComparing(r -> r.studentName.toLowerCase()));

        List<StudentEvaluationRecord> passedForRanking = evaluatedRecords.stream()
                .filter(r -> "PASS".equalsIgnoreCase(r.resultStatus))
                .toList();

        int currentRank = 0;
        for (int i = 0; i < passedForRanking.size(); i++) {
            StudentEvaluationRecord curr = passedForRanking.get(i);
            if (i == 0) {
                currentRank = 1;
            } else {
                StudentEvaluationRecord prev = passedForRanking.get(i - 1);
                if (curr.percentage.compareTo(prev.percentage) != 0
                        || curr.totalMarksObtained.compareTo(prev.totalMarksObtained) != 0) {
                    currentRank = i + 1;
                }
            }
            curr.rank = currentRank;
        }

        ClassEvaluationContext ctx = new ClassEvaluationContext();
        ctx.examName = matchingExams.get(0).getName();
        ctx.className = matchingExams.get(0).getClassName();
        ctx.section = trimmedSection;
        ctx.examDate = matchingExams.get(0).getExamDate() != null
                ? matchingExams.get(0).getExamDate().toString()
                : "";
        ctx.exams = matchingExams;
        ctx.allStudents = allRecords;
        ctx.rankedStudents = evaluatedRecords;
        ctx.absentStudents = absentRecords;
        ctx.incompleteStudents = incompleteRecords;
        ctx.marksByExamId = marksByExamId;
        ctx.absentByExamId = absentByExamId;
        return ctx;
    }

    @Transactional
    public ClassPerformanceAnalyticsDto getClassPerformanceAnalytics(
            String examName, String className, String section) {
        ClassEvaluationContext ctx = evaluateClassExamination(examName, className, section);

        ClassPerformanceAnalyticsDto dto = new ClassPerformanceAnalyticsDto();
        dto.setExamName(ctx.examName);
        dto.setClassName(ctx.className);
        dto.setSection(ctx.section);
        dto.setExamDate(ctx.examDate);
        dto.setTotalStudents(ctx.allStudents.size());
        dto.setEvaluatedStudents(ctx.rankedStudents.size());
        dto.setAbsentCount(ctx.absentStudents.size());
        dto.setIncompleteCount(ctx.incompleteStudents.size());

        int passed = (int) ctx.rankedStudents.stream()
                .filter(r -> "PASS".equalsIgnoreCase(r.resultStatus))
                .count();
        int failed = ctx.rankedStudents.size() - passed;
        dto.setPassedCount(passed);
        dto.setFailedCount(failed);
        dto.setHasMarksData(!ctx.rankedStudents.isEmpty() || !ctx.absentStudents.isEmpty());

        if (!ctx.rankedStudents.isEmpty()) {
            BigDecimal sumPct = ctx.rankedStudents.stream()
                    .map(r -> r.percentage)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            dto.setClassAveragePercentage(sumPct.divide(
                    BigDecimal.valueOf(ctx.rankedStudents.size()), 2, RoundingMode.HALF_UP));

            StudentEvaluationRecord highest = ctx.rankedStudents.stream()
                    .max(Comparator.comparing((StudentEvaluationRecord r) -> r.totalMarksObtained)
                            .thenComparing(r -> r.percentage))
                    .orElse(null);
            StudentEvaluationRecord lowest = ctx.rankedStudents.stream()
                    .min(Comparator.comparing((StudentEvaluationRecord r) -> r.totalMarksObtained)
                            .thenComparing(r -> r.percentage))
                    .orElse(null);

            if (highest != null) {
                dto.setHighestMarks(highest.totalMarksObtained);
                dto.setHighestTotalMaxMarks(highest.totalMaxMarks);
            }
            if (lowest != null) {
                dto.setLowestMarks(lowest.totalMarksObtained);
                dto.setLowestTotalMaxMarks(lowest.totalMaxMarks);
            }

            BigDecimal evalCount = BigDecimal.valueOf(ctx.rankedStudents.size());
            dto.setPassPercentage(BigDecimal.valueOf(passed * 100L)
                    .divide(evalCount, 2, RoundingMode.HALF_UP));
            dto.setFailPercentage(BigDecimal.valueOf(failed * 100L)
                    .divide(evalCount, 2, RoundingMode.HALF_UP));
        } else {
            dto.setClassAveragePercentage(BigDecimal.ZERO);
            dto.setPassPercentage(BigDecimal.ZERO);
            dto.setFailPercentage(BigDecimal.ZERO);
        }

        // Subject-wise breakdown
        List<ClassPerformanceAnalyticsDto.SubjectPerformanceDto> subjectList = new ArrayList<>();
        Set<Long> classStudentIds = ctx.allStudents.stream()
                .map(s -> s.studentId)
                .collect(Collectors.toSet());

        for (Exam ex : ctx.exams) {
            ClassPerformanceAnalyticsDto.SubjectPerformanceDto subDto =
                    new ClassPerformanceAnalyticsDto.SubjectPerformanceDto();
            subDto.setExamId(ex.getId());
            subDto.setSubject(ex.getSubject());
            subDto.setMaxMarks(ex.getTotalMarks());

            Set<Long> absentIds = ctx.absentByExamId.getOrDefault(ex.getId(), Set.of());
            List<ExamMark> validMarks = ctx.marksByExamId.getOrDefault(ex.getId(), List.of()).stream()
                    .filter(m -> classStudentIds.contains(m.getStudentId()))
                    .filter(m -> m.getMarksObtained() != null)
                    .filter(m -> !(m.getRemarks() != null && m.getRemarks().trim().equalsIgnoreCase("ABSENT")))
                    .toList();

            int subAbsent = (int) classStudentIds.stream()
                    .filter(id -> absentIds.contains(id)
                            && validMarks.stream().noneMatch(m -> m.getStudentId().equals(id)))
                    .count();
            int subIncomplete = Math.max(0, classStudentIds.size() - validMarks.size() - subAbsent);

            subDto.setEvaluatedCount(validMarks.size());
            subDto.setAbsentCount(subAbsent);
            subDto.setIncompleteCount(subIncomplete);

            if (!validMarks.isEmpty()) {
                BigDecimal sumMarks = validMarks.stream()
                        .map(ExamMark::getMarksObtained)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
                BigDecimal avgMarks = sumMarks.divide(
                        BigDecimal.valueOf(validMarks.size()), 2, RoundingMode.HALF_UP);
                BigDecimal avgPct = avgMarks.multiply(BigDecimal.valueOf(100))
                        .divide(BigDecimal.valueOf(ex.getTotalMarks()), 2, RoundingMode.HALF_UP);
                BigDecimal maxM = validMarks.stream()
                        .map(ExamMark::getMarksObtained)
                        .max(BigDecimal::compareTo)
                        .orElse(BigDecimal.ZERO);
                BigDecimal minM = validMarks.stream()
                        .map(ExamMark::getMarksObtained)
                        .min(BigDecimal::compareTo)
                        .orElse(BigDecimal.ZERO);

                int subPass = (int) validMarks.stream()
                        .filter(m -> {
                            BigDecimal pct = m.getPercentage() != null
                                    ? m.getPercentage()
                                    : m.getMarksObtained().multiply(BigDecimal.valueOf(100))
                                            .divide(BigDecimal.valueOf(ex.getTotalMarks()), 2, RoundingMode.HALF_UP);
                            return pct.compareTo(BigDecimal.valueOf(35)) >= 0;
                        })
                        .count();

                subDto.setAverageMarks(avgMarks);
                subDto.setAveragePercentage(avgPct);
                subDto.setHighestMarks(maxM);
                subDto.setLowestMarks(minM);
                subDto.setPassedCount(subPass);
                subDto.setFailedCount(validMarks.size() - subPass);
            } else {
                subDto.setAverageMarks(BigDecimal.ZERO);
                subDto.setAveragePercentage(BigDecimal.ZERO);
            }

            subjectList.add(subDto);
        }
        dto.setSubjectWisePerformance(subjectList);

        // Distribution buckets
        int b90 = 0, b80 = 0, b70 = 0, b60 = 0, b50 = 0, b35 = 0, bFail = 0;
        for (StudentEvaluationRecord r : ctx.rankedStudents) {
            double p = r.percentage.doubleValue();
            if (p >= 90) b90++;
            else if (p >= 80) b80++;
            else if (p >= 70) b70++;
            else if (p >= 60) b60++;
            else if (p >= 50) b50++;
            else if (p >= 35) b35++;
            else bFail++;
        }
        dto.setDistribution(List.of(
                new ClassPerformanceAnalyticsDto.PerformanceBucketDto("90-100%", b90),
                new ClassPerformanceAnalyticsDto.PerformanceBucketDto("80-89%", b80),
                new ClassPerformanceAnalyticsDto.PerformanceBucketDto("70-79%", b70),
                new ClassPerformanceAnalyticsDto.PerformanceBucketDto("60-69%", b60),
                new ClassPerformanceAnalyticsDto.PerformanceBucketDto("50-59%", b50),
                new ClassPerformanceAnalyticsDto.PerformanceBucketDto("35-49%", b35),
                new ClassPerformanceAnalyticsDto.PerformanceBucketDto("Below 35%", bFail)
        ));

        return dto;
    }

    @Transactional
    public MeritListResponseDto getMeritList(String examName, String className, String section) {
        ClassEvaluationContext ctx = evaluateClassExamination(examName, className, section);

        MeritListResponseDto dto = new MeritListResponseDto();
        dto.setExamName(ctx.examName);
        dto.setClassName(ctx.className);
        dto.setSection(ctx.section);
        dto.setTotalStudents(ctx.allStudents.size());
        dto.setRankedCount(ctx.rankedStudents.size());
        dto.setAbsentCount(ctx.absentStudents.size());
        dto.setIncompleteCount(ctx.incompleteStudents.size());

        List<MeritListResponseDto.MeritListEntryDto> fullList = ctx.rankedStudents.stream()
                .filter(r -> "PASS".equalsIgnoreCase(r.resultStatus) && r.rank != null)
                .map(r -> {
                    MeritListResponseDto.MeritListEntryDto entry = new MeritListResponseDto.MeritListEntryDto();
                    entry.setStudentId(r.studentId);
                    entry.setRollNumber(r.rollNumber);
                    entry.setStudentName(r.studentName);
                    entry.setClassName(r.className);
                    entry.setSection(r.section);
                    entry.setTotalMarksObtained(r.totalMarksObtained);
                    entry.setTotalMaxMarks(r.totalMaxMarks);
                    entry.setPercentage(r.percentage);
                    entry.setOverallGrade(r.overallGrade);
                    entry.setResultStatus(r.resultStatus);
                    entry.setRank(r.rank);
                    return entry;
                })
                .toList();

        dto.setRankedCount(fullList.size());
        dto.setFullMeritList(fullList);
        dto.setTopPerformers(fullList.stream().limit(10).toList());

        List<MeritListResponseDto.ExcludedStudentDto> excluded = new ArrayList<>();
        for (StudentEvaluationRecord r : ctx.rankedStudents) {
            if (!"PASS".equalsIgnoreCase(r.resultStatus)) {
                MeritListResponseDto.ExcludedStudentDto ex = new MeritListResponseDto.ExcludedStudentDto();
                ex.setStudentId(r.studentId);
                ex.setRollNumber(r.rollNumber);
                ex.setStudentName(r.studentName);
                ex.setReason("FAIL");
                ex.setCompletedSubjects(r.completedSubjects);
                ex.setTotalSubjects(r.totalSubjects);
                excluded.add(ex);
            }
        }
        for (StudentEvaluationRecord r : ctx.absentStudents) {
            MeritListResponseDto.ExcludedStudentDto ex = new MeritListResponseDto.ExcludedStudentDto();
            ex.setStudentId(r.studentId);
            ex.setRollNumber(r.rollNumber);
            ex.setStudentName(r.studentName);
            ex.setReason("ABSENT");
            ex.setCompletedSubjects(r.completedSubjects);
            ex.setTotalSubjects(r.totalSubjects);
            excluded.add(ex);
        }
        for (StudentEvaluationRecord r : ctx.incompleteStudents) {
            MeritListResponseDto.ExcludedStudentDto ex = new MeritListResponseDto.ExcludedStudentDto();
            ex.setStudentId(r.studentId);
            ex.setRollNumber(r.rollNumber);
            ex.setStudentName(r.studentName);
            ex.setReason("INCOMPLETE");
            ex.setCompletedSubjects(r.completedSubjects);
            ex.setTotalSubjects(r.totalSubjects);
            excluded.add(ex);
        }
        dto.setExcludedStudents(excluded);

        return dto;
    }

    @Transactional
    public ReportCardDto getTeacherReportCard(
            String examName, String className, String section, Long studentId) {
        if (studentId == null) {
            throw new IllegalArgumentException("Student ID is required.");
        }
        ClassEvaluationContext ctx = evaluateClassExamination(examName, className, section);
        StudentEvaluationRecord record = ctx.allStudents.stream()
                .filter(s -> s.studentId.equals(studentId))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException(
                        "Student not found in Class " + className + " - " + section));

        return buildReportCardDto(ctx, record);
    }

    @Transactional
    public ReportCardDto getStudentMarksheet(String username, String examName) {
        if (username == null || username.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        if (examName == null || examName.isBlank()) {
            throw new IllegalArgumentException("Examination name is required.");
        }

        ensureStudentsSynced();
        Optional<Long> userIdOpt = userRepository.findByUsername(username).map(User::getId);
        Map<String, Object> matchedStudentRow = null;
        for (Map<String, Object> row : fetchAllStudentRows()) {
            if (userIdOpt.isPresent() && row.get("user_id") instanceof Number n
                    && n.longValue() == userIdOpt.get()) {
                matchedStudentRow = row;
                break;
            }
            if (username.equals(row.get("id_card_number"))
                    || username.equals(row.get("admission_number"))) {
                matchedStudentRow = row;
                break;
            }
        }

        if (matchedStudentRow == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Student profile not found.");
        }

        Long studentId = ((Number) matchedStudentRow.get("id")).longValue();
        List<ExamMark> studentMarks = examMarkRepository.findByStudentId(studentId);
        if (studentMarks.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No published marks found for this examination.");
        }

        Map<Long, Exam> examsById = examRepository.findAll().stream()
                .collect(Collectors.toMap(Exam::getId, e -> e));

        Exam matchedExam = null;
        for (ExamMark mark : studentMarks) {
            Exam ex = examsById.get(mark.getExamId());
            if (ex != null && ex.getName() != null
                    && ex.getName().trim().equalsIgnoreCase(examName.trim())) {
                matchedExam = ex;
                break;
            }
        }

        if (matchedExam == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "Results are not available for examination: " + examName);
        }

        ClassEvaluationContext ctx = evaluateClassExamination(
                matchedExam.getName(), matchedExam.getClassName(), matchedExam.getSection());

        StudentEvaluationRecord record = ctx.allStudents.stream()
                .filter(s -> s.studentId.equals(studentId))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Marksheet not found for this student."));

        return buildReportCardDto(ctx, record);
    }

    private ReportCardDto buildReportCardDto(ClassEvaluationContext ctx, StudentEvaluationRecord record) {
        ReportCardDto dto = new ReportCardDto();
        dto.setSchoolName("EduSchool");
        dto.setAcademicYear(deriveAcademicYear(ctx.examDate));
        dto.setStudentId(record.studentId);
        dto.setStudentName(record.studentName);
        dto.setRollNumber(record.rollNumber);
        dto.setClassName(record.className);
        dto.setSection(record.section);
        dto.setExamName(ctx.examName);
        dto.setExamDate(ctx.examDate);
        dto.setSubjects(record.subjectDetails);
        dto.setTotalMarksObtained(record.totalMarksObtained);
        dto.setTotalMaxMarks(record.totalMaxMarks);
        dto.setOverallPercentage(record.percentage);
        dto.setOverallGrade(record.overallGrade);
        dto.setResultStatus(record.resultStatus);
        dto.setRank("EVALUATED".equals(record.status) && "PASS".equalsIgnoreCase(record.resultStatus)
                ? record.rank
                : null);
        dto.setTeacherRemarks(record.combinedRemarks);
        return dto;
    }

    private String deriveAcademicYear(String examDateStr) {
        try {
            if (examDateStr != null && !examDateStr.isBlank()) {
                LocalDate date = LocalDate.parse(examDateStr);
                int year = date.getYear();
                int month = date.getMonthValue();
                int startYear = month >= 4 ? year : year - 1;
                return startYear + "-" + (startYear + 1);
            }
        } catch (Exception ignored) {
        }
        return "2026-2027";
    }
}
