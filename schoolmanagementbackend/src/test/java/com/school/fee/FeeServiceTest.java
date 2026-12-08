package com.school.fee;

import com.school.fee.dto.FeeClassCountsResponseDto;
import com.school.fee.dto.StudentFeeDto;
import com.school.fee.dto.StudentLastPaymentDateDto;
import com.school.fee.dto.TeacherStudentFeeDto;
import com.school.fee.dto.TeacherStudentFeePageResponseDto;
import com.school.fee.dto.TeacherUpdateFeeRequest;
import com.school.student.Student;
import com.school.student.StudentRepository;
import com.school.teacher.Teacher;
import com.school.teacher.TeacherService;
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
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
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

    @Mock
    private TeacherService teacherService;

    private FeeService feeService;
    private Authentication defaultTeacherAuth;
    private List<Fee> storedFees;
    private AtomicLong feeIdSeq;

    @BeforeEach
    void setUp() {
        storedFees = new ArrayList<>();
        feeIdSeq = new AtomicLong(1L);
        defaultTeacherAuth = new UsernamePasswordAuthenticationToken(
                "TCH001", null, List.of(new SimpleGrantedAuthority("ROLE_TEACHER"))
        );

        Teacher defaultTeacher = new Teacher();
        defaultTeacher.setId(1L);
        defaultTeacher.setEmployeeCode("TCH001");
        defaultTeacher.setFullName("LKG Class Teacher");
        defaultTeacher.setClassTeacherFor("LKG");
        defaultTeacher.setActive(true);
        lenient().when(teacherService.getTeacherByEmployeeCode("TCH001")).thenReturn(defaultTeacher);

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

        feeService = new FeeService(feeRepository, paymentRepository, jdbcTemplateStub, null, null, null, teacherService);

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

        TeacherStudentFeeDto created = feeService.updateTeacherStudentFee(initial, defaultTeacherAuth);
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

        TeacherStudentFeeDto updated = feeService.updateTeacherStudentFee(followUp, defaultTeacherAuth);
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

        TeacherStudentFeeDto withTransport = feeService.updateTeacherStudentFee(addTransportOnly, defaultTeacherAuth);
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

        TeacherStudentFeeDto zeroTransport = feeService.updateTeacherStudentFee(clearTransport, defaultTeacherAuth);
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
                () -> feeService.updateTeacherStudentFee(negativeTransport, defaultTeacherAuth)
        );
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());

        TeacherUpdateFeeRequest legacyRequest = new TeacherUpdateFeeRequest(
                "6", null, null, null,
                new BigDecimal("40000"),
                new BigDecimal("15000"),
                false
        );

        TeacherStudentFeeDto legacyResult = feeService.updateTeacherStudentFee(legacyRequest, defaultTeacherAuth);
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
        ), defaultTeacherAuth);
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
                        .principal(defaultTeacherAuth)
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

        mockMvc.perform(get("/api/fees/teacher/students")
                        .principal(defaultTeacherAuth)
                        .param("query", "6"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].transportFee").value(5000.00))
                .andExpect(jsonPath("$[0].totalFee").value(25000.00))
                .andExpect(jsonPath("$[0].eventName").value("Annual Day Celebration"));

        mockMvc.perform(put("/api/fees/teacher/update")
                        .principal(defaultTeacherAuth)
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

    @Test
    void enforcesClassTeacherIsolationAndDynamicClassStudentCountsAcrossFeeEndpoints() throws Exception {
        record DbStudentFixture(
                Long studentId,
                Long admissionId,
                String idCardNumber,
                String name,
                String className,
                String academicYear
        ) {}

        List<DbStudentFixture> dbStudents = new ArrayList<>(List.of(
                new DbStudentFixture(1L, 101L, "6A01", "Aarav Rao", "6th Class - A", "2026-2027"),
                new DbStudentFixture(2L, 102L, "6A02", "Bhavna Devi", "6th A", "2026-2027"),
                new DbStudentFixture(3L, 103L, "6B01", "Charan Tej", "6th Class - B", "2026-2027"),
                new DbStudentFixture(4L, 104L, "7B01", "Divya Sri", "7th Class - B", "2026-2027"),
                new DbStudentFixture(5L, 105L, "8A01", "Eshan Verma", "8th A", "2026-2027")
        ));

        Teacher teacherA = new Teacher();
        teacherA.setId(10L);
        teacherA.setEmployeeCode("TCH_6A");
        teacherA.setClassTeacherFor("6th Class - A");
        teacherA.setActive(true);

        Teacher teacherB = new Teacher();
        teacherB.setId(11L);
        teacherB.setEmployeeCode("TCH_7B");
        teacherB.setClassTeacherFor("7th Class - B");
        teacherB.setActive(true);

        Teacher unassigned = new Teacher();
        unassigned.setId(12L);
        unassigned.setEmployeeCode("TCH_NONE");
        unassigned.setClassTeacherFor("  ");
        unassigned.setActive(true);

        TeacherService scopedTeacherService = mock(TeacherService.class);
        when(scopedTeacherService.getTeacherByEmployeeCode("TCH_6A")).thenReturn(teacherA);
        when(scopedTeacherService.getTeacherByEmployeeCode("TCH_7B")).thenReturn(teacherB);
        when(scopedTeacherService.getTeacherByEmployeeCode("TCH_NONE")).thenReturn(unassigned);

        JdbcTemplate dynamicJdbc = new JdbcTemplate() {
            @Override
            public <T> List<T> query(String sql, RowMapper<T> rowMapper, Object... args)
                    throws DataAccessException {
                if (sql.contains("SELECT DISTINCT TRIM(academic_year)")) {
                    return List.of();
                }

                // Simulate COUNT(DISTINCT identity) GROUP BY class_name dynamically
                if (sql.contains("COUNT(DISTINCT")) {
                    Map<String, Set<String>> groupedIdentities = new LinkedHashMap<>();
                    for (DbStudentFixture s : dbStudents) {
                        String rawCls = s.className() != null ? s.className().trim() : "";
                        String distinctIdentity = s.studentId() != null
                                ? "S:" + s.studentId()
                                : s.admissionId() != null
                                    ? "A:" + s.admissionId()
                                    : "C:" + s.idCardNumber().toLowerCase();
                        groupedIdentities
                                .computeIfAbsent(rawCls, k -> new LinkedHashSet<>())
                                .add(distinctIdentity);
                    }
                    List<T> counts = new ArrayList<>();
                    int idx = 0;
                    for (Map.Entry<String, Set<String>> entry : groupedIdentities.entrySet()) {
                        ResultSet rs = mock(ResultSet.class);
                        try {
                            when(rs.getString("raw_class_name")).thenReturn(entry.getKey());
                            when(rs.getLong("student_count")).thenReturn((long) entry.getValue().size());
                            counts.add(rowMapper.mapRow(rs, idx++));
                        } catch (SQLException ex) {
                            throw new RuntimeException(ex);
                        }
                    }
                    return counts;
                }

                List<DbStudentFixture> matched = dbStudents.stream()
                        .filter(s -> {
                            if (args == null || args.length == 0) {
                                return true;
                            }
                            for (Object arg : args) {
                                if (arg instanceof Number n && (Long.valueOf(n.longValue()).equals(s.studentId())
                                        || Long.valueOf(n.longValue()).equals(s.admissionId()))) {
                                    return true;
                                }
                                if (arg instanceof String str && str.equalsIgnoreCase(s.idCardNumber())) {
                                    return true;
                                }
                            }
                            return false;
                        })
                        .toList();

                List<T> rows = new ArrayList<>();
                for (int i = 0; i < matched.size(); i++) {
                    DbStudentFixture st = matched.get(i);
                    ResultSet rs = mock(ResultSet.class);
                    try {
                        when(rs.getLong("student_id")).thenReturn(st.studentId());
                        when(rs.getLong("admission_id")).thenReturn(st.admissionId());
                        when(rs.getLong("fee_id")).thenReturn(0L);
                        when(rs.wasNull()).thenReturn(false, false, true);
                        when(rs.getString("id_card_number")).thenReturn(st.idCardNumber());
                        when(rs.getString("student_name")).thenReturn(st.name());
                        when(rs.getString("class_name")).thenReturn(st.className());
                        when(rs.getString("academic_year")).thenReturn(st.academicYear());
                        when(rs.getBigDecimal("tuition_fee")).thenReturn(BigDecimal.ZERO);
                        when(rs.getBigDecimal("transport_fee")).thenReturn(BigDecimal.ZERO);
                        when(rs.getBigDecimal("total_fee")).thenReturn(BigDecimal.ZERO);
                        when(rs.getBigDecimal("term_1_paid")).thenReturn(BigDecimal.ZERO);
                        when(rs.getBigDecimal("term_2_paid")).thenReturn(BigDecimal.ZERO);
                        when(rs.getBigDecimal("term_3_paid")).thenReturn(BigDecimal.ZERO);
                        when(rs.getBigDecimal("term_4_paid")).thenReturn(BigDecimal.ZERO);
                        when(rs.getString("event_name")).thenReturn(null);
                        rows.add(rowMapper.mapRow(rs, i));
                    } catch (SQLException ex) {
                        throw new RuntimeException(ex);
                    }
                }
                return rows;
            }
        };

        FeeService scopedFeeService = new FeeService(
                feeRepository, paymentRepository, dynamicJdbc, null, null, null, scopedTeacherService
        );
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new FeeController(scopedFeeService)).build();

        Authentication auth6A = new UsernamePasswordAuthenticationToken(
                "TCH_6A", null, List.of(new SimpleGrantedAuthority("ROLE_TEACHER"))
        );
        Authentication auth7B = new UsernamePasswordAuthenticationToken(
                "TCH_7B", null, List.of(new SimpleGrantedAuthority("ROLE_TEACHER"))
        );
        Authentication authNone = new UsernamePasswordAuthenticationToken(
                "TCH_NONE", null, List.of(new SimpleGrantedAuthority("ROLE_TEACHER"))
        );
        Authentication adminAuth = new UsernamePasswordAuthenticationToken(
                "ADMIN1", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))
        );

        // 1. Teacher A sees ONLY 6th Class - Section A students (2 students), NOT 6th B or 7th B or 8th A
        mockMvc.perform(get("/api/fees/teacher/students").principal(auth6A))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].studentId").value(1))
                .andExpect(jsonPath("$[1].studentId").value(2));

        // 2. Teacher B sees ONLY 7th Class - Section B student (1 student)
        mockMvc.perform(get("/api/fees/teacher/students").principal(auth7B))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].studentId").value(4));

        // 3. Teacher A cannot query/update Teacher B's student (7th Class - B) or 6th B via API parameters
        mockMvc.perform(get("/api/fees/teacher/students").param("studentId", "4").principal(auth6A))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/fees/teacher/students").param("query", "6B01").principal(auth6A))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/fees/teacher/update")
                        .principal(auth6A)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "studentId": "4",
                                  "totalFee": 20000,
                                  "amountPaid": 5000
                                }
                                """))
                .andExpect(status().isForbidden());

        // 4. Unassigned teacher is blocked on student list, class counts, and update
        mockMvc.perform(get("/api/fees/teacher/students").principal(authNone))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/fees/teacher/class-counts").principal(authNone))
                .andExpect(status().isForbidden());

        // 5. Dynamic class counts for Admin (across all classes) & Teacher A (only assigned class/section)
        FeeClassCountsResponseDto adminCountsInitial = scopedFeeService.getClassStudentCounts(adminAuth, null);
        assertEquals(5L, adminCountsInitial.totalStudents());
        assertEquals(4, adminCountsInitial.classCounts().size());
        assertEquals("6th Class - Section A", adminCountsInitial.classCounts().get(0).displayLabel());
        assertEquals(2L, adminCountsInitial.classCounts().get(0).totalStudents());

        mockMvc.perform(get("/api/fees/teacher/class-counts").principal(auth6A))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assignedClassDisplay").value("6th Class - Section A"))
                .andExpect(jsonPath("$.totalStudents").value(2))
                .andExpect(jsonPath("$.classCounts.length()").value(1))
                .andExpect(jsonPath("$.classCounts[0].totalStudents").value(2));

        // 6. Adding a new student in 6th Class - A increases count (2 -> 3)
        dbStudents.add(new DbStudentFixture(6L, 106L, "6A03", "Farhan Ali", "6th Class - Section A", "2026-2027"));
        // Also simulate duplicate admission/row reference for student 1 -> must NOT inflate count
        dbStudents.add(new DbStudentFixture(1L, 101L, "6A01", "Aarav Rao", "6th Class - A", "2026-2027"));

        FeeClassCountsResponseDto countsAfterAddAndDup = scopedFeeService.getClassStudentCounts(auth6A, null);
        assertEquals(3L, countsAfterAddAndDup.totalStudents());

        // 7. Transferring student 6 from 6th Class - A to 7th Class - B updates BOTH old (3 -> 2) and new (1 -> 2) class counts
        dbStudents.removeIf(s -> Long.valueOf(6L).equals(s.studentId()));
        dbStudents.add(new DbStudentFixture(6L, 106L, "6A03", "Farhan Ali", "7th Class - B", "2026-2027"));
        assertEquals(2L, scopedFeeService.getClassStudentCounts(auth6A, null).totalStudents());
        assertEquals(2L, scopedFeeService.getClassStudentCounts(auth7B, null).totalStudents());

        // 8. Deleting student 6 decreases 7th Class - B count (2 -> 1)
        dbStudents.removeIf(s -> Long.valueOf(6L).equals(s.studentId()));
        assertEquals(1L, scopedFeeService.getClassStudentCounts(auth7B, null).totalStudents());
    }

    @Test
    void paginatesTeacherTuitionFeesBy5WithCombinedGenderAndSortingAndSearch() throws Exception {
        record PagedStudentFixture(
                Long studentId,
                Long admissionId,
                String idCardNumber,
                String name,
                String className,
                String academicYear,
                String gender,
                BigDecimal totalFee,
                BigDecimal term1Paid
        ) {}

        // 12 unique eligible students in 6th Class - A (6 Male, 5 Female, 1 missing gender) + 1 duplicate ID row + 2 students in 7th Class - B
        List<PagedStudentFixture> dbRows = new ArrayList<>(List.of(
                new PagedStudentFixture(15L, 215L, "6A15", "Zoya Khan", "6th Class - A", "2026-2027", "Female", new BigDecimal("24000"), new BigDecimal("6000")),
                new PagedStudentFixture(3L, 203L, "6A03", "Aarav Sharma", "6th Class - A", "2026-2027", "Male", new BigDecimal("20000"), new BigDecimal("5000")),
                new PagedStudentFixture(9L, 209L, "6A09", "Vikram Das", "6th Class - A", "2026-2027", "Male", new BigDecimal("18000"), BigDecimal.ZERO),
                new PagedStudentFixture(1L, 201L, "6A01", "Meera Nair", "6th Class - A", "2026-2027", "Female", new BigDecimal("26000"), new BigDecimal("6500")),
                new PagedStudentFixture(12L, 212L, "6A12", "Kabir Roy", "6th Class - A", "2026-2027", "Male", new BigDecimal("14000"), new BigDecimal("1000")),
                new PagedStudentFixture(6L, 206L, "6A06", "Divya Menon", "6th Class - A", "2026-2027", "Female", new BigDecimal("22000"), new BigDecimal("5500")),
                new PagedStudentFixture(18L, 218L, "6A18", "Rohan Gupta", "6th Class - A", "2026-2027", "Male", new BigDecimal("12000"), new BigDecimal("3000")),
                new PagedStudentFixture(4L, 204L, "6A04", "Ananya Verma", "6th Class - A", "2026-2027", "Female", new BigDecimal("28000"), new BigDecimal("7000")),
                new PagedStudentFixture(11L, 211L, "6A11", "Dev Patel", "6th Class - A", "2026-2027", "Male", new BigDecimal("16000"), BigDecimal.ZERO),
                new PagedStudentFixture(7L, 207L, "6A07", "Sanya Bose", "6th Class - A", "2026-2027", "Female", new BigDecimal("10000"), BigDecimal.ZERO),
                new PagedStudentFixture(20L, 220L, "6A20", "Bilal Ahmed", "6th Class - A", "2026-2027", "Male", new BigDecimal("30000"), new BigDecimal("7500")),
                new PagedStudentFixture(8L, 208L, "6A08", "Kiran Unknown", "6th Class - A", "2026-2027", null, new BigDecimal("15000"), BigDecimal.ZERO),
                // Duplicate row for student 3 -> must be deduplicated cleanly
                new PagedStudentFixture(3L, 203L, "6A03", "Aarav Sharma", "6th Class - A", "2026-2027", "Male", new BigDecimal("20000"), new BigDecimal("5000")),
                // Other class (excluded for TCH_6A)
                new PagedStudentFixture(99L, 299L, "7B99", "Tarun 7B", "7th Class - B", "2026-2027", "Male", new BigDecimal("40000"), BigDecimal.ZERO)
        ));

        Teacher teacher6A = new Teacher();
        teacher6A.setId(21L);
        teacher6A.setEmployeeCode("TCH_6A");
        teacher6A.setClassTeacherFor("6th Class - A");
        teacher6A.setActive(true);

        TeacherService pagedTeacherService = mock(TeacherService.class);
        when(pagedTeacherService.getTeacherByEmployeeCode("TCH_6A")).thenReturn(teacher6A);

        JdbcTemplate pagedJdbc = new JdbcTemplate() {
            @Override
            public <T> List<T> query(String sql, RowMapper<T> rowMapper, Object... args) throws DataAccessException {
                if (sql.contains("SELECT DISTINCT TRIM(academic_year)") || sql.contains("COUNT(DISTINCT")) {
                    return List.of();
                }
                List<T> rows = new ArrayList<>();
                for (int i = 0; i < dbRows.size(); i++) {
                    PagedStudentFixture st = dbRows.get(i);
                    ResultSet rs = mock(ResultSet.class);
                    try {
                        when(rs.getLong("student_id")).thenReturn(st.studentId());
                        when(rs.getLong("admission_id")).thenReturn(st.admissionId());
                        when(rs.getLong("fee_id")).thenReturn(st.studentId() * 10);
                        when(rs.wasNull()).thenReturn(false, false, false);
                        when(rs.getString("id_card_number")).thenReturn(st.idCardNumber());
                        when(rs.getString("student_name")).thenReturn(st.name());
                        when(rs.getString("class_name")).thenReturn(st.className());
                        when(rs.getString("academic_year")).thenReturn(st.academicYear());
                        when(rs.getBigDecimal("tuition_fee")).thenReturn(st.totalFee());
                        when(rs.getBigDecimal("transport_fee")).thenReturn(BigDecimal.ZERO);
                        when(rs.getBigDecimal("total_fee")).thenReturn(st.totalFee());
                        when(rs.getBigDecimal("term_1_paid")).thenReturn(st.term1Paid());
                        when(rs.getBigDecimal("term_2_paid")).thenReturn(BigDecimal.ZERO);
                        when(rs.getBigDecimal("term_3_paid")).thenReturn(BigDecimal.ZERO);
                        when(rs.getBigDecimal("term_4_paid")).thenReturn(BigDecimal.ZERO);
                        when(rs.getString("event_name")).thenReturn(null);
                        when(rs.getString("gender")).thenReturn(st.gender());
                        rows.add(rowMapper.mapRow(rs, i));
                    } catch (SQLException ex) {
                        throw new RuntimeException(ex);
                    }
                }
                return rows;
            }
        };

        FeeService pagedFeeService = new FeeService(
                feeRepository, paymentRepository, pagedJdbc, null, null, null, pagedTeacherService
        );

        Authentication auth6A = new UsernamePasswordAuthenticationToken(
                "TCH_6A", null, List.of(new SimpleGrantedAuthority("ROLE_TEACHER"))
        );
        Authentication adminAuth = new UsernamePasswordAuthenticationToken(
                "ADMIN1", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))
        );

        // 1. Default pagination: 5 students per page, 12 unique eligible students -> 3 pages (5, 5, 2), default FEE_DESC across ALL 12 before slicing
        TeacherStudentFeePageResponseDto p1 = pagedFeeService.getTeacherStudentFeePage(
                auth6A, null, null, 1, null, "ALL", "FEE_DESC", null, 1, 5
        );
        TeacherStudentFeePageResponseDto p2 = pagedFeeService.getTeacherStudentFeePage(
                auth6A, null, null, 1, null, "ALL", "FEE_DESC", null, 2, 5
        );
        TeacherStudentFeePageResponseDto p3 = pagedFeeService.getTeacherStudentFeePage(
                auth6A, null, null, 1, null, "ALL", "FEE_DESC", null, 3, 5
        );
        assertEquals(12L, p1.totalRecords());
        assertEquals(5, p1.pageSize());
        assertEquals(3, p1.totalPages());
        assertEquals(5, p1.records().size());
        assertEquals(5, p2.records().size());
        assertEquals(2, p3.records().size());
        assertEquals(0, new BigDecimal("30000").compareTo(p1.records().get(0).getTotalFee()));
        assertEquals(0, new BigDecimal("10000").compareTo(p3.records().get(1).getTotalFee()));

        // Out-of-range page clamps cleanly to last valid page
        TeacherStudentFeePageResponseDto pClamped = pagedFeeService.getTeacherStudentFeePage(
                auth6A, null, null, 1, null, "ALL", "FEE_DESC", null, 99, 5
        );
        assertEquals(3, pClamped.page());
        assertEquals(2, pClamped.records().size());

        // 2. Gender filter using database gender column ONLY (Boys = Male -> 6, Girls = Female -> 5; null excluded)
        TeacherStudentFeePageResponseDto boysP1 = pagedFeeService.getTeacherStudentFeePage(
                auth6A, null, null, 1, null, "BOYS", "NAME_ASC", null, 1, 5
        );
        TeacherStudentFeePageResponseDto boysP2 = pagedFeeService.getTeacherStudentFeePage(
                auth6A, null, null, 1, null, "BOYS", "NAME_ASC", null, 2, 5
        );
        assertEquals(6L, boysP1.totalRecords());
        assertEquals(2, boysP1.totalPages());
        assertEquals(5, boysP1.records().size());
        assertEquals(1, boysP2.records().size());
        assertEquals("Aarav Sharma", boysP1.records().get(0).getStudentName());
        assertEquals("Bilal Ahmed", boysP1.records().get(1).getStudentName());
        assertEquals("Vikram Das", boysP2.records().get(0).getStudentName());
        assertTrue(boysP1.records().stream().allMatch(r -> "Male".equalsIgnoreCase(r.getGender())));

        TeacherStudentFeePageResponseDto girlsP1 = pagedFeeService.getTeacherStudentFeePage(
                auth6A, null, null, 1, null, "GIRLS", "NAME_DESC", null, 1, 5
        );
        assertEquals(5L, girlsP1.totalRecords());
        assertEquals(1, girlsP1.totalPages());
        assertEquals("Zoya Khan", girlsP1.records().get(0).getStudentName());
        assertEquals("Ananya Verma", girlsP1.records().get(4).getStudentName());
        assertTrue(girlsP1.records().stream().allMatch(r -> "Female".equalsIgnoreCase(r.getGender())));

        // 3. Remaining sort options across entire matching dataset: FEE_ASC, ID_ASC, ID_DESC
        TeacherStudentFeePageResponseDto feeAsc = pagedFeeService.getTeacherStudentFeePage(
                auth6A, null, null, 1, null, "ALL", "FEE_ASC", null, 1, 5
        );
        assertEquals(0, new BigDecimal("10000").compareTo(feeAsc.records().get(0).getTotalFee()));

        TeacherStudentFeePageResponseDto idAsc = pagedFeeService.getTeacherStudentFeePage(
                auth6A, null, null, 1, null, "ALL", "ID_ASC", null, 1, 5
        );
        assertEquals(1L, idAsc.records().get(0).getStudentId());
        assertEquals(3L, idAsc.records().get(1).getStudentId());

        TeacherStudentFeePageResponseDto idDesc = pagedFeeService.getTeacherStudentFeePage(
                auth6A, null, null, 1, null, "ALL", "ID_DESC", null, 1, 5
        );
        assertEquals(20L, idDesc.records().get(0).getStudentId());

        // 4. Combined filter + search + gender + sort + pagination; Admin sees all classes (13 unique)
        TeacherStudentFeePageResponseDto filteredStatusGirls = pagedFeeService.getTeacherStudentFeePage(
                auth6A, null, null, 1, "Fully Paid", "GIRLS", "FEE_ASC", null, 1, 5
        );
        assertEquals(4L, filteredStatusGirls.totalRecords());
        assertEquals("Divya Menon", filteredStatusGirls.records().get(0).getStudentName());

        TeacherStudentFeePageResponseDto searchBoys = pagedFeeService.getTeacherStudentFeePage(
                auth6A, "Sharma", null, 1, null, "BOYS", "ID_ASC", null, 1, 5
        );
        assertEquals(1L, searchBoys.totalRecords());
        assertEquals("Aarav Sharma", searchBoys.records().get(0).getStudentName());

        TeacherStudentFeePageResponseDto adminPage = pagedFeeService.getTeacherStudentFeePage(
                adminAuth, null, "All Classes", 1, null, "ALL", "ID_DESC", null, 1, 5
        );
        assertEquals(13L, adminPage.totalRecords());
        assertEquals(99L, adminPage.records().get(0).getStudentId());

        // 5. MockMvc HTTP verification for /api/fees/teacher/students/page
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new FeeController(pagedFeeService)).build();
        mockMvc.perform(get("/api/fees/teacher/students/page")
                        .param("gender", "BOYS")
                        .param("sortBy", "NAME_ASC")
                        .param("page", "1")
                        .param("size", "5")
                        .principal(auth6A))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRecords").value(6))
                .andExpect(jsonPath("$.pageSize").value(5))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.records.length()").value(5))
                .andExpect(jsonPath("$.records[0].studentName").value("Aarav Sharma"));
    }
}
