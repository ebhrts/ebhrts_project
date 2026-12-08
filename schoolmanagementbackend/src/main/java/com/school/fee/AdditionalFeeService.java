package com.school.fee;

import com.school.common.exception.ResourceNotFoundException;
import com.school.fee.dto.*;
import com.school.teacher.ClassAssignmentMatcher;
import com.school.teacher.Teacher;
import com.school.teacher.TeacherService;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class AdditionalFeeService {

    public static final List<String> ALLOWED_CATEGORIES = List.of(
            "Sports Fee",
            "Computer Fee",
            "Event Fee",
            "Examination Fee",
            "Laboratory Fee",
            "Other Fee"
    );

    public static final int DEFAULT_PAGE_SIZE = 10;

    private static final DateTimeFormatter REF_DATE_FORMAT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    private static final String UNIFIED_STUDENTS_SQL = """
            WITH unified_students AS (
                SELECT
                    s.id AS student_id,
                    COALESCE(s.admission_id, a.id) AS admission_id,
                    COALESCE(NULLIF(TRIM(s.id_card_number), ''), a.id_card_number) AS id_card_number,
                    TRIM(COALESCE(s.first_name, a.first_name, '') || ' ' || COALESCE(s.last_name, a.last_name, '')) AS student_name,
                    COALESCE(NULLIF(TRIM(s.class), ''), a.class, '') AS class_name
                FROM students s
                LEFT JOIN LATERAL (
                    SELECT a_inner.*
                    FROM admissions a_inner
                    WHERE a_inner.id = s.admission_id
                       OR (s.admission_id IS NULL AND s.id_card_number IS NOT NULL
                           AND LOWER(TRIM(a_inner.id_card_number)) = LOWER(TRIM(s.id_card_number)))
                    ORDER BY CASE WHEN a_inner.id = s.admission_id THEN 0 ELSE 1 END, a_inner.id DESC
                    LIMIT 1
                ) a ON TRUE
                WHERE LOWER(TRIM(COALESCE(a.status, ''))) NOT IN ('rejected', 'inactive', 'deleted', 'withdrawn', 'cancelled')

                UNION ALL

                SELECT
                    NULL::BIGINT AS student_id,
                    a.id AS admission_id,
                    a.id_card_number AS id_card_number,
                    TRIM(COALESCE(a.first_name, '') || ' ' || COALESCE(a.last_name, '')) AS student_name,
                    COALESCE(a.class, '') AS class_name
                FROM admissions a
                WHERE LOWER(TRIM(COALESCE(a.status, ''))) NOT IN ('rejected', 'inactive', 'deleted', 'withdrawn', 'cancelled')
                  AND NOT EXISTS (
                      SELECT 1 FROM students s
                      WHERE s.admission_id = a.id
                         OR (s.id_card_number IS NOT NULL AND LOWER(TRIM(s.id_card_number)) = LOWER(TRIM(a.id_card_number)))
                  )
            )
            """;

    private final AdditionalFeeRepository additionalFeeRepository;
    private final AdditionalFeePaymentRepository paymentRepository;
    private final TeacherService teacherService;
    private final JdbcTemplate jdbcTemplate;

    public AdditionalFeeService(
            AdditionalFeeRepository additionalFeeRepository,
            AdditionalFeePaymentRepository paymentRepository,
            TeacherService teacherService,
            JdbcTemplate jdbcTemplate) {
        this.additionalFeeRepository = additionalFeeRepository;
        this.paymentRepository = paymentRepository;
        this.teacherService = teacherService;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional(readOnly = true)
    public AdditionalFeeStudentSearchDto searchStudent(Authentication authentication, String query) {
        AccessScope scope = resolveAccessScope(authentication);
        String trimmedQuery = trimToNull(query);
        if (trimmedQuery == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please enter a Student ID, Admission ID, or ID Card Number."
            );
        }

        StudentLookupRow matched = resolveAuthorizedStudent(scope, trimmedQuery, null, null, null);
        List<AdditionalFeeDto> existingFees = matched.studentId() != null
                ? additionalFeeRepository.findByStudentIdOrderByUpdatedAtDescIdDesc(matched.studentId()).stream()
                        .map(fee -> toDto(fee, matched))
                        .toList()
                : List.of();

        return new AdditionalFeeStudentSearchDto(
                matched.studentId(),
                matched.admissionId(),
                matched.idCardNumber(),
                matched.studentName(),
                matched.className(),
                existingFees
        );
    }

    @Transactional
    public AdditionalFeeUpdateResponse updateAdditionalFee(
            Authentication authentication,
            AdditionalFeeUpdateRequest request) {
        AccessScope scope = resolveAccessScope(authentication);
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Fee update details are required.");
        }

        String category = validateCategory(request.feeCategory());
        String eventName = validateEventName(firstNonBlank(request.eventName(), request.feeName()));
        BigDecimal paymentAmount = validatePositiveAmount(request.amount(), "Amount");

        StudentLookupRow matched = resolveAuthorizedStudent(
                scope,
                request.query(),
                request.studentId(),
                request.admissionId(),
                request.idCardNumber()
        );

        Long resolvedStudentId = matched.studentId();
        if (resolvedStudentId == null) {
            if (matched.admissionId() == null) {
                throw new ResourceNotFoundException("Student record could not be resolved.");
            }
            resolvedStudentId = ensureStudentRecordFromAdmission(matched.admissionId());
            matched = new StudentLookupRow(
                    resolvedStudentId,
                    matched.admissionId(),
                    matched.idCardNumber(),
                    matched.studentName(),
                    matched.className()
            );
        }

        Optional<AdditionalFee> existingOpt = additionalFeeRepository.findByStudentAndCategoryAndName(
                resolvedStudentId,
                category,
                eventName
        );

        AdditionalFee feeRecord;
        if (existingOpt.isPresent()) {
            feeRecord = existingOpt.get();
            BigDecimal total = zero(feeRecord.getTotalFee()).setScale(2, RoundingMode.HALF_UP);
            BigDecimal alreadyPaid = zero(feeRecord.getPaidAmount()).setScale(2, RoundingMode.HALF_UP);
            BigDecimal currentDue = total.subtract(alreadyPaid).max(BigDecimal.ZERO);

            if (currentDue.compareTo(BigDecimal.ZERO) == 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "This Additional Fee record is already fully paid (Due Amount: ₹0)."
                );
            }

            if (paymentAmount.compareTo(currentDue) > 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Payment amount cannot exceed the outstanding due amount (₹" + currentDue.stripTrailingZeros().toPlainString() + ")."
                );
            }

            BigDecimal newPaid = alreadyPaid.add(paymentAmount);
            BigDecimal newDue = total.subtract(newPaid).max(BigDecimal.ZERO);
            feeRecord.setPaidAmount(newPaid);
            feeRecord.setDueAmount(newDue);
            feeRecord.setPaymentStatus(resolvePaymentStatus(newDue));
        } else {
            feeRecord = new AdditionalFee();
            feeRecord.setStudentId(resolvedStudentId);
            feeRecord.setFeeCategory(category);
            feeRecord.setFeeName(eventName);
            feeRecord.setTotalFee(paymentAmount);
            feeRecord.setPaidAmount(paymentAmount);
            feeRecord.setDueAmount(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            feeRecord.setPaymentStatus(AdditionalFee.STATUS_FULLY_PAID);
            feeRecord.setDueDate(LocalDate.now());
        }

        AdditionalFee savedFee = additionalFeeRepository.saveAndFlush(feeRecord);

        AdditionalFeePayment payment = new AdditionalFeePayment();
        payment.setAdditionalFee(savedFee);
        payment.setAmount(paymentAmount);
        payment.setPaymentDate(LocalDateTime.now());
        payment.setPaymentMode(resolvePaymentMode(request.paymentMode()));
        payment.setTransactionReference(generateTransactionReference(savedFee.getId()));
        payment.setRecordedBy(scope.username());

        AdditionalFeePayment savedPayment = paymentRepository.saveAndFlush(payment);

        return new AdditionalFeeUpdateResponse(
                toDto(savedFee, matched),
                toPaymentDto(savedPayment)
        );
    }

    @Transactional
    public AdditionalFeeDto createAdditionalFeeAssignment(
            Authentication authentication,
            CreateAdditionalFeeRequest request) {
        AccessScope scope = resolveAccessScope(authentication);
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Additional fee details are required.");
        }

        String category = validateCategory(request.feeCategory());
        String eventName = validateEventName(firstNonBlank(request.eventName(), request.feeName()));
        BigDecimal totalFee = validatePositiveAmount(request.totalFee(), "Total fee");

        StudentLookupRow matched = resolveAuthorizedStudent(
                scope,
                request.query(),
                request.studentId(),
                request.admissionId(),
                request.idCardNumber()
        );

        Long resolvedStudentId = matched.studentId();
        if (resolvedStudentId == null) {
            if (matched.admissionId() == null) {
                throw new ResourceNotFoundException("Student record could not be resolved.");
            }
            resolvedStudentId = ensureStudentRecordFromAdmission(matched.admissionId());
            matched = new StudentLookupRow(
                    resolvedStudentId,
                    matched.admissionId(),
                    matched.idCardNumber(),
                    matched.studentName(),
                    matched.className()
            );
        }

        if (additionalFeeRepository.findByStudentAndCategoryAndName(resolvedStudentId, category, eventName).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "An Additional Fee record already exists for this student, category, and event name."
            );
        }

        AdditionalFee fee = new AdditionalFee();
        fee.setStudentId(resolvedStudentId);
        fee.setFeeCategory(category);
        fee.setFeeName(eventName);
        fee.setTotalFee(totalFee);
        fee.setPaidAmount(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
        fee.setDueAmount(totalFee);
        fee.setPaymentStatus(AdditionalFee.STATUS_NOT_PAID);
        fee.setDueDate(request.dueDate());

        AdditionalFee saved = additionalFeeRepository.saveAndFlush(fee);
        return toDto(saved, matched);
    }

    @Transactional(readOnly = true)
    public AdditionalFeePageResponse getAdditionalFees(
            Authentication authentication,
            String query,
            String feeCategory,
            String paymentStatus,
            int page,
            int size) {
        AccessScope scope = resolveAccessScope(authentication);
        String trimmedQuery = trimToNull(query);
        String normalizedCategory = normalizeFilterCategory(feeCategory);
        String normalizedStatus = normalizeFilterStatus(paymentStatus);

        int pageSize = size <= 0 ? DEFAULT_PAGE_SIZE : Math.min(size, DEFAULT_PAGE_SIZE);

        List<StudentLookupRow> eligibleAuthorizedStudents = loadAuthorizedEligibleStudents(scope);
        Map<Long, StudentLookupRow> studentsById = new HashMap<>();
        for (StudentLookupRow student : eligibleAuthorizedStudents) {
            if (student.studentId() != null) {
                studentsById.put(student.studentId(), student);
            }
        }

        List<AdditionalFee> allFees = additionalFeeRepository.findAllByOrderByUpdatedAtDescIdDesc();
        List<AdditionalFeeDto> authorizedRecords = new ArrayList<>();
        for (AdditionalFee fee : allFees) {
            StudentLookupRow student = studentsById.get(fee.getStudentId());
            if (student == null) {
                continue;
            }
            authorizedRecords.add(toDto(fee, student));
        }

        List<AdditionalFeeDto> searchAndCategoryFiltered = authorizedRecords.stream()
                .filter(dto -> matchesSearchQuery(dto, trimmedQuery))
                .filter(dto -> normalizedCategory == null || dto.feeCategory().equalsIgnoreCase(normalizedCategory))
                .toList();

        long totalStudentsCount = countEligibleStudents(eligibleAuthorizedStudents, trimmedQuery);
        Set<Long> eligibleStudentIds = studentsById.keySet();
        Set<Long> fullyPaidStudentIds = resolveFullyPaidStudentIds(searchAndCategoryFiltered, eligibleStudentIds);
        long fullyPaidStudentsCount = Math.min(totalStudentsCount, fullyPaidStudentIds.size());
        long pendingStudentsCount = Math.max(0L, totalStudentsCount - fullyPaidStudentsCount);
        AdditionalFeeSummaryDto summary = new AdditionalFeeSummaryDto(
                totalStudentsCount,
                fullyPaidStudentsCount,
                pendingStudentsCount
        );

        List<AdditionalFeeDto> fullyFiltered = filterBySummaryCardStatus(
                searchAndCategoryFiltered,
                normalizedStatus,
                fullyPaidStudentIds
        );

        long totalRecords = fullyFiltered.size();
        int totalPages = Math.max(1, (int) Math.ceil(totalRecords / (double) pageSize));
        int safePage = Math.max(1, Math.min(page, totalPages));
        int fromIndex = (safePage - 1) * pageSize;
        int toIndex = Math.min(fromIndex + pageSize, fullyFiltered.size());
        List<AdditionalFeeDto> pageRecords = fromIndex < toIndex
                ? fullyFiltered.subList(fromIndex, toIndex)
                : List.of();

        return new AdditionalFeePageResponse(
                pageRecords,
                summary,
                totalRecords,
                safePage,
                pageSize,
                totalPages
        );
    }

    @Transactional(readOnly = true)
    public AdditionalFeeDetailsDto getAdditionalFeeDetails(
            Authentication authentication,
            Long additionalFeeId) {
        AccessScope scope = resolveAccessScope(authentication);
        AdditionalFee fee = additionalFeeRepository.findById(additionalFeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Additional fee record not found: " + additionalFeeId));

        StudentLookupRow student = loadStudentById(fee.getStudentId());
        if (student == null) {
            throw new ResourceNotFoundException("Student record not found for additional fee: " + additionalFeeId);
        }

        if (!scope.isAdmin() && !matchesAssignedClass(student.className(), scope.assignedClass())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You do not have permission to access Additional Fee records outside your assigned class."
            );
        }

        List<AdditionalFeePaymentDto> payments = paymentRepository
                .findByAdditionalFee_IdOrderByPaymentDateDescIdDesc(additionalFeeId)
                .stream()
                .map(this::toPaymentDto)
                .toList();

        return new AdditionalFeeDetailsDto(toDto(fee, student), payments);
    }

    @Transactional(readOnly = true)
    public List<AdditionalFeePaymentDto> getPaymentHistory(
            Authentication authentication,
            Long additionalFeeId) {
        return getAdditionalFeeDetails(authentication, additionalFeeId).payments();
    }

    private AccessScope resolveAccessScope(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || trimToNull(authentication.getName()) == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }

        String username = authentication.getName().trim();
        boolean isAdmin = hasRole(authentication, "ROLE_ADMIN") || hasRole(authentication, "ROLE_SUPER_ADMIN");
        if (isAdmin) {
            return AccessScope.admin(username);
        }

        if (!hasRole(authentication, "ROLE_TEACHER")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied.");
        }

        Teacher teacher = teacherService.getTeacherByEmployeeCode(username);
        if (teacher == null || teacher.getClassTeacherFor() == null || teacher.getClassTeacherFor().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only assigned class teachers or administrators can access Additional Fees."
            );
        }

        return AccessScope.classTeacher(username, teacher.getClassTeacherFor().trim());
    }

    private StudentLookupRow resolveAuthorizedStudent(
            AccessScope scope,
            String query,
            String studentId,
            String admissionId,
            String idCardNumber) {
        String trimmedQuery = trimToNull(query);
        String trimmedStudentId = trimToNull(studentId);
        String trimmedAdmissionId = trimToNull(admissionId);
        String trimmedIdCardNumber = trimToNull(idCardNumber);

        if (trimmedQuery == null && trimmedStudentId == null && trimmedAdmissionId == null && trimmedIdCardNumber == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please enter a Student ID, Admission ID, or ID Card Number."
            );
        }

        List<StudentLookupRow> matches = findMatchingStudents(
                trimmedQuery,
                trimmedStudentId,
                trimmedAdmissionId,
                trimmedIdCardNumber
        );

        if (matches.isEmpty()) {
            throw new ResourceNotFoundException("No student found matching the provided identifier.");
        }

        List<StudentLookupRow> authorizedMatches = scope.isAdmin()
                ? matches
                : matches.stream()
                        .filter(row -> matchesAssignedClass(row.className(), scope.assignedClass()))
                        .toList();

        if (authorizedMatches.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You do not have permission to access students outside your assigned class (" + scope.assignedClass() + ")."
            );
        }

        return pickBestStudentMatch(authorizedMatches, trimmedQuery);
    }

    private List<StudentLookupRow> findMatchingStudents(
            String query,
            String studentId,
            String admissionId,
            String idCardNumber) {
        StringBuilder sql = new StringBuilder(UNIFIED_STUDENTS_SQL)
                .append("SELECT * FROM unified_students WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (query != null) {
            Long parsedQuery = parsePositiveLongOrNull(query);
            if (parsedQuery != null) {
                sql.append(" AND (student_id = ? OR admission_id = ? OR LOWER(TRIM(COALESCE(id_card_number, ''))) = LOWER(?))");
                params.add(parsedQuery);
                params.add(parsedQuery);
                params.add(query);
            } else {
                sql.append(" AND LOWER(TRIM(COALESCE(id_card_number, ''))) = LOWER(?)");
                params.add(query);
            }
        }

        if (studentId != null) {
            Long parsedStudentId = parsePositiveLongOrNull(studentId);
            if (parsedStudentId == null) {
                return List.of();
            }
            sql.append(" AND student_id = ?");
            params.add(parsedStudentId);
        }

        if (admissionId != null) {
            Long parsedAdmissionId = parsePositiveLongOrNull(admissionId);
            if (parsedAdmissionId == null) {
                return List.of();
            }
            sql.append(" AND admission_id = ?");
            params.add(parsedAdmissionId);
        }

        if (idCardNumber != null) {
            sql.append(" AND LOWER(TRIM(COALESCE(id_card_number, ''))) = LOWER(?)");
            params.add(idCardNumber);
        }

        sql.append(" ORDER BY COALESCE(student_id, 999999999), COALESCE(admission_id, 999999999)");

        return jdbcTemplate.query(sql.toString(), this::mapStudentLookupRow, params.toArray());
    }

    private StudentLookupRow pickBestStudentMatch(List<StudentLookupRow> matches, String query) {
        if (matches.size() == 1 || query == null) {
            return matches.get(0);
        }
        Long parsedQuery = parsePositiveLongOrNull(query);
        if (parsedQuery != null) {
            for (StudentLookupRow row : matches) {
                if (parsedQuery.equals(row.studentId())) {
                    return row;
                }
            }
        }
        for (StudentLookupRow row : matches) {
            if (row.idCardNumber() != null && row.idCardNumber().trim().equalsIgnoreCase(query)) {
                return row;
            }
        }
        for (StudentLookupRow row : matches) {
            if (parsedQuery != null && parsedQuery.equals(row.admissionId())) {
                return row;
            }
        }
        return matches.get(0);
    }

    private List<StudentLookupRow> loadAuthorizedEligibleStudents(AccessScope scope) {
        List<StudentLookupRow> rows = jdbcTemplate.query(
                UNIFIED_STUDENTS_SQL + "SELECT * FROM unified_students",
                this::mapStudentLookupRow
        );
        Map<String, StudentLookupRow> uniqueByIdentity = new LinkedHashMap<>();
        for (StudentLookupRow row : rows) {
            if (!scope.isAdmin() && !matchesAssignedClass(row.className(), scope.assignedClass())) {
                continue;
            }
            String key = buildStudentIdentityKey(row);
            if (key != null) {
                uniqueByIdentity.putIfAbsent(key, row);
            }
        }
        return List.copyOf(uniqueByIdentity.values());
    }

    private String buildStudentIdentityKey(StudentLookupRow row) {
        if (row.studentId() != null) {
            return "S:" + row.studentId();
        }
        if (row.admissionId() != null) {
            return "A:" + row.admissionId();
        }
        String card = trimToNull(row.idCardNumber());
        return card != null ? "C:" + card.toLowerCase(Locale.ROOT) : null;
    }

    private long countEligibleStudents(List<StudentLookupRow> eligibleStudents, String query) {
        Set<String> uniqueKeys = new LinkedHashSet<>();
        for (StudentLookupRow student : eligibleStudents) {
            if (matchesLookupSearchQuery(student, query)) {
                String key = buildStudentIdentityKey(student);
                if (key != null) {
                    uniqueKeys.add(key);
                }
            }
        }
        return uniqueKeys.size();
    }

    private StudentLookupRow loadStudentById(Long studentId) {
        List<StudentLookupRow> rows = jdbcTemplate.query(
                UNIFIED_STUDENTS_SQL + "SELECT * FROM unified_students WHERE student_id = ?",
                this::mapStudentLookupRow,
                studentId
        );
        return rows.isEmpty() ? null : rows.get(0);
    }

    private Long ensureStudentRecordFromAdmission(Long admissionId) {
        Long existingId = jdbcTemplate.query(
                "SELECT id FROM students WHERE admission_id = ? LIMIT 1",
                rs -> rs.next() ? rs.getLong("id") : null,
                admissionId
        );
        if (existingId != null) {
            return existingId;
        }

        Long existingByIdCard = jdbcTemplate.query(
                """
                SELECT s.id
                FROM students s
                JOIN admissions a ON a.id = ?
                WHERE s.id_card_number IS NOT NULL
                  AND LOWER(TRIM(s.id_card_number)) = LOWER(TRIM(a.id_card_number))
                LIMIT 1
                """,
                rs -> rs.next() ? rs.getLong("id") : null,
                admissionId
        );
        if (existingByIdCard != null) {
            jdbcTemplate.update(
                    "UPDATE students SET admission_id = ? WHERE id = ? AND admission_id IS NULL",
                    admissionId,
                    existingByIdCard
            );
            return existingByIdCard;
        }

        return jdbcTemplate.queryForObject("""
                INSERT INTO students (
                    first_name,
                    last_name,
                    date_of_birth,
                    gender,
                    address,
                    father_name,
                    mother_name,
                    admission_id,
                    id_card_number,
                    phone_number,
                    password,
                    class
                )
                SELECT
                    a.first_name,
                    a.last_name,
                    a.date_of_birth,
                    a.gender,
                    a.address,
                    a.father_name,
                    a.mother_name,
                    a.id,
                    a.id_card_number,
                    a.phone_number,
                    a.password,
                    a.class
                FROM admissions a
                WHERE a.id = ?
                RETURNING id
                """, Long.class, admissionId);
    }

    private Set<Long> resolveFullyPaidStudentIds(
            List<AdditionalFeeDto> records,
            Set<Long> eligibleStudentIds) {
        Map<Long, List<AdditionalFeeDto>> byStudent = new LinkedHashMap<>();
        for (AdditionalFeeDto dto : records) {
            if (dto.studentId() != null && eligibleStudentIds.contains(dto.studentId())) {
                byStudent.computeIfAbsent(dto.studentId(), k -> new ArrayList<>()).add(dto);
            }
        }
        Set<Long> fullyPaidStudentIds = new HashSet<>();
        for (Map.Entry<Long, List<AdditionalFeeDto>> entry : byStudent.entrySet()) {
            boolean allFullyPaid = !entry.getValue().isEmpty() && entry.getValue().stream()
                    .allMatch(fee -> AdditionalFee.STATUS_FULLY_PAID.equalsIgnoreCase(fee.paymentStatus())
                            && fee.paidAmount() != null
                            && fee.paidAmount().compareTo(BigDecimal.ZERO) > 0
                            && fee.dueAmount() != null
                            && fee.dueAmount().compareTo(BigDecimal.ZERO) == 0);
            if (allFullyPaid) {
                fullyPaidStudentIds.add(entry.getKey());
            }
        }
        return fullyPaidStudentIds;
    }

    private List<AdditionalFeeDto> filterBySummaryCardStatus(
            List<AdditionalFeeDto> records,
            String normalizedStatus,
            Set<Long> fullyPaidStudentIds) {
        if (normalizedStatus == null) {
            return records;
        }
        if (AdditionalFee.STATUS_FULLY_PAID.equalsIgnoreCase(normalizedStatus)) {
            return records.stream()
                    .filter(dto -> dto.studentId() != null
                            && fullyPaidStudentIds.contains(dto.studentId())
                            && dto.dueAmount() != null
                            && dto.dueAmount().compareTo(BigDecimal.ZERO) == 0)
                    .toList();
        }
        return records.stream()
                .filter(dto -> dto.dueAmount() != null
                        && dto.dueAmount().compareTo(BigDecimal.ZERO) > 0)
                .toList();
    }

    private boolean matchesLookupSearchQuery(StudentLookupRow row, String query) {
        if (query == null) {
            return true;
        }
        return matchesSearchFields(row.studentId(), row.admissionId(), row.idCardNumber(), row.studentName(), query);
    }

    private boolean matchesSearchQuery(AdditionalFeeDto dto, String query) {
        if (query == null) {
            return true;
        }
        return matchesSearchFields(dto.studentId(), dto.admissionId(), dto.idCardNumber(), dto.studentName(), query);
    }

    private boolean matchesSearchFields(
            Long studentId,
            Long admissionId,
            String idCardNumber,
            String studentName,
            String query) {
        String lower = query.toLowerCase();
        Long numericQuery = parsePositiveLongOrNull(query);

        if (numericQuery != null) {
            if (numericQuery.equals(studentId) || numericQuery.equals(admissionId)) {
                return true;
            }
        }
        if (idCardNumber != null && idCardNumber.toLowerCase().contains(lower)) {
            return true;
        }
        return studentName != null && studentName.toLowerCase().contains(lower);
    }

    private String validateCategory(String rawCategory) {
        String trimmed = trimToNull(rawCategory);
        if (trimmed == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Fee Category is required.");
        }
        for (String allowed : ALLOWED_CATEGORIES) {
            if (allowed.equalsIgnoreCase(trimmed)) {
                return allowed;
            }
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Fee Category: " + trimmed);
    }

    private String firstNonBlank(String primary, String fallback) {
        String first = trimToNull(primary);
        return first != null ? first : trimToNull(fallback);
    }

    private String validateEventName(String rawName) {
        String trimmed = trimToNull(rawName);
        if (trimmed == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Event Name is required.");
        }
        if (trimmed.length() > 150) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Event Name must not exceed 150 characters.");
        }
        return trimmed;
    }

    private BigDecimal validatePositiveAmount(BigDecimal rawAmount, String fieldName) {
        if (rawAmount == null || rawAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    fieldName + " must be greater than zero."
            );
        }
        return rawAmount.setScale(2, RoundingMode.HALF_UP);
    }

    private String normalizeFilterCategory(String rawCategory) {
        String trimmed = trimToNull(rawCategory);
        if (trimmed == null || "All Categories".equalsIgnoreCase(trimmed) || "All".equalsIgnoreCase(trimmed)) {
            return null;
        }
        return validateCategory(trimmed);
    }

    private String normalizeFilterStatus(String rawStatus) {
        String trimmed = trimToNull(rawStatus);
        if (trimmed == null || "All".equalsIgnoreCase(trimmed) || "All Statuses".equalsIgnoreCase(trimmed)) {
            return null;
        }
        if (AdditionalFee.STATUS_FULLY_PAID.equalsIgnoreCase(trimmed)) {
            return AdditionalFee.STATUS_FULLY_PAID;
        }
        if (AdditionalFee.STATUS_NOT_PAID.equalsIgnoreCase(trimmed) || "Pending".equalsIgnoreCase(trimmed)) {
            return AdditionalFee.STATUS_NOT_PAID;
        }
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Payment Status must be All, Fully Paid, Pending, or Not Paid."
        );
    }

    private String resolvePaymentStatus(BigDecimal dueAmount) {
        return dueAmount.compareTo(BigDecimal.ZERO) == 0
                ? AdditionalFee.STATUS_FULLY_PAID
                : AdditionalFee.STATUS_NOT_PAID;
    }

    private String resolvePaymentMode(String rawMode) {
        String trimmed = trimToNull(rawMode);
        return trimmed != null ? trimmed : "Recorded";
    }

    private String generateTransactionReference(Long additionalFeeId) {
        String timestamp = LocalDateTime.now().format(REF_DATE_FORMAT);
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "ADD-" + (additionalFeeId != null ? additionalFeeId : 0) + "-" + timestamp + "-" + suffix;
    }

    private AdditionalFeeDto toDto(AdditionalFee fee, StudentLookupRow student) {
        BigDecimal total = zero(fee.getTotalFee()).setScale(2, RoundingMode.HALF_UP);
        BigDecimal paid = zero(fee.getPaidAmount()).setScale(2, RoundingMode.HALF_UP);
        BigDecimal due = total.subtract(paid).max(BigDecimal.ZERO);
        String status = resolvePaymentStatus(due);

        return new AdditionalFeeDto(
                fee.getId(),
                student.studentId(),
                student.admissionId(),
                student.idCardNumber(),
                student.studentName(),
                student.className(),
                fee.getFeeCategory(),
                fee.getFeeName(),
                total,
                paid,
                due,
                status,
                fee.getDueDate(),
                fee.getUpdatedAt()
        );
    }

    private AdditionalFeePaymentDto toPaymentDto(AdditionalFeePayment payment) {
        return new AdditionalFeePaymentDto(
                payment.getId(),
                payment.getAdditionalFee().getId(),
                zero(payment.getAmount()).setScale(2, RoundingMode.HALF_UP),
                payment.getPaymentDate(),
                payment.getPaymentMode(),
                payment.getTransactionReference(),
                payment.getRecordedBy()
        );
    }

    private StudentLookupRow mapStudentLookupRow(ResultSet rs, int rowNum) throws SQLException {
        long rawStudentId = rs.getLong("student_id");
        Long studentId = rs.wasNull() ? null : rawStudentId;

        long rawAdmissionId = rs.getLong("admission_id");
        Long admissionId = rs.wasNull() ? null : rawAdmissionId;

        return new StudentLookupRow(
                studentId,
                admissionId,
                rs.getString("id_card_number"),
                rs.getString("student_name"),
                rs.getString("class_name")
        );
    }

    static boolean matchesAssignedClass(String studentClass, String assignedClass) {
        return ClassAssignmentMatcher.matchesAssignedClass(studentClass, assignedClass);
    }

    private boolean hasRole(Authentication authentication, String role) {
        return authentication.getAuthorities().stream()
                .anyMatch(a -> role.equalsIgnoreCase(a.getAuthority()));
    }

    private BigDecimal zero(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private Long parsePositiveLongOrNull(String value) {
        try {
            long parsed = Long.parseLong(value);
            return parsed > 0 ? parsed : null;
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private record AccessScope(String username, boolean isAdmin, String assignedClass) {
        static AccessScope admin(String username) {
            return new AccessScope(username, true, null);
        }

        static AccessScope classTeacher(String username, String assignedClass) {
            return new AccessScope(username, false, assignedClass);
        }
    }

    private record StudentLookupRow(
            Long studentId,
            Long admissionId,
            String idCardNumber,
            String studentName,
            String className
    ) {}
}
