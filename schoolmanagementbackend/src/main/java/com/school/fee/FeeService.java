package com.school.fee;

import com.school.common.exception.ResourceNotFoundException;
import com.school.fee.dto.*;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
public class FeeService {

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
            unified_students AS (
                SELECT
                    s.id AS student_id,
                    COALESCE(s.admission_id, a.id) AS admission_id,
                    COALESCE(NULLIF(TRIM(s.id_card_number), ''), a.id_card_number) AS id_card_number,
                    TRIM(COALESCE(s.first_name, a.first_name, '') || ' ' || COALESCE(s.last_name, a.last_name, '')) AS student_name,
                    COALESCE(NULLIF(TRIM(s.class), ''), a.class, '') AS class_name,
                    lf.fee_id,
                    lf.academic_year,
                    COALESCE(lf.tuition_fee, 0) AS tuition_fee,
                    COALESCE(lf.transport_fee, 0) AS transport_fee,
                    COALESCE(lf.total_fee, 0) AS total_fee,
                    COALESCE(lf.term_1_paid, 0) AS term_1_paid,
                    COALESCE(lf.term_2_paid, 0) AS term_2_paid,
                    COALESCE(lf.term_3_paid, 0) AS term_3_paid,
                    COALESCE(lf.term_4_paid, 0) AS term_4_paid
                FROM students s
                LEFT JOIN admissions a
                    ON s.admission_id = a.id
                    OR (s.admission_id IS NULL AND s.id_card_number IS NOT NULL AND LOWER(TRIM(s.id_card_number)) = LOWER(TRIM(a.id_card_number)))
                LEFT JOIN latest_fees lf
                    ON lf.student_id = s.id

                UNION ALL

                SELECT
                    NULL::BIGINT AS student_id,
                    a.id AS admission_id,
                    a.id_card_number AS id_card_number,
                    TRIM(COALESCE(a.first_name, '') || ' ' || COALESCE(a.last_name, '')) AS student_name,
                    COALESCE(a.class, '') AS class_name,
                    NULL::BIGINT AS fee_id,
                    NULL::VARCHAR AS academic_year,
                    0::NUMERIC(12,2) AS tuition_fee,
                    0::NUMERIC(12,2) AS transport_fee,
                    0::NUMERIC(12,2) AS total_fee,
                    0::NUMERIC(12,2) AS term_1_paid,
                    0::NUMERIC(12,2) AS term_2_paid,
                    0::NUMERIC(12,2) AS term_3_paid,
                    0::NUMERIC(12,2) AS term_4_paid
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

    public FeeService(
            FeeRepository feeRepository,
            FeePaymentRepository paymentRepository) {
        this(feeRepository, paymentRepository, null);
    }

    @Autowired
    public FeeService(
            FeeRepository feeRepository,
            FeePaymentRepository paymentRepository,
            JdbcTemplate jdbcTemplate) {
        this.feeRepository = feeRepository;
        this.paymentRepository = paymentRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    private BigDecimal zero(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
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
        BigDecimal total = zero(fee.getTotalFee());
        BigDecimal pending = total.subtract(paid);

        return new StudentFeeDto(
                fee.getId(),
                fee.getStudentId(),
                fee.getAcademicYear(),
                zero(fee.getTuitionFee()),
                zero(fee.getTransportFee()),
                total,
                term1,
                term2,
                term3,
                term4,
                paid,
                pending
        );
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

        FeePayment payment = new FeePayment();
        payment.setFee(fee);
        payment.setTermNumber(request.termNumber());
        payment.setAmount(request.amount());
        payment.setPaymentMethod(request.paymentMethod());

        FeePayment savedPayment =
                paymentRepository.save(payment);

        return toPaymentDto(savedPayment);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponseDto> getPaymentHistory(Long feeId) {
        findFee(feeId);

        return paymentRepository.findByFee_Id(feeId)
                .stream()
                .map(this::toPaymentDto)
                .toList();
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

        return new PaymentResponseDto(
                payment.getId(),
                payment.getFee().getId(),
                payment.getTermNumber(),
                payment.getAmount(),
                payment.getPaymentDate(),
                payment.getPaymentMethod()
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
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Fee update details are required.");
        }

        String trimmedQuery = trimToNull(request.query());
        String trimmedStudentId = trimToNull(request.studentId());
        String trimmedAdmissionId = trimToNull(request.admissionId());
        String trimmedIdCardNumber = trimToNull(request.idCardNumber());

        if (trimmedQuery == null && trimmedStudentId == null && trimmedAdmissionId == null && trimmedIdCardNumber == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please enter a Student ID, Admission ID, or ID Card Number."
            );
        }

        if (request.totalFee() != null && request.totalFee().compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Total annual fee must be zero or greater.");
        }

        if (request.amountPaid() == null || request.amountPaid().compareTo(BigDecimal.ZERO) < 0) {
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

        BigDecimal totalFee;
        if (request.totalFee() != null) {
            totalFee = request.totalFee().setScale(2, RoundingMode.HALF_UP);
        } else if (fee.getId() != null) {
            totalFee = zero(fee.getTotalFee()).setScale(2, RoundingMode.HALF_UP);
        } else {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Total annual fee is required for a new fee record."
            );
        }

        BigDecimal requestedPaid = request.amountPaid().setScale(2, RoundingMode.HALF_UP);
        boolean addToPaid = Boolean.TRUE.equals(request.addToPaid());
        BigDecimal amountPaid = addToPaid
                ? calculatePaid(fee).add(requestedPaid)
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
            fee.setTuitionFee(totalFee);
            fee.setTransportFee(BigDecimal.ZERO);
        } else {
            BigDecimal existingTransport = zero(fee.getTransportFee());
            if (totalFee.compareTo(existingTransport) >= 0) {
                fee.setTuitionFee(totalFee.subtract(existingTransport));
            } else {
                fee.setTuitionFee(totalFee);
                fee.setTransportFee(BigDecimal.ZERO);
            }
        }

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

        feeRepository.saveAndFlush(fee);

        return findTeacherStudentFee(String.valueOf(resolvedStudentId), null, null);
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

        BigDecimal tuitionFee = zero(rs.getBigDecimal("tuition_fee"));
        BigDecimal transportFee = zero(rs.getBigDecimal("transport_fee"));
        BigDecimal totalFee = zero(rs.getBigDecimal("total_fee"));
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
                pendingAmount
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