package com.school.fee;

import com.school.fee.dto.CreateFeeConcernRequest;
import com.school.fee.dto.FeeConcernDto;
import com.school.fee.dto.TeacherFeeConcernsResponse;
import com.school.fee.dto.UpdateFeeConcernRequest;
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
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.SimpleTransactionStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class FeeConcernServiceTest {

    @Mock
    private FeeConcernRepository feeConcernRepository;

    @Mock
    private StudentRepository studentRepository;

    @Mock
    private TeacherService teacherService;

    private FeeConcernService feeConcernService;
    private List<FeeConcern> storedConcerns;
    private List<Student> storedStudents;
    private AtomicLong concernIdSeq;

    @BeforeEach
    void setUp() {
        storedConcerns = new ArrayList<>();
        storedStudents = new ArrayList<>();
        concernIdSeq = new AtomicLong(1L);

        Student mahesh = new Student();
        mahesh.setId(6L);
        mahesh.setIdCardNumber("STU006");
        mahesh.setFirstName("Mahesh");
        mahesh.setLastName("Kumar");
        mahesh.setStudentClass("6th");

        Student anusha = new Student();
        anusha.setId(8L);
        anusha.setIdCardNumber("STU008");
        anusha.setFirstName("Anusha");
        anusha.setLastName("Devi");
        anusha.setStudentClass("7th");

        storedStudents.add(mahesh);
        storedStudents.add(anusha);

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

        lenient().when(studentRepository.findAll()).thenAnswer(inv -> storedStudents);
        lenient().when(studentRepository.findById(anyLong())).thenAnswer(inv -> {
            Long sid = inv.getArgument(0);
            return storedStudents.stream().filter(s -> sid.equals(s.getId())).findFirst();
        });
        lenient().when(studentRepository.findByIdCardNumber(any())).thenAnswer(inv -> {
            String card = inv.getArgument(0);
            return storedStudents.stream()
                    .filter(s -> card != null && card.equalsIgnoreCase(s.getIdCardNumber()))
                    .findFirst();
        });

        lenient().when(feeConcernRepository.saveAndFlush(any(FeeConcern.class))).thenAnswer(inv -> {
            FeeConcern c = inv.getArgument(0);
            if (c.getId() == null) {
                c.setId(concernIdSeq.getAndIncrement());
                c.setCreatedAt(LocalDateTime.now());
            }
            c.setUpdatedAt(LocalDateTime.now());
            if (storedConcerns.stream().noneMatch(existing -> existing.getId().equals(c.getId()))) {
                storedConcerns.add(c);
            }
            return c;
        });

        lenient().when(feeConcernRepository.findById(anyLong())).thenAnswer(inv -> {
            Long id = inv.getArgument(0);
            return storedConcerns.stream().filter(c -> id.equals(c.getId())).findFirst();
        });

        lenient().when(feeConcernRepository.findByStudentIdOrderByCreatedAtDescIdDesc(anyLong())).thenAnswer(inv -> {
            Long sid = inv.getArgument(0);
            return storedConcerns.stream()
                    .filter(c -> sid.equals(c.getStudentId()))
                    .sorted(Comparator.comparing(FeeConcern::getId, Comparator.reverseOrder()))
                    .toList();
        });

        lenient().when(feeConcernRepository.findAllByOrderByCreatedAtDescIdDesc()).thenAnswer(inv ->
                storedConcerns.stream()
                        .sorted(Comparator.comparing(FeeConcern::getId, Comparator.reverseOrder()))
                        .toList()
        );

        feeConcernService = new FeeConcernService(feeConcernRepository, studentRepository, teacherService);
    }

    private Authentication auth(String username, String role) {
        return new UsernamePasswordAuthenticationToken(
                username,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + role))
        );
    }

    @Test
    void enforcesStudentOwnershipAndClassTeacherAccessControl() throws Exception {
        Authentication studentMahesh = auth("STU006", "STUDENT");
        Authentication studentAnusha = auth("STU008", "STUDENT");
        Authentication class6Teacher = auth("TCH001", "TEACHER");
        Authentication nonClassTeacher = auth("TCH002", "TEACHER");
        Authentication admin = auth("admin", "ADMIN");
        Authentication superAdmin = auth("superadmin", "SUPER_ADMIN");

        // Student 6 (6th) and Student 8 (7th) submit concerns
        FeeConcernDto concern6 = feeConcernService.submitStudentConcern(
                studentMahesh,
                new CreateFeeConcernRequest("Transport Fee Issue", "Bus fee amount mismatch.")
        );
        assertEquals(6L, concern6.studentId());
        assertEquals("Pending", concern6.status());

        FeeConcernDto concern8 = feeConcernService.submitStudentConcern(
                studentAnusha,
                new CreateFeeConcernRequest("Payment Receipt Issue", "Receipt not visible.")
        );
        assertEquals(8L, concern8.studentId());

        // Each student sees only their own concerns
        List<FeeConcernDto> maheshConcerns = feeConcernService.getStudentConcerns(studentMahesh);
        assertEquals(1, maheshConcerns.size());
        assertEquals(concern6.id(), maheshConcerns.get(0).id());

        // Teacher cannot submit via student endpoint -> 403
        ResponseStatusException teacherAsStudentEx = assertThrows(
                ResponseStatusException.class,
                () -> feeConcernService.submitStudentConcern(
                        class6Teacher,
                        new CreateFeeConcernRequest("Other", "Unauthorized")
                )
        );
        assertEquals(HttpStatus.FORBIDDEN, teacherAsStudentEx.getStatusCode());

        // Class 6 teacher ONLY sees Class 6 concerns and summary counts
        TeacherFeeConcernsResponse teacherView = feeConcernService.getTeacherFeeConcerns(class6Teacher);
        assertEquals(1, teacherView.summary().totalConcerns());
        assertEquals(1, teacherView.summary().pendingConcerns());
        assertEquals(0, teacherView.summary().resolvedConcerns());
        assertEquals(1, teacherView.concerns().size());
        assertEquals(6L, teacherView.concerns().get(0).studentId());

        // Class 6 teacher CANNOT view or update Class 7 student's concern -> 403
        ResponseStatusException forbiddenView = assertThrows(
                ResponseStatusException.class,
                () -> feeConcernService.getTeacherFeeConcernById(class6Teacher, concern8.id())
        );
        assertEquals(HttpStatus.FORBIDDEN, forbiddenView.getStatusCode());

        ResponseStatusException forbiddenUpdate = assertThrows(
                ResponseStatusException.class,
                () -> feeConcernService.updateTeacherFeeConcern(
                        class6Teacher,
                        concern8.id(),
                        new UpdateFeeConcernRequest("Resolved", "Attempted cross-class update")
                )
        );
        assertEquals(HttpStatus.FORBIDDEN, forbiddenUpdate.getStatusCode());

        // Non-class teacher gets 403
        ResponseStatusException nonClassEx = assertThrows(
                ResponseStatusException.class,
                () -> feeConcernService.getTeacherFeeConcerns(nonClassTeacher)
        );
        assertEquals(HttpStatus.FORBIDDEN, nonClassEx.getStatusCode());

        // Class 6 teacher CAN respond and mark Under Review -> student sees update
        FeeConcernDto reviewed = feeConcernService.updateTeacherFeeConcern(
                class6Teacher,
                concern6.id(),
                new UpdateFeeConcernRequest("Under Review", "Checking transport ledger.")
        );
        assertEquals("Under Review", reviewed.status());
        assertEquals("Checking transport ledger.", reviewed.teacherResponse());

        // Admin and Super Admin see ALL concerns across classes
        TeacherFeeConcernsResponse adminView = feeConcernService.getTeacherFeeConcerns(admin);
        TeacherFeeConcernsResponse superAdminView = feeConcernService.getTeacherFeeConcerns(superAdmin);
        assertEquals(2, adminView.summary().totalConcerns());
        assertEquals(2, superAdminView.summary().totalConcerns());

        // MockMvc HTTP verification
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new FeeConcernController(feeConcernService)).build();

        mockMvc.perform(post("/api/fees/student/concerns")
                        .principal(studentMahesh)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "concernCategory": "Fee Amount Issue",
                                  "concernMessage": "Annual tuition check"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.studentId").value(6))
                .andExpect(jsonPath("$.status").value("Pending"));

        mockMvc.perform(get("/api/fees/student/concerns").principal(studentMahesh))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));

        mockMvc.perform(put("/api/fees/teacher/concerns/" + concern6.id())
                        .principal(class6Teacher)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "status": "Resolved",
                                  "teacherResponse": "Updated your transport fee."
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Resolved"))
                .andExpect(jsonPath("$.teacherResponse").value("Updated your transport fee."));

        mockMvc.perform(put("/api/fees/teacher/concerns/" + concern8.id())
                        .principal(class6Teacher)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "status": "Resolved",
                                  "teacherResponse": "Should be denied"
                                }
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    void ensuresFeeConcernsTableOnceInRequiresNewWritableTransaction() {
        List<String> executedSql = new ArrayList<>();
        JdbcTemplate jdbcStub = new JdbcTemplate() {
            @Override
            public void execute(String sql) throws DataAccessException {
                executedSql.add(sql);
            }
        };

        PlatformTransactionManager txManager = mock(PlatformTransactionManager.class);
        when(txManager.getTransaction(any(TransactionDefinition.class))).thenReturn(new SimpleTransactionStatus());

        FeeConcernService serviceWithDdl = new FeeConcernService(
                feeConcernRepository,
                studentRepository,
                teacherService,
                jdbcStub,
                txManager
        );

        Authentication studentAuth = auth("STU006", "STUDENT");
        Authentication adminAuth = auth("admin", "ADMIN");

        assertTrue(serviceWithDdl.getStudentConcerns(studentAuth).isEmpty());
        assertEquals(0, serviceWithDdl.getTeacherFeeConcerns(adminAuth).summary().totalConcerns());

        ArgumentCaptor<TransactionDefinition> defCaptor = ArgumentCaptor.forClass(TransactionDefinition.class);
        verify(txManager).getTransaction(defCaptor.capture());
        assertEquals(TransactionDefinition.PROPAGATION_REQUIRES_NEW, defCaptor.getValue().getPropagationBehavior());
        assertFalse(defCaptor.getValue().isReadOnly());

        assertEquals(2, executedSql.size());
        assertTrue(executedSql.get(0).contains("CREATE TABLE IF NOT EXISTS fee_concerns"));
        assertTrue(executedSql.get(1).contains("CREATE INDEX IF NOT EXISTS idx_fee_concerns_student_created"));
    }
}
