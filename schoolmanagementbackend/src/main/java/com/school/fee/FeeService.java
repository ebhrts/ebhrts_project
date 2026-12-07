package com.school.fee;

import com.school.common.exception.ResourceNotFoundException;
import com.school.fee.dto.*;
import com.school.student.Student;
import com.school.student.StudentRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class FeeService {

    private static final ZoneId IST_ZONE = ZoneId.of("Asia/Kolkata");

    private static final String UNIFIED_STUDENT_FEE_CTE = """
            WITH latest_fees AS (
                SELECT DISTINCT ON (student_id)
                    id AS fee_id,
                    student_id,
                    academic_year,
                    tuition_fee,
                    transport_fee,
                    total_fee,
                    term_1_paid,
                    term_2_paid,
                    term_3_paid,
                    term_4_paid
                FROM fees
                ORDER BY student_id, id DESC
            ),
            distinct_student_events AS (
                SELECT DISTINCT
                    af.student_id,
                    TRIM(af.fee_name)::TEXT AS event_name
                FROM additional_fees af
                WHERE af.fee_name IS NOT NULL
                  AND TRIM(af.fee_name) <> ''
            ),
            student_events AS (
                SELECT
                    dse.student_id,
                    NULLIF(STRING_AGG(dse.event_name, ', ' ORDER BY dse.event_name), '')::TEXT AS event_name
                FROM distinct_student_events dse
                GROUP BY dse.student_id
            ),
            unified_students AS (
                SELECT
                    s.id::BIGINT AS student_id,
                    COALESCE(s.admission_id, a.id)::BIGINT AS admission_id,
                    COALESCE(NULLIF(TRIM(s.id_card_number), ''), a.id_card_number)::VARCHAR AS id_card_number,
                    TRIM(COALESCE(s.first_name, a.first_name, '') || ' ' || COALESCE(s.last_name, a.last_name, ''))::TEXT AS student_name,
                    COALESCE(NULLIF(TRIM(s.class), ''), a.class, '')::VARCHAR AS class_name,
                    lf.fee_id::BIGINT AS fee_id,
                    lf.academic_year::VARCHAR AS academic_year,
                    COALESCE(lf.tuition_fee, 0)::NUMERIC(12,2) AS tuition_fee,
                    COALESCE(lf.transport_fee, 0)::NUMERIC(12,2) AS transport_fee,
                    COALESCE(lf.total_fee, 0)::NUMERIC(12,2) AS total_fee,
                    COALESCE(lf.term_1_paid, 0)::NUMERIC(12,2) AS term_1_paid,
                    COALESCE(lf.term_2_paid, 0)::NUMERIC(12,2) AS term_2_paid,
                    COALESCE(lf.term_3_paid, 0)::NUMERIC(12,2) AS term_3_paid,
                    COALESCE(lf.term_4_paid, 0)::NUMERIC(12,2) AS term_4_paid,
                    se.event_name::TEXT AS event_name
                FROM students s
                LEFT JOIN admissions a
                    ON s.admission_id = a.id
                    OR (s.admission_id IS NULL AND s.id_card_number IS NOT NULL AND LOWER(TRIM(s.id_card_number)) = LOWER(TRIM(a.id_card_number)))
                LEFT JOIN latest_fees lf
                    ON lf.student_id = s.id
                LEFT JOIN student_events se
                    ON se.student_id = s.id

                UNION ALL

                SELECT
                    NULL::BIGINT AS student_id,
                    a.id::BIGINT AS admission_id,
                    a.id_card_number::VARCHAR AS id_card_number,
                    TRIM(COALESCE(a.first_name, '') || ' ' || COALESCE(a.last_name, ''))::TEXT AS student_name,
                    COALESCE(a.class, '')::VARCHAR AS class_name,
                    NULL::BIGINT AS fee_id,
                    NULL::VARCHAR AS academic_year,
                    0::NUMERIC(12,2) AS tuition_fee,
                    0::NUMERIC(12,2) AS transport_fee,
                    0::NUMERIC(12,2) AS total_fee,
                    0::NUMERIC(12,2) AS term_1_paid,
                    0::NUMERIC(12,2) AS term_2_paid,
                    0::NUMERIC(12,2) AS term_3_paid,
                    0::NUMERIC(12,2) AS term_4_paid,
                    NULL::TEXT AS event_name
                FROM admissions a
                WHERE NOT EXISTS (
                    SELECT 1 FROM students s
                    WHERE s.admission_id = a.id
                       OR (s.id_card_number IS NOT NULL AND LOWER(TRIM(s.id_card_number)) = LOWER(TRIM(a.id_card_number)))
                )
            )
            """;

    private final FeeRepository feeRepository;
    private final FeePaymentRepository paymentRepository;
    private final JdbcTemplate jdbcTemplate;
    private final AdditionalFeePaymentRepository additionalFeePaymentRepository;
    private final StudentRepository studentRepository;
    private final PlatformTransactionManager transactionManager;
    private volatile boolean paidAtColumnEnsured;

    public FeeService(
            FeeRepository feeRepository,
            FeePaymentRepository paymentRepository) {
        this(feeRepository, paymentRepository, null, null, null, null);
    }

    public FeeService(
            FeeRepository feeRepository,
            FeePaymentRepository paymentRepository,
            JdbcTemplate jdbcTemplate) {
        this(feeRepository, paymentRepository, jdbcTemplate, null, null, null);
    }

    public FeeService(
            FeeRepository feeRepository,
            FeePaymentRepository paymentRepository,
            JdbcTemplate jdbcTemplate,
            AdditionalFeePaymentRepository additionalFeePaymentRepository,
            StudentRepository studentRepository) {
        this(feeRepository, paymentRepository, jdbcTemplate, additionalFeePaymentRepository, studentRepository, null);
    }

    @Autowired
    public FeeService(
            FeeRepository feeRepository,
            FeePaymentRepository paymentRepository,
            JdbcTemplate jdbcTemplate,
            AdditionalFeePaymentRepository additionalFeePaymentRepository,
            StudentRepository studentRepository,
            PlatformTransactionManager transactionManager) {
        this.feeRepository = feeRepository;
        this.paymentRepository = paymentRepository;
        this.jdbcTemplate = jdbcTemplate;
        this.additionalFeePaymentRepository = additionalFeePaymentRepository;
        this.studentRepository = studentRepository;
        this.transactionManager = transactionManager;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onApplicationReady() {
        ensurePaidAtColumnExists();
    }

    private void ensurePaidAtColumnExists() {
        if (paidAtColumnEnsured || jdbcTemplate == null || transactionManager == null) {
            return;
        }
        synchronized (this) {
            if (paidAtColumnEnsured) {
                return;
            }
            TransactionTemplate txTemplate = new TransactionTemplate(transactionManager);
            txTemplate.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
            txTemplate.setReadOnly(false);
            txTemplate.executeWithoutResult(status -> {
                jdbcTemplate.execute("ALTER TABLE fee_payments ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP");
                jdbcTemplate.execute("ALTER TABLE fee_payments ADD COLUMN IF NOT EXISTS recorded_by VARCHAR(120)");
                jdbcTemplate.execute("ALTER TABLE fee_payments ADD COLUMN IF NOT EXISTS request_id VARCHAR(100)");
                jdbcTemplate.execute("ALTER TABLE fee_payments ADD COLUMN IF NOT EXISTS payment_status VARCHAR(30) DEFAULT 'Success'");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_fee_payments_request_id ON fee_payments (request_id)");
            });
            paidAtColumnEnsured = true;
        }
    }

    private BigDecimal zero(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private BigDecimal resolveEffectiveTuition(
            BigDecimal rawTuition,
            BigDecimal transportFee,
            BigDecimal totalFee) {
        BigDecimal tuition = zero(rawTuition);
        if (tuition.compareTo(BigDecimal.ZERO) == 0 && totalFee.compareTo(transportFee) > 0) {
            return totalFee.subtract(transportFee);
        }
        return tuition;
    }

    private BigDecimal calculatePaid(Fee fee) {
        return zero(fee.getTerm1Paid())
                .add(zero(fee.getTerm2Paid()))
                .add(zero(fee.getTerm3Paid()))
                .add(zero(fee.getTerm4Paid()));
    }

    private StudentFeeDto toDto(Fee fee) {
        BigDecimal term1 = zero(fee.getTerm1Paid());
        BigDecimal term2 = zero(fee.getTerm2Paid());
        BigDecimal term3 = zero(fee.getTerm3Paid());
        BigDecimal term4 = zero(fee.getTerm4Paid());
        BigDecimal paid = term1.add(term2).add(term3).add(term4);
        BigDecimal transport = zero(fee.getTransportFee());
        BigDecimal total = zero(fee.getTotalFee());
        BigDecimal tuition = resolveEffectiveTuition(fee.getTuitionFee(), transport, total);
        BigDecimal pending = total.subtract(paid);

        List<FeePayment> sortedPayments = loadSortedSuccessfulFeePayments(fee.getId());
        Map<Integer, LocalDate> termDates = new HashMap<>();
        Map<Integer, LocalDateTime> termDateTimes = new HashMap<>();
        Map<Integer, List<PaymentResponseDto>> termPaymentsMap = new HashMap<>();
        for (int term = 1; term <= 4; term++) {
            termPaymentsMap.put(term, new ArrayList<>());
        }
        for (FeePayment payment : sortedPayments) {
            int termNum = payment.getTermNumber();
            if (termNum < 1 || termNum > 4) {
                continue;
            }
            termPaymentsMap.get(termNum).add(toPaymentDto(payment));
            termDates.merge(
                    termNum,
                    payment.getPaymentDate(),
                    (existing, candidate) -> candidate.isAfter(existing) ? candidate : existing
            );
            if (payment.getPaidAt() != null) {
                termDateTimes.merge(
                        termNum,
                        payment.getPaidAt(),
                        (existing, candidate) -> candidate.isAfter(existing) ? candidate : existing
                );
            }
        }

        LocalDateTime overallLastPaymentDateTime = fee.getStudentId() != null
                ? getStudentOverallLastPaymentDateTime(fee.getStudentId())
                : null;
        LocalDate overallLastPaymentDate = overallLastPaymentDateTime != null
                ? overallLastPaymentDateTime.toLocalDate()
                : (fee.getStudentId() != null ? getStudentOverallLastPaymentDate(fee.getStudentId()) : null);

        return new StudentFeeDto(
                fee.getId(),
                fee.getStudentId(),
                fee.getAcademicYear(),
                tuition,
                transport,
                total,
                term1,
                term2,
                term3,
                term4,
                paid,
                pending,
                termDates.get(1),
                termDates.get(2),
                termDates.get(3),
                termDates.get(4),
                overallLastPaymentDate,
                termDateTimes.get(1),
                termDateTimes.get(2),
                termDateTimes.get(3),
                termDateTimes.get(4),
                overallLastPaymentDateTime,
                List.copyOf(termPaymentsMap.get(1)),
                List.copyOf(termPaymentsMap.get(2)),
                List.copyOf(termPaymentsMap.get(3)),
                List.copyOf(termPaymentsMap.get(4))
        );
    }

    private List<FeePayment> loadSortedSuccessfulFeePayments(Long feeId) {
        if (feeId == null || paymentRepository == null) {
            return List.of();
        }
        ensurePaidAtColumnExists();
        List<FeePayment> rawPayments = paymentRepository.findByFee_IdOrderByPaymentDateDescIdDesc(feeId);
        if (rawPayments == null || rawPayments.isEmpty()) {
            rawPayments = paymentRepository.findByFee_Id(feeId);
        }
        if (rawPayments == null || rawPayments.isEmpty()) {
            return List.of();
        }
        return rawPayments.stream()
                .filter(p -> p != null
                        && p.getTermNumber() != null
                        && p.getPaymentDate() != null
                        && p.getAmount() != null
                        && p.getAmount().compareTo(BigDecimal.ZERO) > 0
                        && isSuccessfulPaymentStatus(p.getPaymentStatus()))
                .sorted(Comparator
                        .comparing(FeeService::resolvePaymentTimestampForSort, Comparator.reverseOrder())
                        .thenComparing(FeePayment::getId, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    private static boolean isSuccessfulPaymentStatus(String status) {
        if (status == null || status.isBlank()) {
            return true;
        }
        String normalized = status.trim().toUpperCase();
        return !"FAILED".equals(normalized)
                && !"FAIL".equals(normalized)
                && !"PENDING".equals(normalized)
                && !"CANCELLED".equals(normalized);
    }

    private static LocalDateTime resolvePaymentTimestampForSort(FeePayment payment) {
        if (payment.getPaidAt() != null) {
            return payment.getPaidAt();
        }
        return payment.getPaymentDate().atStartOfDay();
    }

    @Transactional(readOnly = true)
    public LocalDate getStudentOverallLastPaymentDate(Long studentId) {
        if (studentId == null) {
            return null;
        }
        ensurePaidAtColumnExists();
        LocalDate latest = null;
        if (paymentRepository != null) {
            Optional<LocalDate> feePaymentDate = paymentRepository.findLatestPaymentDateByStudentId(studentId);
            if (feePaymentDate != null && feePaymentDate.isPresent()) {
                latest = feePaymentDate.get();
            }
        }
        if (additionalFeePaymentRepository != null) {
            Optional<LocalDate> additionalDate = additionalFeePaymentRepository
                    .findLatestPaymentDateByStudentId(studentId)
                    .map(LocalDateTime::toLocalDate);
            if (additionalDate != null && additionalDate.isPresent()) {
                LocalDate candidate = additionalDate.get();
                if (latest == null || candidate.isAfter(latest)) {
                    latest = candidate;
                }
            }
        }
        return latest;
    }

    @Transactional(readOnly = true)
    public LocalDateTime getStudentOverallLastPaymentDateTime(Long studentId) {
        if (studentId == null) {
            return null;
        }
        ensurePaidAtColumnExists();
        LocalDateTime latest = null;
        if (paymentRepository != null) {
            Optional<LocalDateTime> paidAt = paymentRepository.findLatestPaidAtByStudentId(studentId);
            if (paidAt != null && paidAt.isPresent()) {
                latest = paidAt.get();
            } else {
                Optional<LocalDate> legacyDate = paymentRepository.findLatestPaymentDateByStudentId(studentId);
                if (legacyDate != null && legacyDate.isPresent()) {
                    latest = legacyDate.get().atStartOfDay();
                }
            }
        }
        if (additionalFeePaymentRepository != null) {
            Optional<LocalDateTime> additionalDateTime = additionalFeePaymentRepository.findLatestPaymentDateByStudentId(studentId);
            if (additionalDateTime != null && additionalDateTime.isPresent()) {
                LocalDateTime candidate = additionalDateTime.get();
                if (latest == null || candidate.isAfter(latest)) {
                    latest = candidate;
                }
            }
        }
        return latest;
    }

    @Transactional(readOnly = true)
    public StudentLastPaymentDateDto getMyLastPaymentDate(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || trimToNull(authentication.getName()) == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        boolean isStudent = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_STUDENT".equalsIgnoreCase(a.getAuthority()));
        if (!isStudent) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only students can view their personal payment dates.");
        }
        if (studentRepository == null) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Student repository unavailable.");
        }
        String identifier = authentication.getName().trim();
        Student student = studentRepository.findByIdCardNumber(identifier)
                .orElseThrow(() -> new ResourceNotFoundException("Student record not found for ID: " + identifier));
        LocalDateTime latestDateTime = getStudentOverallLastPaymentDateTime(student.getId());
        LocalDate latestDate = latestDateTime != null
                ? latestDateTime.toLocalDate()
                : getStudentOverallLastPaymentDate(student.getId());
        return new StudentLastPaymentDateDto(student.getId(), latestDate, latestDateTime);
    }

    @Transactional(readOnly = true)
    public List<StudentFeeDto> getAllFees() {
        return feeRepository.findAll()
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public StudentFeeDto getFeeById(Long id) {
        return toDto(findFee(id));
    }

    @Transactional(readOnly = true)
    public List<StudentFeeDto> getStudentFees(Long studentId) {
        return getStudentFees(studentId, null);
    }

    @Transactional(readOnly = true)
    public List<StudentFeeDto> getStudentFees(Long studentId, Authentication authentication) {
        enforceStudentRecordOwnership(studentId, authentication);
        return feeRepository.findByStudentId(studentId)
                .stream()
                .sorted(Comparator.comparing(Fee::getId, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public StudentFeeDto createFee(CreateFeeRequest request) {

        if (request == null || request.studentId() == null ||
                request.academicYear() == null ||
                request.academicYear().isBlank()) {
            throw new IllegalArgumentException(
                    "Student ID and academic year are required");
        }

        validateAmount(request.tuitionFee(), "Tuition fee");
        validateAmount(request.transportFee(), "Transport fee");

        if (!feeRepository.findByStudentIdAndAcademicYear(
                request.studentId(),
                request.academicYear()).isEmpty()) {
            throw new IllegalArgumentException(
                    "Fee record already exists for this student and academic year");
        }

        Fee fee = new Fee();
        fee.setStudentId(request.studentId());
        fee.setAcademicYear(request.academicYear());
        fee.setTuitionFee(request.tuitionFee());
        fee.setTransportFee(request.transportFee());

        fee.setTotalFee(
                request.tuitionFee().add(request.transportFee()));

        fee.setTerm1Paid(BigDecimal.ZERO);
        fee.setTerm2Paid(BigDecimal.ZERO);
        fee.setTerm3Paid(BigDecimal.ZERO);
        fee.setTerm4Paid(BigDecimal.ZERO);

        return toDto(feeRepository.save(fee));
    }

    @Transactional
    public StudentFeeDto updateFee(
            Long id,
            UpdateFeeRequest request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Fee update details are required");
        }

        Fee fee = findFee(id);

        validateAmount(request.tuitionFee(), "Tuition fee");
        validateAmount(request.transportFee(), "Transport fee");

        BigDecimal newTotal = request.tuitionFee()
                .add(request.transportFee());

        if (newTotal.compareTo(calculatePaid(fee)) < 0) {
            throw new IllegalArgumentException(
                    "Total fee cannot be less than the amount already paid");
        }

        fee.setTuitionFee(request.tuitionFee());
        fee.setTransportFee(request.transportFee());
        fee.setTotalFee(newTotal);

        return toDto(feeRepository.save(fee));
    }

    @Transactional
    public PaymentResponseDto addPayment(
            Long feeId,
            PaymentRequest request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Payment details are required");
        }

        Fee fee = findFee(feeId);

        if (request.termNumber() == null ||
                request.termNumber() < 1 ||
                request.termNumber() > 4) {
            throw new IllegalArgumentException(
                    "Term number must be between 1 and 4");
        }

        if (request.amount() == null ||
                request.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException(
                    "Payment amount must be greater than zero");
        }

        if (request.paymentMethod() == null ||
                request.paymentMethod().isBlank()) {
            throw new IllegalArgumentException(
                    "Payment method is required");
        }

        BigDecimal pending = zero(fee.getTotalFee())
                .subtract(calculatePaid(fee));

        if (request.amount().compareTo(pending) > 0) {
            throw new IllegalArgumentException(
                    "Payment exceeds pending fee amount");
        }

        switch (request.termNumber()) {
            case 1 -> fee.setTerm1Paid(
                    zero(fee.getTerm1Paid()).add(request.amount()));

            case 2 -> fee.setTerm2Paid(
                    zero(fee.getTerm2Paid()).add(request.amount()));

            case 3 -> fee.setTerm3Paid(
                    zero(fee.getTerm3Paid()).add(request.amount()));

            case 4 -> fee.setTerm4Paid(
                    zero(fee.getTerm4Paid()).add(request.amount()));

            default -> throw new IllegalArgumentException(
                    "Invalid term number");
        }

        feeRepository.save(fee);

        ensurePaidAtColumnExists();
        LocalDateTime now = LocalDateTime.now(IST_ZONE);
        FeePayment payment = new FeePayment();
        payment.setFee(fee);
        payment.setTermNumber(request.termNumber());
        payment.setAmount(request.amount());
        payment.setPaymentDate(now.toLocalDate());
        payment.setPaidAt(now);
        payment.setPaymentMethod(request.paymentMethod().trim());
        payment.setPaymentStatus("Success");

        FeePayment savedPayment =
                paymentRepository.save(payment);

        return toPaymentDto(savedPayment);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponseDto> getPaymentHistory(Long feeId) {
        return getPaymentHistory(feeId, null);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponseDto> getPaymentHistory(Long feeId, Authentication authentication) {
        Fee fee = findFee(feeId);
        enforceStudentRecordOwnership(fee.getStudentId(), authentication);

        return loadSortedSuccessfulFeePayments(feeId)
                .stream()
                .map(this::toPaymentDto)
                .toList();
    }

    private void enforceStudentRecordOwnership(Long targetStudentId, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || studentRepository == null) {
            return;
        }
        boolean isPrivileged = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equalsIgnoreCase(a.getAuthority())
                        || "ROLE_SUPER_ADMIN".equalsIgnoreCase(a.getAuthority())
                        || "ROLE_TEACHER".equalsIgnoreCase(a.getAuthority()));
        if (isPrivileged) {
            return;
        }
        boolean isStudent = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_STUDENT".equalsIgnoreCase(a.getAuthority()));
        if (!isStudent) {
            return;
        }
        String identifier = trimToNull(authentication.getName());
        if (identifier == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        Student student = studentRepository.findByIdCardNumber(identifier)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied."));
        if (targetStudentId == null || !targetStudentId.equals(student.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only access your own payment records.");
        }
    }

    @Transactional(readOnly = true)
    public List<StudentFeeDto> getPendingFees() {
        return feeRepository.findPendingFees()
                .stream()
                .map(this::toDto)
                .toList();
    }

    private Fee findFee(Long id) {
        return feeRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Fee record not found: " + id));
    }

    private void validateAmount(
            BigDecimal amount,
            String field) {

        if (amount == null ||
                amount.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException(
                    field + " cannot be null or negative");
        }
    }

    private PaymentResponseDto toPaymentDto(
            FeePayment payment) {
        String status = trimToNull(payment.getPaymentStatus());
        return new PaymentResponseDto(
                payment.getId(),
                payment.getFee().getId(),
                payment.getTermNumber(),
                payment.getAmount(),
                payment.getPaymentDate(),
                payment.getPaymentMethod(),
                status != null ? status : "Success",
                null,
                payment.getPaidAt(),
                trimToNull(payment.getRecordedBy())
        );
    }

    @Transactional(readOnly = true)
    public List<TeacherStudentFeeDto> searchTeacherStudentFees(
            String studentId,
            String admissionId,
            String idCardNumber) {
        return searchTeacherStudentFees(null, studentId, admissionId, idCardNumber);
    }

    @Transactional(readOnly = true)
    public List<TeacherStudentFeeDto> searchTeacherStudentFees(
            String query,
            String studentId,
            String admissionId,
            String idCardNumber) {
        String trimmedQuery = trimToNull(query);
        String trimmedStudentId = trimToNull(studentId);
        String trimmedAdmissionId = trimToNull(admissionId);
        String trimmedIdCardNumber = trimToNull(idCardNumber);

        StringBuilder sql = new StringBuilder(UNIFIED_STUDENT_FEE_CTE)
                .append("SELECT * FROM unified_students WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (trimmedQuery != null) {
            Long parsedQuery = parsePositiveLongOrNull(trimmedQuery);
            if (parsedQuery != null) {
                sql.append(" AND (student_id = ? OR admission_id = ? OR LOWER(TRIM(COALESCE(id_card_number, ''))) = LOWER(?))");
                params.add(parsedQuery);
                params.add(parsedQuery);
                params.add(trimmedQuery);
            } else {
                sql.append(" AND LOWER(TRIM(COALESCE(id_card_number, ''))) = LOWER(?)");
                params.add(trimmedQuery);
            }
        }

        if (trimmedStudentId != null) {
            Long parsedStudentId = parsePositiveLongOrNull(trimmedStudentId);
            if (parsedStudentId == null) {
                return List.of();
            }
            sql.append(" AND student_id = ?");
            params.add(parsedStudentId);
        }

        if (trimmedAdmissionId != null) {
            Long parsedAdmissionId = parsePositiveLongOrNull(trimmedAdmissionId);
            if (parsedAdmissionId == null) {
                return List.of();
            }
            sql.append(" AND admission_id = ?");
            params.add(parsedAdmissionId);
        }

        if (trimmedIdCardNumber != null) {
            sql.append(" AND LOWER(TRIM(COALESCE(id_card_number, ''))) = LOWER(?)");
            params.add(trimmedIdCardNumber);
        }

        sql.append(" ORDER BY COALESCE(student_id, 999999999), COALESCE(admission_id, 999999999)");

        return jdbcTemplate.query(sql.toString(), this::mapTeacherStudentFeeDto, params.toArray());
    }

    @Transactional(readOnly = true)
    public TeacherStudentFeeDto findTeacherStudentFee(
            String studentId,
            String admissionId,
            String idCardNumber) {
        return findTeacherStudentFee(null, studentId, admissionId, idCardNumber);
    }

    @Transactional(readOnly = true)
    public TeacherStudentFeeDto findTeacherStudentFee(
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

        List<TeacherStudentFeeDto> matches = searchTeacherStudentFees(
                trimmedQuery,
                trimmedStudentId,
                trimmedAdmissionId,
                trimmedIdCardNumber
        );

        if (matches.isEmpty()) {
            throw new ResourceNotFoundException("No student found matching the provided identifier.");
        }

        if (matches.size() == 1) {
            return matches.get(0);
        }

        if (trimmedQuery != null) {
            Long parsedQuery = parsePositiveLongOrNull(trimmedQuery);
            if (parsedQuery != null) {
                for (TeacherStudentFeeDto dto : matches) {
                    if (parsedQuery.equals(dto.getStudentId())) {
                        return dto;
                    }
                }
            }
            for (TeacherStudentFeeDto dto : matches) {
                if (dto.getIdCardNumber() != null && dto.getIdCardNumber().trim().equalsIgnoreCase(trimmedQuery)) {
                    return dto;
                }
            }
            for (TeacherStudentFeeDto dto : matches) {
                if ((parsedQuery != null && parsedQuery.equals(dto.getAdmissionId()))
                        || (dto.getAdmissionNumber() != null && dto.getAdmissionNumber().trim().equalsIgnoreCase(trimmedQuery))) {
                    return dto;
                }
            }
            return matches.get(0);
        }

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Multiple student records matched. Please provide a more specific identifier."
        );
    }

    @Transactional
    public TeacherStudentFeeDto updateTeacherStudentFee(TeacherUpdateFeeRequest request) {
        return updateTeacherStudentFee(request, null);
    }

    @Transactional
    public TeacherStudentFeeDto updateTeacherStudentFee(
            TeacherUpdateFeeRequest request,
            Authentication authentication) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Fee update details are required.");
        }

        String trimmedQuery = trimToNull(request.query());
        String trimmedStudentId = trimToNull(request.studentId());
        String trimmedAdmissionId = trimToNull(request.admissionId());
        String trimmedIdCardNumber = trimToNull(request.idCardNumber());
        String paymentRequestId = trimToNull(request.paymentRequestId());

        if (trimmedQuery == null && trimmedStudentId == null && trimmedAdmissionId == null && trimmedIdCardNumber == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please enter a Student ID, Admission ID, or ID Card Number."
            );
        }

        ensurePaidAtColumnExists();
        if (paymentRequestId != null && paymentRepository != null && paymentRepository.existsByRequestId(paymentRequestId)) {
            return findTeacherStudentFee(trimmedQuery, trimmedStudentId, trimmedAdmissionId, trimmedIdCardNumber);
        }

        if (request.tuitionFee() != null && request.tuitionFee().compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tuition fee must be zero or greater.");
        }

        if (request.totalFee() != null && request.totalFee().compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Total annual fee must be zero or greater.");
        }

        if (request.transportFee() != null && request.transportFee().compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Transport fee cannot be negative.");
        }

        boolean hasFeeFieldUpdate = request.tuitionFee() != null
                || request.totalFee() != null
                || request.transportFee() != null;
        boolean allowImplicitZeroPayment = request.amountPaid() == null
                && !Boolean.FALSE.equals(request.addToPaid())
                && hasFeeFieldUpdate;

        if (!allowImplicitZeroPayment
                && (request.amountPaid() == null || request.amountPaid().compareTo(BigDecimal.ZERO) < 0)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Paid fee amount must be zero or greater."
            );
        }

        TeacherStudentFeeDto matched = findTeacherStudentFee(
                trimmedQuery,
                trimmedStudentId,
                trimmedAdmissionId,
                trimmedIdCardNumber
        );

        Long resolvedStudentId = matched.getStudentId();
        if (resolvedStudentId == null) {
            if (matched.getAdmissionId() == null) {
                throw new ResourceNotFoundException("Student record could not be resolved.");
            }
            resolvedStudentId = ensureStudentRecordFromAdmission(matched.getAdmissionId());
        }

        Fee fee = feeRepository.findByStudentId(resolvedStudentId).stream()
                .max(Comparator.comparing(Fee::getId))
                .orElseGet(Fee::new);

        BigDecimal existingTotal = zero(fee.getTotalFee()).setScale(2, RoundingMode.HALF_UP);
        BigDecimal existingTransport = zero(fee.getTransportFee()).setScale(2, RoundingMode.HALF_UP);
        BigDecimal existingTuition = resolveEffectiveTuition(
                fee.getTuitionFee(),
                existingTransport,
                existingTotal
        ).setScale(2, RoundingMode.HALF_UP);

        BigDecimal newTuitionFee;
        BigDecimal newTransportFee;
        BigDecimal totalFee;

        if (request.tuitionFee() != null) {
            newTuitionFee = request.tuitionFee().setScale(2, RoundingMode.HALF_UP);
            newTransportFee = request.transportFee() != null
                    ? request.transportFee().setScale(2, RoundingMode.HALF_UP)
                    : (fee.getId() != null ? existingTransport : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            totalFee = newTuitionFee.add(newTransportFee);
        } else if (request.totalFee() != null) {
            totalFee = request.totalFee().setScale(2, RoundingMode.HALF_UP);
            if (request.transportFee() != null) {
                newTransportFee = request.transportFee().setScale(2, RoundingMode.HALF_UP);
                if (totalFee.compareTo(newTransportFee) < 0) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Total annual fee cannot be less than the transport fee."
                    );
                }
                newTuitionFee = totalFee.subtract(newTransportFee);
            } else if (fee.getId() == null) {
                newTuitionFee = totalFee;
                newTransportFee = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            } else if (totalFee.compareTo(existingTransport) >= 0) {
                newTuitionFee = totalFee.subtract(existingTransport);
                newTransportFee = existingTransport;
            } else {
                newTuitionFee = totalFee;
                newTransportFee = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            }
        } else if (fee.getId() != null) {
            newTuitionFee = existingTuition;
            newTransportFee = request.transportFee() != null
                    ? request.transportFee().setScale(2, RoundingMode.HALF_UP)
                    : existingTransport;
            totalFee = newTuitionFee.add(newTransportFee);
        } else {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Total annual fee is required for a new fee record."
            );
        }

        BigDecimal requestedPaid = (request.amountPaid() != null ? request.amountPaid() : BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal[] prevTerms = new BigDecimal[] {
                zero(fee.getTerm1Paid()).setScale(2, RoundingMode.HALF_UP),
                zero(fee.getTerm2Paid()).setScale(2, RoundingMode.HALF_UP),
                zero(fee.getTerm3Paid()).setScale(2, RoundingMode.HALF_UP),
                zero(fee.getTerm4Paid()).setScale(2, RoundingMode.HALF_UP)
        };
        BigDecimal prevTotalPaid = calculatePaid(fee).setScale(2, RoundingMode.HALF_UP);

        boolean addToPaid = request.amountPaid() == null || Boolean.TRUE.equals(request.addToPaid());
        BigDecimal amountPaid = addToPaid
                ? prevTotalPaid.add(requestedPaid)
                : requestedPaid;

        if (amountPaid.compareTo(totalFee) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    addToPaid
                            ? "Added paid fee plus existing paid amount cannot exceed the total annual fee."
                            : "Total amount paid must be between 0 and the total annual fee."
            );
        }

        if (fee.getId() == null) {
            fee.setStudentId(resolvedStudentId);
            fee.setAcademicYear(resolveCurrentAcademicYear());
        }

        fee.setTuitionFee(newTuitionFee);
        fee.setTransportFee(newTransportFee);
        fee.setTotalFee(totalFee);

        BigDecimal baseTermCap = totalFee.divide(BigDecimal.valueOf(4), 2, RoundingMode.DOWN);
        BigDecimal term4Cap = totalFee.subtract(baseTermCap.multiply(BigDecimal.valueOf(3)));

        BigDecimal remaining = amountPaid;
        BigDecimal term1Paid = remaining.min(baseTermCap);
        remaining = remaining.subtract(term1Paid);

        BigDecimal term2Paid = remaining.min(baseTermCap);
        remaining = remaining.subtract(term2Paid);

        BigDecimal term3Paid = remaining.min(baseTermCap);
        remaining = remaining.subtract(term3Paid);

        BigDecimal term4Paid = remaining.min(term4Cap);

        fee.setTerm1Paid(term1Paid);
        fee.setTerm2Paid(term2Paid);
        fee.setTerm3Paid(term3Paid);
        fee.setTerm4Paid(term4Paid);

        String recordedBy = authentication != null ? trimToNull(authentication.getName()) : null;
        Fee savedFee = feeRepository.saveAndFlush(fee);
        recordTeacherPaymentTransactions(
                savedFee,
                prevTerms,
                new BigDecimal[] { term1Paid, term2Paid, term3Paid, term4Paid },
                prevTotalPaid,
                amountPaid,
                recordedBy,
                paymentRequestId
        );

        return findTeacherStudentFee(String.valueOf(resolvedStudentId), null, null);
    }

    private void recordTeacherPaymentTransactions(
            Fee savedFee,
            BigDecimal[] prevTerms,
            BigDecimal[] newTerms,
            BigDecimal prevTotalPaid,
            BigDecimal newTotalPaid,
            String recordedBy,
            String paymentRequestId) {
        if (paymentRepository == null || savedFee == null || savedFee.getId() == null) {
            return;
        }
        BigDecimal addedPaid = newTotalPaid.subtract(prevTotalPaid);
        if (addedPaid.compareTo(BigDecimal.ZERO) <= 0) {
            return;
        }
        ensurePaidAtColumnExists();
        BigDecimal remainingToRecord = addedPaid;
        LocalDateTime now = LocalDateTime.now(IST_ZONE);
        LocalDate today = now.toLocalDate();
        for (int term = 1; term <= 4 && remainingToRecord.compareTo(BigDecimal.ZERO) > 0; term++) {
            BigDecimal delta = newTerms[term - 1].subtract(prevTerms[term - 1]);
            if (delta.compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal recordAmount = delta.min(remainingToRecord);
                FeePayment payment = new FeePayment();
                payment.setFee(savedFee);
                payment.setTermNumber(term);
                payment.setAmount(recordAmount);
                payment.setPaymentDate(today);
                payment.setPaidAt(now);
                payment.setPaymentMethod("CASH");
                payment.setPaymentStatus("Success");
                payment.setRecordedBy(recordedBy);
                payment.setRequestId(paymentRequestId);
                paymentRepository.save(payment);
                remainingToRecord = remainingToRecord.subtract(recordAmount);
            }
        }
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

    private TeacherStudentFeeDto mapTeacherStudentFeeDto(ResultSet rs, int rowNum) throws SQLException {
        long rawStudentId = rs.getLong("student_id");
        Long studentId = rs.wasNull() ? null : rawStudentId;

        long rawAdmissionId = rs.getLong("admission_id");
        Long admissionId = rs.wasNull() ? null : rawAdmissionId;

        long rawFeeId = rs.getLong("fee_id");
        Long feeId = rs.wasNull() ? null : rawFeeId;

        BigDecimal transportFee = zero(rs.getBigDecimal("transport_fee"));
        BigDecimal totalFee = zero(rs.getBigDecimal("total_fee"));
        BigDecimal tuitionFee = resolveEffectiveTuition(
                rs.getBigDecimal("tuition_fee"),
                transportFee,
                totalFee
        );
        BigDecimal term1Paid = zero(rs.getBigDecimal("term_1_paid"));
        BigDecimal term2Paid = zero(rs.getBigDecimal("term_2_paid"));
        BigDecimal term3Paid = zero(rs.getBigDecimal("term_3_paid"));
        BigDecimal term4Paid = zero(rs.getBigDecimal("term_4_paid"));
        BigDecimal totalPaid = term1Paid.add(term2Paid).add(term3Paid).add(term4Paid);
        BigDecimal pendingAmount = totalFee.subtract(totalPaid);

        return new TeacherStudentFeeDto(
                studentId,
                admissionId,
                null,
                rs.getString("id_card_number"),
                rs.getString("student_name"),
                rs.getString("class_name"),
                feeId,
                rs.getString("academic_year"),
                tuitionFee,
                transportFee,
                totalFee,
                term1Paid,
                term2Paid,
                term3Paid,
                term4Paid,
                totalPaid,
                pendingAmount,
                trimToNull(rs.getString("event_name"))
        );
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

    private String resolveCurrentAcademicYear() {
        LocalDate now = LocalDate.now();
        int startYear = now.getMonthValue() >= 4 ? now.getYear() : now.getYear() - 1;
        return startYear + "-" + (startYear + 1);
    }
}