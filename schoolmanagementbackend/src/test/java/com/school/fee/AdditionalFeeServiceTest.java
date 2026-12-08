package com.school.fee;

import com.school.fee.dto.*;
import com.school.teacher.Teacher;
import com.school.teacher.TeacherService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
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

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class AdditionalFeeServiceTest {

    @Mock
    private AdditionalFeeRepository additionalFeeRepository;

    @Mock
    private AdditionalFeePaymentRepository paymentRepository;

    @Mock
    private TeacherService teacherService;

    private AdditionalFeeService additionalFeeService;
    private List<AdditionalFee> storedFees;
    private List<AdditionalFeePayment> storedPayments;
    private List<StudentFixture> students;
    private AtomicLong feeIdSeq;
    private AtomicLong paymentIdSeq;

    private record StudentFixture(Long studentId, Long admissionId, String idCardNumber, String name, String className) {}

    @BeforeEach
    void setUp() {
        storedFees = new ArrayList<>();
        storedPayments = new ArrayList<>();
        students = new ArrayList<>();
        feeIdSeq = new AtomicLong(1L);
        paymentIdSeq = new AtomicLong(1L);

        students.add(new StudentFixture(6L, 106L, "STU006", "Mahesh Kumar", "6th"));
        students.add(new StudentFixture(7L, 107L, "STU007", "Kiran Rao", "6th"));
        students.add(new StudentFixture(8L, 108L, "STU008", "Anusha Devi", "7th"));

        Teacher class6Teacher = new Teacher();
        class6Teacher.setId(1L);
        class6Teacher.setEmployeeCode("TCH001");
        class6Teacher.setClassTeacherFor("6th");
        class6Teacher.setActive(true);

        Teacher nonClassTeacher = new Teacher();
        nonClassTeacher.setId(2L);
        nonClassTeacher.setEmployeeCode("TCH002");
        nonClassTeacher.setClassTeacherFor(null);
        nonClassTeacher.setActive(true);

        lenient().when(teacherService.getTeacherByEmployeeCode("TCH001")).thenReturn(class6Teacher);
        lenient().when(teacherService.getTeacherByEmployeeCode("TCH002")).thenReturn(nonClassTeacher);

        JdbcTemplate jdbcStub = new JdbcTemplate() {
            @Override
            public <T> List<T> query(String sql, RowMapper<T> rowMapper) throws DataAccessException {
                return query(sql, rowMapper, new Object[0]);
            }

            @Override
            public <T> List<T> query(String sql, RowMapper<T> rowMapper, Object... args) throws DataAccessException {
                List<StudentFixture> matched;
                if (sql.contains("WHERE student_id IS NOT NULL")) {
                    matched = students;
                } else if (sql.contains("WHERE student_id = ?") && args.length == 1 && args[0] instanceof Long sid) {
                    matched = students.stream().filter(s -> sid.equals(s.studentId())).toList();
                } else if (args.length >= 1) {
                    String token = String.valueOf(args[args.length - 1]);
                    Long numeric = null;
                    try {
                        numeric = Long.parseLong(token);
                    } catch (NumberFormatException ignored) {}
                    Long finalNumeric = numeric;
                    matched = students.stream()
                            .filter(s -> (finalNumeric != null && (finalNumeric.equals(s.studentId()) || finalNumeric.equals(s.admissionId())))
                                    || s.idCardNumber().equalsIgnoreCase(token))
                            .toList();
                } else {
                    matched = students;
                }

                List<T> results = new ArrayList<>();
                for (int i = 0; i < matched.size(); i++) {
                    StudentFixture st = matched.get(i);
                    ResultSet rs = mock(ResultSet.class);
                    try {
                        when(rs.getLong("student_id")).thenReturn(st.studentId());
                        when(rs.getLong("admission_id")).thenReturn(st.admissionId());
                        when(rs.wasNull()).thenReturn(false, false);
                        when(rs.getString("id_card_number")).thenReturn(st.idCardNumber());
                        when(rs.getString("student_name")).thenReturn(st.name());
                        when(rs.getString("class_name")).thenReturn(st.className());
                        results.add(rowMapper.mapRow(rs, i));
                    } catch (SQLException ex) {
                        throw new RuntimeException(ex);
                    }
                }
                return results;
            }
        };

        additionalFeeService = new AdditionalFeeService(
                additionalFeeRepository,
                paymentRepository,
                teacherService,
                jdbcStub
        );

        lenient().when(additionalFeeRepository.findByStudentIdOrderByUpdatedAtDescIdDesc(anyLong()))
                .thenAnswer(inv -> {
                    Long sid = inv.getArgument(0);
                    return storedFees.stream()
                            .filter(f -> sid.equals(f.getStudentId()))
                            .sorted(Comparator.comparing(AdditionalFee::getId, Comparator.reverseOrder()))
                            .toList();
                });

        lenient().when(additionalFeeRepository.findAllByOrderByUpdatedAtDescIdDesc())
                .thenAnswer(inv -> storedFees.stream()
                        .sorted(Comparator.comparing(AdditionalFee::getId, Comparator.reverseOrder()))
                        .toList());

        lenient().when(additionalFeeRepository.findById(anyLong()))
                .thenAnswer(inv -> {
                    Long id = inv.getArgument(0);
                    return storedFees.stream().filter(f -> id.equals(f.getId())).findFirst();
                });

        lenient().when(additionalFeeRepository.findByStudentAndCategoryAndName(anyLong(), anyString(), anyString()))
                .thenAnswer(inv -> {
                    Long sid = inv.getArgument(0);
                    String cat = inv.getArgument(1);
                    String name = inv.getArgument(2);
                    return storedFees.stream()
                            .filter(f -> sid.equals(f.getStudentId())
                                    && f.getFeeCategory().trim().equalsIgnoreCase(cat.trim())
                                    && f.getFeeName().trim().equalsIgnoreCase(name.trim()))
                            .findFirst();
                });

        lenient().when(additionalFeeRepository.saveAndFlush(any(AdditionalFee.class)))
                .thenAnswer(inv -> {
                    AdditionalFee fee = inv.getArgument(0);
                    if (fee.getId() == null) {
                        fee.setId(feeIdSeq.getAndIncrement());
                        fee.setCreatedAt(LocalDateTime.now());
                        storedFees.add(fee);
                    }
                    fee.setUpdatedAt(LocalDateTime.now());
                    fee.recalculateBalances();
                    return fee;
                });

        lenient().when(paymentRepository.saveAndFlush(any(AdditionalFeePayment.class)))
                .thenAnswer(inv -> {
                    AdditionalFeePayment p = inv.getArgument(0);
                    if (p.getId() == null) {
                        p.setId(paymentIdSeq.getAndIncrement());
                    }
                    if (p.getPaymentDate() == null) {
                        p.setPaymentDate(LocalDateTime.now());
                    }
                    storedPayments.add(p);
                    return p;
                });

        lenient().when(paymentRepository.findByAdditionalFee_IdOrderByPaymentDateDescIdDesc(anyLong()))
                .thenAnswer(inv -> {
                    Long feeId = inv.getArgument(0);
                    return storedPayments.stream()
                            .filter(p -> p.getAdditionalFee() != null && feeId.equals(p.getAdditionalFee().getId()))
                            .sorted(Comparator.comparing(AdditionalFeePayment::getId, Comparator.reverseOrder()))
                            .toList();
                });
    }

    private Authentication auth(String username, String role) {
        return new UsernamePasswordAuthenticationToken(
                username,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + role))
        );
    }

    @Test
    void enforcesOnlyFullyPaidAndNotPaidStatusesAndPreservesMultipleTransactions() {
        Authentication admin = auth("admin", "ADMIN");

        // Pre-assigned fee with totalFee = 1000 -> starts as Not Paid
        AdditionalFeeDto assigned = additionalFeeService.createAdditionalFeeAssignment(
                admin,
                new CreateAdditionalFeeRequest("6", null, null, null, "Sports Fee", "Cricket Tournament", new BigDecimal("1000"), LocalDate.now().plusDays(10))
        );
        assertEquals("Not Paid", assigned.paymentStatus());
        assertEquals(0, new BigDecimal("1000.00").compareTo(assigned.dueAmount()));

        // Partial payment of 400 MUST keep status "Not Paid" (never "Partially Paid")
        AdditionalFeeUpdateResponse partialPay = additionalFeeService.updateAdditionalFee(
                admin,
                new AdditionalFeeUpdateRequest("6", null, null, null, "Sports Fee", "Cricket Tournament", new BigDecimal("400"), null)
        );
        assertEquals("Not Paid", partialPay.fee().paymentStatus());
        assertEquals(0, new BigDecimal("400.00").compareTo(partialPay.fee().paidAmount()));
        assertEquals(0, new BigDecimal("600.00").compareTo(partialPay.fee().dueAmount()));

        // Overpayment (> 600) must be rejected
        ResponseStatusException overpayEx = assertThrows(
                ResponseStatusException.class,
                () -> additionalFeeService.updateAdditionalFee(
                        admin,
                        new AdditionalFeeUpdateRequest("6", null, null, null, "Sports Fee", "Cricket Tournament", new BigDecimal("700"), null)
                )
        );
        assertEquals(HttpStatus.BAD_REQUEST, overpayEx.getStatusCode());

        // Final payment of 600 -> Fully Paid, due = 0, both transactions preserved
        AdditionalFeeUpdateResponse finalPay = additionalFeeService.updateAdditionalFee(
                admin,
                new AdditionalFeeUpdateRequest("6", null, null, null, "Sports Fee", "Cricket Tournament", new BigDecimal("600"), null)
        );
        assertEquals("Fully Paid", finalPay.fee().paymentStatus());
        assertEquals(0, new BigDecimal("1000.00").compareTo(finalPay.fee().paidAmount()));
        assertEquals(0, new BigDecimal("0.00").compareTo(finalPay.fee().dueAmount()));

        List<AdditionalFeePaymentDto> history = additionalFeeService.getPaymentHistory(admin, assigned.id());
        assertEquals(2, history.size());
        assertEquals(0, new BigDecimal("600.00").compareTo(history.get(0).amount()));
        assertEquals(0, new BigDecimal("400.00").compareTo(history.get(1).amount()));
    }

    @Test
    void countsUniqueStudentsCorrectlyAcrossMultipleAdditionalFeesAndPaginatesBy10() {
        Authentication admin = auth("admin", "ADMIN");

        // Student 6 has two fees: Event Fee (Fully Paid) and Computer Fee (Not Paid) -> counts ONCE as Not Paid
        additionalFeeService.updateAdditionalFee(
                admin,
                new AdditionalFeeUpdateRequest("6", null, null, null, "Event Fee", "Annual Day Celebration", new BigDecimal("500"), null)
        );
        additionalFeeService.createAdditionalFeeAssignment(
                admin,
                new CreateAdditionalFeeRequest("6", null, null, null, "Computer Fee", "Coding Lab", new BigDecimal("800"), LocalDate.now().plusDays(5))
        );

        // Student 7 has one fully paid fee -> counts ONCE as Fully Paid
        additionalFeeService.updateAdditionalFee(
                admin,
                new AdditionalFeeUpdateRequest("7", null, null, null, "Event Fee", "Cultural Fest", new BigDecimal("300"), null)
        );

        AdditionalFeePageResponse allSummaryCheck = additionalFeeService.getAdditionalFees(admin, null, null, null, 1, 10);
        assertEquals(3, allSummaryCheck.summary().totalStudents());
        assertEquals(1, allSummaryCheck.summary().fullyPaidStudents());
        assertEquals(2, allSummaryCheck.summary().pendingStudents());
        assertEquals(2, allSummaryCheck.summary().notPaidStudents());
        assertEquals(3, allSummaryCheck.totalRecords());

        // Partial payment on Computer Fee keeps Student 6 in Not Paid Students
        additionalFeeService.updateAdditionalFee(
                admin,
                new AdditionalFeeUpdateRequest("6", null, null, null, "Computer Fee", "Coding Lab", new BigDecimal("250"), null)
        );

        // Clicking Fully Paid Students must exclude Student 6 (even their paid Event Fee) and show only Student 7
        AdditionalFeePageResponse fullyPaidCardView = additionalFeeService.getAdditionalFees(admin, null, null, "Fully Paid", 1, 10);
        assertEquals(1, fullyPaidCardView.totalRecords());
        assertEquals(7L, fullyPaidCardView.records().get(0).studentId());
        assertEquals("Fully Paid", fullyPaidCardView.records().get(0).paymentStatus());
        assertEquals(0, BigDecimal.ZERO.compareTo(fullyPaidCardView.records().get(0).dueAmount()));

        // Clicking Not Paid Students must include partial-payment balance and display status Not Paid
        AdditionalFeePageResponse notPaidCardView = additionalFeeService.getAdditionalFees(admin, null, null, "Not Paid", 1, 10);
        assertEquals(1, notPaidCardView.totalRecords());
        assertEquals(6L, notPaidCardView.records().get(0).studentId());
        assertEquals("Not Paid", notPaidCardView.records().get(0).paymentStatus());
        assertEquals(0, new BigDecimal("550.00").compareTo(notPaidCardView.records().get(0).dueAmount()));

        // Filtering by Event Fee only: Student 6 & 7 paid Event Fee, Student 8 still has no payment -> Total 3, Fully Paid 2, Pending 1
        AdditionalFeePageResponse eventOnly = additionalFeeService.getAdditionalFees(admin, null, "Event Fee", null, 1, 10);
        assertEquals(3, eventOnly.summary().totalStudents());
        assertEquals(2, eventOnly.summary().fullyPaidStudents());
        assertEquals(1, eventOnly.summary().pendingStudents());
        assertEquals(1, eventOnly.summary().notPaidStudents());

        // Add 10 more records for Student 7 so total records = 13 -> verify 10 per page pagination
        for (int i = 1; i <= 10; i++) {
            additionalFeeService.updateAdditionalFee(
                    admin,
                    new AdditionalFeeUpdateRequest("7", null, null, null, "Other Fee", "Extra Activity " + i, new BigDecimal("100"), null)
            );
        }

        AdditionalFeePageResponse page1 = additionalFeeService.getAdditionalFees(admin, null, null, null, 1, 10);
        AdditionalFeePageResponse page2 = additionalFeeService.getAdditionalFees(admin, null, null, null, 2, 10);
        assertEquals(13, page1.totalRecords());
        assertEquals(2, page1.totalPages());
        assertEquals(10, page1.records().size());
        assertEquals(3, page2.records().size());
    }

    @Test
    void enforcesClassTeacherScopeWithHttp403ForUnassignedClassStudents() throws Exception {
        Authentication admin = auth("admin", "ADMIN");
        Authentication class6Teacher = auth("TCH001", "TEACHER");
        Authentication nonClassTeacher = auth("TCH002", "TEACHER");

        // Admin creates fees for Class 6 (student 6) and Class 7 (student 8)
        AdditionalFeeUpdateResponse class6Fee = additionalFeeService.updateAdditionalFee(
                admin,
                new AdditionalFeeUpdateRequest("6", null, null, null, "Sports Fee", "Cricket Tournament", new BigDecimal("250"), null)
        );
        AdditionalFeeUpdateResponse class7Fee = additionalFeeService.updateAdditionalFee(
                admin,
                new AdditionalFeeUpdateRequest("8", null, null, null, "Laboratory Fee", "Science Exhibition", new BigDecimal("450"), null)
        );

        // Class 6 teacher CAN search student 6 (6th), CANNOT search student 8 (7th) -> 403
        AdditionalFeeStudentSearchDto ownStudent = additionalFeeService.searchStudent(class6Teacher, "6");
        assertEquals("Mahesh Kumar", ownStudent.studentName());

        ResponseStatusException searchForbidden = assertThrows(
                ResponseStatusException.class,
                () -> additionalFeeService.searchStudent(class6Teacher, "8")
        );
        assertEquals(HttpStatus.FORBIDDEN, searchForbidden.getStatusCode());

        // Class 6 teacher CANNOT update or view payment history of student 8 (7th) -> 403
        ResponseStatusException updateForbidden = assertThrows(
                ResponseStatusException.class,
                () -> additionalFeeService.updateAdditionalFee(
                        class6Teacher,
                        new AdditionalFeeUpdateRequest("8", null, null, null, "Other Fee", "Unauthorized Fee", new BigDecimal("100"), null)
                )
        );
        assertEquals(HttpStatus.FORBIDDEN, updateForbidden.getStatusCode());

        ResponseStatusException historyForbidden = assertThrows(
                ResponseStatusException.class,
                () -> additionalFeeService.getPaymentHistory(class6Teacher, class7Fee.fee().id())
        );
        assertEquals(HttpStatus.FORBIDDEN, historyForbidden.getStatusCode());

        // Class 6 teacher dashboard sees all eligible Class 6 students (6 & 7) in summary and Class 6 fee records
        AdditionalFeePageResponse scopedDashboard = additionalFeeService.getAdditionalFees(class6Teacher, null, null, null, 1, 10);
        assertEquals(2, scopedDashboard.summary().totalStudents());
        assertEquals(1, scopedDashboard.summary().fullyPaidStudents());
        assertEquals(1, scopedDashboard.summary().pendingStudents());
        assertEquals(1, scopedDashboard.totalRecords());
        assertEquals(class6Fee.fee().id(), scopedDashboard.records().get(0).id());

        // Non-class teacher gets 403
        ResponseStatusException nonClassEx = assertThrows(
                ResponseStatusException.class,
                () -> additionalFeeService.getAdditionalFees(nonClassTeacher, null, null, null, 1, 10)
        );
        assertEquals(HttpStatus.FORBIDDEN, nonClassEx.getStatusCode());

        // MockMvc HTTP verification for controller endpoints
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new AdditionalFeeController(additionalFeeService)).build();

        mockMvc.perform(get("/api/fees/teacher/additional")
                        .principal(class6Teacher))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.totalStudents").value(2))
                .andExpect(jsonPath("$.summary.fullyPaidStudents").value(1))
                .andExpect(jsonPath("$.summary.pendingStudents").value(1))
                .andExpect(jsonPath("$.records[0].studentId").value(6));

        mockMvc.perform(get("/api/fees/teacher/additional/student/search")
                        .param("query", "8")
                        .principal(class6Teacher))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/fees/teacher/additional/update")
                        .principal(class6Teacher)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "query": "6",
                                  "feeCategory": "Event Fee",
                                  "eventName": "Annual Day Celebration",
                                  "amount": 500
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fee.eventName").value("Annual Day Celebration"))
                .andExpect(jsonPath("$.fee.paymentStatus").value("Fully Paid"))
                .andExpect(jsonPath("$.payment.amount").value(500.0));
    }

    @Test
    void calculatesAdditionalFeeSummaryForTenEligibleStudentsAcrossZeroPartialFullAndDynamicDbChanges() {
        Authentication admin = auth("admin", "ADMIN");
        students.clear();
        for (int i = 1; i <= 10; i++) {
            long sid = 100L + i;
            students.add(new StudentFixture(sid, 1000L + i, "STU" + sid, "Student " + i, "8th Class - A"));
        }

        // Case 1: Nobody has paid yet -> Total 10, Fully Paid 0, Pending 10
        AdditionalFeePageResponse initial = additionalFeeService.getAdditionalFees(admin, null, null, null, 1, 10);
        assertEquals(10, initial.summary().totalStudents());
        assertEquals(0, initial.summary().fullyPaidStudents());
        assertEquals(10, initial.summary().pendingStudents());

        // Case 2: 1 student completely pays -> Total 10, Fully Paid 1, Pending 9
        additionalFeeService.updateAdditionalFee(
                admin,
                new AdditionalFeeUpdateRequest("101", null, null, null, "Sports Fee", "Track Meet", new BigDecimal("500"), null)
        );
        AdditionalFeePageResponse onePaid = additionalFeeService.getAdditionalFees(admin, null, null, null, 1, 10);
        assertEquals(10, onePaid.summary().totalStudents());
        assertEquals(1, onePaid.summary().fullyPaidStudents());
        assertEquals(9, onePaid.summary().pendingStudents());

        // Case 3: 2 more students pay in full (3 total), 1 pays PARTIALLY, 1 has 1 full + 1 unpaid -> Fully Paid 3, Pending 7
        additionalFeeService.updateAdditionalFee(
                admin,
                new AdditionalFeeUpdateRequest("102", null, null, null, "Sports Fee", "Track Meet", new BigDecimal("500"), null)
        );
        additionalFeeService.updateAdditionalFee(
                admin,
                new AdditionalFeeUpdateRequest("103", null, null, null, "Sports Fee", "Track Meet", new BigDecimal("500"), null)
        );
        additionalFeeService.createAdditionalFeeAssignment(
                admin,
                new CreateAdditionalFeeRequest("104", null, null, null, "Computer Fee", "Coding Workshop", new BigDecimal("1000"), LocalDate.now().plusDays(10))
        );
        additionalFeeService.updateAdditionalFee(
                admin,
                new AdditionalFeeUpdateRequest("104", null, null, null, "Computer Fee", "Coding Workshop", new BigDecimal("400"), null)
        );
        additionalFeeService.updateAdditionalFee(
                admin,
                new AdditionalFeeUpdateRequest("105", null, null, null, "Event Fee", "Annual Day", new BigDecimal("300"), null)
        );
        additionalFeeService.createAdditionalFeeAssignment(
                admin,
                new CreateAdditionalFeeRequest("105", null, null, null, "Laboratory Fee", "Science Fair", new BigDecimal("600"), LocalDate.now().plusDays(10))
        );

        AdditionalFeePageResponse threePaid = additionalFeeService.getAdditionalFees(admin, null, null, null, 1, 10);
        assertEquals(10, threePaid.summary().totalStudents());
        assertEquals(3, threePaid.summary().fullyPaidStudents());
        assertEquals(7, threePaid.summary().pendingStudents());

        // Pending filter must return partial/unpaid balances without excluding partial payments
        AdditionalFeePageResponse pendingFilter = additionalFeeService.getAdditionalFees(admin, null, null, "Pending", 1, 10);
        assertEquals(2, pendingFilter.totalRecords());

        // Dynamic DB update: duplicate join row for student 101 does NOT inflate count; adding student 111 increases total -> 11, pending -> 8
        students.add(new StudentFixture(101L, 1001L, "STU101", "Student 1", "8th Class - A"));
        students.add(new StudentFixture(111L, 1011L, "STU111", "Student 11", "8th Class - A"));
        AdditionalFeePageResponse afterAdd = additionalFeeService.getAdditionalFees(admin, null, null, null, 1, 10);
        assertEquals(11, afterAdd.summary().totalStudents());
        assertEquals(3, afterAdd.summary().fullyPaidStudents());
        assertEquals(8, afterAdd.summary().pendingStudents());

        // Deleting an unpaid student (110) decreases Total Students & Pending Students
        students.removeIf(s -> Long.valueOf(110L).equals(s.studentId()));
        AdditionalFeePageResponse afterDelete = additionalFeeService.getAdditionalFees(admin, null, null, null, 1, 10);
        assertEquals(10, afterDelete.summary().totalStudents());
        assertEquals(3, afterDelete.summary().fullyPaidStudents());
        assertEquals(7, afterDelete.summary().pendingStudents());
    }
}
