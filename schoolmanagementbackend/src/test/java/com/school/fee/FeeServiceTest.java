package com.school.fee;

import com.school.fee.dto.StudentFeeDto;
import com.school.fee.dto.StudentLastPaymentDateDto;
import com.school.fee.dto.TeacherStudentFeeDto;
import com.school.fee.dto.TeacherUpdateFeeRequest;
import com.school.student.Student;
import com.school.student.StudentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.server.ResponseStatusException;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FeeServiceTest {

    @Mock
    private FeeRepository feeRepository;

    @Mock
    private FeePaymentRepository paymentRepository;

    private FeeService feeService;
    private List<Fee> storedFees;
    private AtomicLong feeIdSeq;

    @BeforeEach
    void setUp() {
        storedFees = new ArrayList<>();
        feeIdSeq = new AtomicLong(1L);

        JdbcTemplate jdbcTemplateStub = new JdbcTemplate() {
            @Override
            public <T> List<T> query(String sql, RowMapper<T> rowMapper, Object... args)
                    throws DataAccessException {
                Fee latest = storedFees.stream()
                        .filter(f -> Long.valueOf(6L).equals(f.getStudentId()))
                        .reduce((first, second) -> second)
                        .orElse(null);

                ResultSet rs = mock(ResultSet.class);
                try {
                    when(rs.getLong("student_id")).thenReturn(6L);
                    when(rs.getLong("admission_id")).thenReturn(106L);
                    when(rs.getLong("fee_id")).thenReturn(latest != null && latest.getId() != null ? latest.getId() : 0L);
                    when(rs.wasNull()).thenReturn(false, false, latest == null || latest.getId() == null);
                    when(rs.getString("id_card_number")).thenReturn("STU006");
                    when(rs.getString("student_name")).thenReturn("Mahesh");
                    when(rs.getString("class_name")).thenReturn("LKG");
                    when(rs.getString("academic_year")).thenReturn(latest != null ? latest.getAcademicYear() : null);
                    when(rs.getBigDecimal("tuition_fee")).thenReturn(latest != null ? latest.getTuitionFee() : BigDecimal.ZERO);
                    when(rs.getBigDecimal("transport_fee")).thenReturn(latest != null ? latest.getTransportFee() : BigDecimal.ZERO);
                    when(rs.getBigDecimal("total_fee")).thenReturn(latest != null ? latest.getTotalFee() : BigDecimal.ZERO);
                    when(rs.getBigDecimal("term_1_paid")).thenReturn(latest != null ? latest.getTerm1Paid() : BigDecimal.ZERO);
                    when(rs.getBigDecimal("term_2_paid")).thenReturn(latest != null ? latest.getTerm2Paid() : BigDecimal.ZERO);
                    when(rs.getBigDecimal("term_3_paid")).thenReturn(latest != null ? latest.getTerm3Paid() : BigDecimal.ZERO);
                    when(rs.getBigDecimal("term_4_paid")).thenReturn(latest != null ? latest.getTerm4Paid() : BigDecimal.ZERO);
                    when(rs.getString("event_name")).thenReturn("Annual Day Celebration");
                    return List.of(rowMapper.mapRow(rs, 0));
                } catch (SQLException ex) {
                    throw new RuntimeException(ex);
                }
            }
        };

        feeService = new FeeService(feeRepository, paymentRepository, jdbcTemplateStub);

        lenient().when(feeRepository.findByStudentId(any(Long.class)))
                .thenAnswer(inv -> {
                    Long sid = inv.getArgument(0);
                    return storedFees.stream()
                            .filter(f -> sid.equals(f.getStudentId()))
                            .toList();
                });

        lenient().when(feeRepository.saveAndFlush(any(Fee.class)))
                .thenAnswer(inv -> {
                    Fee fee = inv.getArgument(0);
                    if (fee.getId() == null) {
                        fee.setId(feeIdSeq.getAndIncrement());
                        storedFees.add(fee);
                    }
                    return fee;
                });
    }

    @Test
    void addsTransportFeeOnceToTotalPayableAndDistributesTerms() {
        TeacherUpdateFeeRequest initial = new TeacherUpdateFeeRequest(
                "6", null, null, null,
                new BigDecimal("20000"),
                null,
                new BigDecimal("5000"),
                new BigDecimal("10000"),
                false
        );

        TeacherStudentFeeDto created = feeService.updateTeacherStudentFee(initial);
        assertEquals(0, new BigDecimal("20000.00").compareTo(created.getTuitionFee()));
        assertEquals(0, new BigDecimal("5000.00").compareTo(created.getTransportFee()));
        assertEquals(0, new BigDecimal("25000.00").compareTo(created.getTotalFee()));
        assertEquals(0, new BigDecimal("10000.00").compareTo(created.getTotalPaid()));
        assertEquals(0, new BigDecimal("15000.00").compareTo(created.getPendingAmount()));
        assertEquals(0, new BigDecimal("6250.00").compareTo(created.getTerm1Paid()));
        assertEquals(0, new BigDecimal("3750.00").compareTo(created.getTerm2Paid()));

        // Updating payment again with same tuition and transport must not add transport twice
        TeacherUpdateFeeRequest followUp = new TeacherUpdateFeeRequest(
                "6", null, null, null,
                new BigDecimal("20000"),
                null,
                new BigDecimal("5000"),
                new BigDecimal("2000"),
                true
        );

        TeacherStudentFeeDto updated = feeService.updateTeacherStudentFee(followUp);
        assertEquals(0, new BigDecimal("20000.00").compareTo(updated.getTuitionFee()));
        assertEquals(0, new BigDecimal("5000.00").compareTo(updated.getTransportFee()));
        assertEquals(0, new BigDecimal("25000.00").compareTo(updated.getTotalFee()));
        assertEquals(0, new BigDecimal("12000.00").compareTo(updated.getTotalPaid()));
        assertEquals(0, new BigDecimal("13000.00").compareTo(updated.getPendingAmount()));
        assertEquals(0, new BigDecimal("6250.00").compareTo(updated.getTerm1Paid()));
        assertEquals(0, new BigDecimal("5750.00").compareTo(updated.getTerm2Paid()));

        // Verify Teacher fee updates persist real FeePayment rows with actual pay dates per term
        ArgumentCaptor<FeePayment> paymentCaptor = ArgumentCaptor.forClass(FeePayment.class);
        verify(paymentRepository, times(3)).save(paymentCaptor.capture());
        List<FeePayment> savedPayments = paymentCaptor.getAllValues();
        LocalDate todayIst = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        assertEquals(1, savedPayments.get(0).getTermNumber());
        assertEquals(0, new BigDecimal("6250.00").compareTo(savedPayments.get(0).getAmount()));
        assertEquals(todayIst, savedPayments.get(0).getPaymentDate());
        assertEquals("CASH", savedPayments.get(0).getPaymentMethod());
        assertEquals("Success", savedPayments.get(0).getPaymentStatus());
        assertNotNull(savedPayments.get(0).getPaidAt());
        assertEquals(2, savedPayments.get(1).getTermNumber());
        assertEquals(0, new BigDecimal("3750.00").compareTo(savedPayments.get(1).getAmount()));
        assertEquals("CASH", savedPayments.get(1).getPaymentMethod());
        assertNotNull(savedPayments.get(1).getPaidAt());
        assertEquals(2, savedPayments.get(2).getTermNumber());
        assertEquals(0, new BigDecimal("2000.00").compareTo(savedPayments.get(2).getAmount()));
        assertEquals("CASH", savedPayments.get(2).getPaymentMethod());
        assertNotNull(savedPayments.get(2).getPaidAt());
    }

    @Test
    void allowsUpdatingOnlyTransportFeeAndZeroTransportFeeWithoutLosingPaidAmount() {
        Fee existing = new Fee();
        existing.setId(1L);
        existing.setStudentId(6L);
        existing.setAcademicYear("2026-2027");
        existing.setTuitionFee(new BigDecimal("20000.00"));
        existing.setTransportFee(BigDecimal.ZERO);
        existing.setTotalFee(new BigDecimal("20000.00"));
        existing.setTerm1Paid(new BigDecimal("5000.00"));
        existing.setTerm2Paid(new BigDecimal("5000.00"));
        storedFees.add(existing);

        TeacherUpdateFeeRequest addTransportOnly = new TeacherUpdateFeeRequest(
                "6", null, null, null,
                null, null,
                new BigDecimal("5000"),
                null,
                true
        );

        TeacherStudentFeeDto withTransport = feeService.updateTeacherStudentFee(addTransportOnly);
        assertEquals(0, new BigDecimal("20000.00").compareTo(withTransport.getTuitionFee()));
        assertEquals(0, new BigDecimal("5000.00").compareTo(withTransport.getTransportFee()));
        assertEquals(0, new BigDecimal("25000.00").compareTo(withTransport.getTotalFee()));
        assertEquals(0, new BigDecimal("10000.00").compareTo(withTransport.getTotalPaid()));
        assertEquals(0, new BigDecimal("15000.00").compareTo(withTransport.getPendingAmount()));

        TeacherUpdateFeeRequest clearTransport = new TeacherUpdateFeeRequest(
                "6", null, null, null,
                new BigDecimal("20000"),
                null,
                BigDecimal.ZERO,
                new BigDecimal("10000"),
                false
        );

        TeacherStudentFeeDto zeroTransport = feeService.updateTeacherStudentFee(clearTransport);
        assertEquals(0, new BigDecimal("0.00").compareTo(zeroTransport.getTransportFee()));
        assertEquals(0, new BigDecimal("20000.00").compareTo(zeroTransport.getTotalFee()));
        assertEquals(0, new BigDecimal("10000.00").compareTo(zeroTransport.getTotalPaid()));
        assertEquals(0, new BigDecimal("10000.00").compareTo(zeroTransport.getPendingAmount()));
    }

    @Test
    void rejectsNegativeTransportFeeAndPreservesLegacySevenArgRequests() {
        TeacherUpdateFeeRequest negativeTransport = new TeacherUpdateFeeRequest(
                "6", null, null, null,
                new BigDecimal("20000"),
                null,
                new BigDecimal("-500"),
                BigDecimal.ZERO,
                false
        );

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> feeService.updateTeacherStudentFee(negativeTransport)
        );
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());

        TeacherUpdateFeeRequest legacyRequest = new TeacherUpdateFeeRequest(
                "6", null, null, null,
                new BigDecimal("40000"),
                new BigDecimal("15000"),
                false
        );

        TeacherStudentFeeDto legacyResult = feeService.updateTeacherStudentFee(legacyRequest);
        assertEquals(0, new BigDecimal("40000.00").compareTo(legacyResult.getTotalFee()));
        assertEquals(0, new BigDecimal("0.00").compareTo(legacyResult.getTransportFee()));
        assertEquals(0, new BigDecimal("15000.00").compareTo(legacyResult.getTotalPaid()));
        assertEquals(0, new BigDecimal("25000.00").compareTo(legacyResult.getPendingAmount()));
    }

    @Test
    void resolvesLegacyRowWithZeroTuitionAndNonZeroTotalFee() {
        Fee legacyFee = new Fee();
        legacyFee.setId(9L);
        legacyFee.setStudentId(6L);
        legacyFee.setAcademicYear("2026-2027");
        legacyFee.setTuitionFee(BigDecimal.ZERO);
        legacyFee.setTransportFee(BigDecimal.ZERO);
        legacyFee.setTotalFee(new BigDecimal("20000.00"));
        legacyFee.setTerm1Paid(new BigDecimal("5000.00"));
        storedFees.add(legacyFee);

        List<StudentFeeDto> dtos = feeService.getStudentFees(6L);
        assertEquals(1, dtos.size());
        assertEquals(0, new BigDecimal("20000.00").compareTo(dtos.get(0).getTuitionFee()));
        assertEquals(0, BigDecimal.ZERO.compareTo(dtos.get(0).getTransportFee()));
        assertEquals(0, new BigDecimal("20000.00").compareTo(dtos.get(0).getTotalFee()));

        TeacherStudentFeeDto updated = feeService.updateTeacherStudentFee(new TeacherUpdateFeeRequest(
                "6", null, null, null,
                null, null,
                new BigDecimal("5000"),
                null,
                true
        ));
        assertEquals(0, new BigDecimal("20000.00").compareTo(updated.getTuitionFee()));
        assertEquals(0, new BigDecimal("5000.00").compareTo(updated.getTransportFee()));
        assertEquals(0, new BigDecimal("25000.00").compareTo(updated.getTotalFee()));
        assertEquals(0, new BigDecimal("5000.00").compareTo(updated.getTotalPaid()));
        assertEquals(0, new BigDecimal("20000.00").compareTo(updated.getPendingAmount()));
    }

    @Test
    void controllerAcceptsAndReturnsTransportFeeOverHttpJson() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new FeeController(feeService)).build();

        mockMvc.perform(put("/api/fees/teacher/update")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "query": "6",
                                  "tuitionFee": 20000,
                                  "transportFee": 5000,
                                  "amountPaid": 10000,
                                  "addToPaid": false
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tuitionFee").value(20000.00))
                .andExpect(jsonPath("$.transportFee").value(5000.00))
                .andExpect(jsonPath("$.totalFee").value(25000.00))
                .andExpect(jsonPath("$.totalPaid").value(10000.00))
                .andExpect(jsonPath("$.pendingAmount").value(15000.00));

        mockMvc.perform(get("/api/fees/teacher/students").param("query", "6"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].transportFee").value(5000.00))
                .andExpect(jsonPath("$[0].totalFee").value(25000.00))
                .andExpect(jsonPath("$[0].eventName").value("Annual Day Celebration"));

        mockMvc.perform(put("/api/fees/teacher/update")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "query": "6",
                                  "tuitionFee": 20000,
                                  "transportFee": -10,
                                  "amountPaid": 0,
                                  "addToPaid": true
                                }
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void returnsLatestActualPaymentDatesPerTermAndAcrossTuitionTransportAndAdditionalFees() throws Exception {
        AdditionalFeePaymentRepository additionalRepo = mock(AdditionalFeePaymentRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        FeeService fullFeeService = new FeeService(feeRepository, paymentRepository, null, additionalRepo, studentRepo);

        Student mahesh = new Student();
        mahesh.setId(6L);
        mahesh.setIdCardNumber("STU006");
        when(studentRepo.findByIdCardNumber("STU006")).thenReturn(Optional.of(mahesh));

        Authentication studentAuth = new UsernamePasswordAuthenticationToken(
                "STU006", null, List.of(new SimpleGrantedAuthority("ROLE_STUDENT"))
        );

        // No transactions yet -> null (frontend shows "-")
        when(paymentRepository.findLatestPaymentDateByStudentId(6L)).thenReturn(Optional.empty());
        when(additionalRepo.findLatestPaymentDateByStudentId(6L)).thenReturn(Optional.empty());
        StudentLastPaymentDateDto none = fullFeeService.getMyLastPaymentDate(studentAuth);
        assertNull(none.lastPaymentDate());

        // Fee record + term transaction rows (multiple payments on Term 1, partial on Term 2, none on Term 3 & 4)
        Fee fee = new Fee();
        fee.setId(10L);
        fee.setStudentId(6L);
        fee.setAcademicYear("2026-2027");
        fee.setTuitionFee(new BigDecimal("20000"));
        fee.setTransportFee(new BigDecimal("4000"));
        fee.setTotalFee(new BigDecimal("24000"));
        fee.setTerm1Paid(new BigDecimal("6000"));
        fee.setTerm2Paid(new BigDecimal("2000"));
        storedFees.add(fee);

        FeePayment t1Old = new FeePayment();
        t1Old.setId(1L);
        t1Old.setFee(fee);
        t1Old.setTermNumber(1);
        t1Old.setAmount(new BigDecimal("3000"));
        t1Old.setPaymentDate(LocalDate.of(2026, 11, 1));
        t1Old.setPaymentMethod("UPI");

        FeePayment t1Latest = new FeePayment();
        t1Latest.setId(2L);
        t1Latest.setFee(fee);
        t1Latest.setTermNumber(1);
        t1Latest.setAmount(new BigDecimal("3000"));
        t1Latest.setPaymentDate(LocalDate.of(2026, 11, 20));
        t1Latest.setPaymentMethod("UPI");

        FeePayment t2p1 = new FeePayment();
        t2p1.setId(3L);
        t2p1.setFee(fee);
        t2p1.setTermNumber(2);
        t2p1.setAmount(new BigDecimal("2000"));
        t2p1.setPaymentDate(LocalDate.of(2026, 12, 1));
        t2p1.setPaymentMethod("UPI");

        FeePayment t2p2 = new FeePayment();
        t2p2.setId(4L);
        t2p2.setFee(fee);
        t2p2.setTermNumber(2);
        t2p2.setAmount(new BigDecimal("1500"));
        t2p2.setPaymentDate(LocalDate.of(2026, 12, 3));
        t2p2.setPaymentMethod("UPI");

        FeePayment t2p3 = new FeePayment();
        t2p3.setId(5L);
        t2p3.setFee(fee);
        t2p3.setTermNumber(2);
        t2p3.setAmount(new BigDecimal("1500"));
        t2p3.setPaymentDate(LocalDate.of(2026, 12, 5));
        t2p3.setPaidAt(LocalDateTime.of(2026, 12, 5, 16, 10));
        t2p3.setPaymentMethod("UPI");

        Fee otherFee = new Fee();
        otherFee.setId(20L);
        otherFee.setStudentId(8L);
        lenient().when(feeRepository.findById(10L)).thenReturn(Optional.of(fee));
        lenient().when(feeRepository.findById(20L)).thenReturn(Optional.of(otherFee));

        when(paymentRepository.findByFee_Id(10L)).thenReturn(List.of(t1Old, t1Latest, t2p1, t2p2, t2p3));
        when(paymentRepository.findLatestPaidAtByStudentId(6L)).thenReturn(Optional.of(LocalDateTime.of(2026, 12, 5, 16, 10)));
        when(additionalRepo.findLatestPaymentDateByStudentId(6L)).thenReturn(Optional.of(LocalDateTime.of(2026, 12, 6, 14, 30)));

        List<StudentFeeDto> dtos = fullFeeService.getStudentFees(6L, studentAuth);
        assertEquals(1, dtos.size());
        StudentFeeDto dto = dtos.get(0);
        assertEquals(LocalDate.of(2026, 11, 20), dto.getTerm1LastPaymentDate());
        assertEquals(LocalDate.of(2026, 12, 5), dto.getTerm2LastPaymentDate());
        assertEquals(LocalDateTime.of(2026, 12, 5, 16, 10), dto.getTerm2LastPaymentDateTime());
        assertNull(dto.getTerm3LastPaymentDate());
        assertNull(dto.getTerm4LastPaymentDate());
        assertEquals(LocalDate.of(2026, 12, 6), dto.getLastPaymentDate());
        assertEquals(LocalDateTime.of(2026, 12, 6, 14, 30), dto.getLastPaymentDateTime());

        // Every payment per term is returned and sorted newest first
        assertEquals(2, dto.getTerm1Payments().size());
        assertEquals(LocalDate.of(2026, 11, 20), dto.getTerm1Payments().get(0).paymentDate());
        assertEquals(LocalDate.of(2026, 11, 1), dto.getTerm1Payments().get(1).paymentDate());

        assertEquals(3, dto.getTerm2Payments().size());
        assertEquals(LocalDate.of(2026, 12, 5), dto.getTerm2Payments().get(0).paymentDate());
        assertEquals(LocalDateTime.of(2026, 12, 5, 16, 10), dto.getTerm2Payments().get(0).paidAt());
        assertEquals(LocalDate.of(2026, 12, 3), dto.getTerm2Payments().get(1).paymentDate());
        assertEquals(LocalDate.of(2026, 12, 1), dto.getTerm2Payments().get(2).paymentDate());
        assertEquals(0, dto.getTerm3Payments().size());
        assertEquals(0, dto.getTerm4Payments().size());

        // MockMvc HTTP check on /api/fees/student/me/payment-dates, /api/fees/{feeId}/payments, and student isolation
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new FeeController(fullFeeService)).build();
        mockMvc.perform(get("/api/fees/student/me/payment-dates").principal(studentAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.studentId").value(6))
                .andExpect(jsonPath("$.lastPaymentDate").value("2026-12-06"))
                .andExpect(jsonPath("$.lastPaymentDateTime").value("2026-12-06T14:30:00"));

        mockMvc.perform(get("/api/fees/10/payments").principal(studentAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(5))
                .andExpect(jsonPath("$[0].paymentDate").value("2026-12-05"))
                .andExpect(jsonPath("$[0].paidAt").value("2026-12-05T16:10:00"))
                .andExpect(jsonPath("$[0].status").value("Success"));

        mockMvc.perform(get("/api/fees/student/8").principal(studentAuth))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/fees/20/payments").principal(studentAuth))
                .andExpect(status().isForbidden());
    }

    @Test
    void recordsTeacherCashPaymentWithIstTimestampRecordedByAndIdempotency() throws Exception {
        Authentication teacherAuth = new UsernamePasswordAuthenticationToken(
                "TCH001", null, List.of(new SimpleGrantedAuthority("ROLE_TEACHER"))
        );

        // Initial assignment without paid increase creates zero FeePayment rows
        TeacherUpdateFeeRequest initialAssign = new TeacherUpdateFeeRequest(
                "6", null, null, null,
                new BigDecimal("20000"),
                null,
                new BigDecimal("4000"),
                BigDecimal.ZERO,
                false,
                "req-assign-0"
        );
        TeacherStudentFeeDto assigned = feeService.updateTeacherStudentFee(initialAssign, teacherAuth);
        assertEquals(0, new BigDecimal("24000.00").compareTo(assigned.getTotalFee()));
        assertEquals(0, BigDecimal.ZERO.compareTo(assigned.getTotalPaid()));
        verify(paymentRepository, times(0)).save(any(FeePayment.class));

        // Teacher confirms a Rs.3,500 cash payment through PUT /api/fees/teacher/update
        when(paymentRepository.existsByRequestId("req-cash-101")).thenReturn(false);
        LocalDateTime beforeIst = LocalDateTime.now(ZoneId.of("Asia/Kolkata")).minusMinutes(1);
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new FeeController(feeService)).build();
        mockMvc.perform(put("/api/fees/teacher/update")
                        .principal(teacherAuth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "query": "6",
                                  "tuitionFee": 20000,
                                  "transportFee": 4000,
                                  "amountPaid": 3500,
                                  "addToPaid": true,
                                  "paymentRequestId": "req-cash-101"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalPaid").value(3500));

        LocalDateTime afterIst = LocalDateTime.now(ZoneId.of("Asia/Kolkata")).plusMinutes(1);
        ArgumentCaptor<FeePayment> paymentCaptor = ArgumentCaptor.forClass(FeePayment.class);
        verify(paymentRepository, times(1)).save(paymentCaptor.capture());
        FeePayment saved = paymentCaptor.getValue();
        assertEquals(1, saved.getTermNumber());
        assertEquals(0, new BigDecimal("3500.00").compareTo(saved.getAmount()));
        assertEquals("CASH", saved.getPaymentMethod());
        assertEquals("Success", saved.getPaymentStatus());
        assertEquals("TCH001", saved.getRecordedBy());
        assertEquals("req-cash-101", saved.getRequestId());
        assertEquals(LocalDate.now(ZoneId.of("Asia/Kolkata")), saved.getPaymentDate());
        assertNotNull(saved.getPaidAt());
        assertEquals(true, !saved.getPaidAt().isBefore(beforeIst) && !saved.getPaidAt().isAfter(afterIst));

        // Re-submitting the same paymentRequestId must not create a duplicate payment or increase totalPaid
        when(paymentRepository.existsByRequestId("req-cash-101")).thenReturn(true);
        TeacherUpdateFeeRequest duplicateSubmit = new TeacherUpdateFeeRequest(
                "6", null, null, null,
                new BigDecimal("20000"),
                null,
                new BigDecimal("4000"),
                new BigDecimal("3500"),
                true,
                "req-cash-101"
        );
        TeacherStudentFeeDto deduplicated = feeService.updateTeacherStudentFee(duplicateSubmit, teacherAuth);
        assertEquals(0, new BigDecimal("3500.00").compareTo(deduplicated.getTotalPaid()));
        verify(paymentRepository, times(1)).save(any(FeePayment.class));
    }

    @Test
    void excludesFailedPaymentsAndPreservesCashRecordedByAndOnlineMethodInHistory() throws Exception {
        AdditionalFeePaymentRepository additionalRepo = mock(AdditionalFeePaymentRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        FeeService fullFeeService = new FeeService(feeRepository, paymentRepository, null, additionalRepo, studentRepo);

        Student mahesh = new Student();
        mahesh.setId(6L);
        mahesh.setIdCardNumber("STU006");
        when(studentRepo.findByIdCardNumber("STU006")).thenReturn(Optional.of(mahesh));

        Authentication studentAuth = new UsernamePasswordAuthenticationToken(
                "STU006", null, List.of(new SimpleGrantedAuthority("ROLE_STUDENT"))
        );

        Fee fee = new Fee();
        fee.setId(10L);
        fee.setStudentId(6L);
        fee.setAcademicYear("2026-2027");
        fee.setTuitionFee(new BigDecimal("20000"));
        fee.setTransportFee(new BigDecimal("4000"));
        fee.setTotalFee(new BigDecimal("24000"));
        fee.setTerm1Paid(new BigDecimal("5000"));
        storedFees.add(fee);

        FeePayment cashPayment = new FeePayment();
        cashPayment.setId(1L);
        cashPayment.setFee(fee);
        cashPayment.setTermNumber(1);
        cashPayment.setAmount(new BigDecimal("2000"));
        cashPayment.setPaymentDate(LocalDate.of(2026, 12, 7));
        cashPayment.setPaidAt(LocalDateTime.of(2026, 12, 7, 14, 20));
        cashPayment.setPaymentMethod("CASH");
        cashPayment.setPaymentStatus("Success");
        cashPayment.setRecordedBy("TCH001");

        FeePayment failedOnline = new FeePayment();
        failedOnline.setId(2L);
        failedOnline.setFee(fee);
        failedOnline.setTermNumber(1);
        failedOnline.setAmount(new BigDecimal("3000"));
        failedOnline.setPaymentDate(LocalDate.of(2026, 12, 7));
        failedOnline.setPaidAt(LocalDateTime.of(2026, 12, 7, 15, 0));
        failedOnline.setPaymentMethod("ONLINE");
        failedOnline.setPaymentStatus("FAILED");

        FeePayment successOnline = new FeePayment();
        successOnline.setId(3L);
        successOnline.setFee(fee);
        successOnline.setTermNumber(1);
        successOnline.setAmount(new BigDecimal("3000"));
        successOnline.setPaymentDate(LocalDate.of(2026, 12, 7));
        successOnline.setPaidAt(LocalDateTime.of(2026, 12, 7, 16, 45));
        successOnline.setPaymentMethod("ONLINE");
        successOnline.setPaymentStatus("Success");

        lenient().when(feeRepository.findById(10L)).thenReturn(Optional.of(fee));
        when(paymentRepository.findByFee_Id(10L)).thenReturn(List.of(cashPayment, failedOnline, successOnline));
        when(paymentRepository.findLatestPaidAtByStudentId(6L)).thenReturn(Optional.of(LocalDateTime.of(2026, 12, 7, 16, 45)));
        when(additionalRepo.findLatestPaymentDateByStudentId(6L)).thenReturn(Optional.empty());

        List<StudentFeeDto> dtos = fullFeeService.getStudentFees(6L, studentAuth);
        assertEquals(1, dtos.size());
        StudentFeeDto dto = dtos.get(0);
        assertEquals(2, dto.getTerm1Payments().size());
        assertEquals(3L, dto.getTerm1Payments().get(0).id());
        assertEquals("ONLINE", dto.getTerm1Payments().get(0).paymentMethod());
        assertEquals(LocalDateTime.of(2026, 12, 7, 16, 45), dto.getTerm1Payments().get(0).paidAt());
        assertEquals("Success", dto.getTerm1Payments().get(0).status());
        assertNull(dto.getTerm1Payments().get(0).recordedBy());

        assertEquals(1L, dto.getTerm1Payments().get(1).id());
        assertEquals("CASH", dto.getTerm1Payments().get(1).paymentMethod());
        assertEquals(LocalDateTime.of(2026, 12, 7, 14, 20), dto.getTerm1Payments().get(1).paidAt());
        assertEquals("TCH001", dto.getTerm1Payments().get(1).recordedBy());
        assertEquals("Success", dto.getTerm1Payments().get(1).status());

        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new FeeController(fullFeeService)).build();
        mockMvc.perform(get("/api/fees/10/payments").principal(studentAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].paymentMethod").value("ONLINE"))
                .andExpect(jsonPath("$[0].status").value("Success"))
                .andExpect(jsonPath("$[1].paymentMethod").value("CASH"))
                .andExpect(jsonPath("$[1].recordedBy").value("TCH001"));
    }
}
