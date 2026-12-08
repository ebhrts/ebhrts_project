package com.school.teacher;

import com.school.admission.Admission;
import com.school.admission.AdmissionRepository;
import com.school.auth.User;
import com.school.auth.UserRepository;
import com.school.student.Student;
import com.school.student.StudentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyIterable;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TeacherServiceTest {

    @Mock
    private TeacherRepository teacherRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private StudentRepository studentRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private ClassRepresentativeRepository classRepresentativeRepository;

    @Mock
    private AdmissionRepository admissionRepository;

    private TeacherService teacherService;
    private Teacher teacher;
    private Student student6A;
    private Student student6B;
    private Student student8A;
    private Admission admission6A;
    private User user6A;
    private List<ClassRepresentative> repStore;
    private long nextRepId;

    @BeforeEach
    void setUp() {
        repStore = new ArrayList<>();
        nextRepId = 1L;

        teacher = new Teacher();
        teacher.setId(15L);
        teacher.setEmployeeCode("TCH001");
        teacher.setFullName("Suresh Kumar");
        teacher.setClassTeacherFor("6th A");
        teacher.setActive(true);

        admission6A = new Admission();
        admission6A.setId(100L);
        admission6A.setIdCardNumber("999");

        student6A = new Student();
        student6A.setId(1L);
        student6A.setIdCardNumber("999");
        student6A.setFirstName("Mahesh");
        student6A.setLastName("Babu");
        student6A.setFatherName("Father");
        student6A.setMotherName("Mother");
        student6A.setGender("Male");
        student6A.setDateOfBirth(LocalDate.of(2012, 6, 4));
        student6A.setPhoneNumber("8106145131");
        student6A.setAddress("Visakhapatnam");
        student6A.setStudentClass("6th");
        student6A.setAdmission(admission6A);

        student6B = new Student();
        student6B.setId(2L);
        student6B.setIdCardNumber("234");
        student6B.setFirstName("Namitha");
        student6B.setLastName("Amara");
        student6B.setFatherName("Ramana");
        student6B.setMotherName("Lakshmi");
        student6B.setGender("Female");
        student6B.setDateOfBirth(LocalDate.of(2012, 3, 13));
        student6B.setPhoneNumber("8179302177");
        student6B.setAddress("Vivekananda Nagar");
        student6B.setStudentClass("6th");

        student8A = new Student();
        student8A.setId(3L);
        student8A.setIdCardNumber("888");
        student8A.setFirstName("Ravi");
        student8A.setLastName("Kumar");
        student8A.setStudentClass("8th");

        user6A = new User();
        user6A.setId(50L);
        user6A.setUsername("999");
        user6A.setFullName("Mahesh Babu");
        user6A.setPhone("8106145131");

        teacherService = new TeacherService(
                teacherRepository,
                userRepository,
                studentRepository,
                passwordEncoder,
                providerOf(classRepresentativeRepository),
                providerOf(admissionRepository),
                providerOf((JdbcTemplate) null)
        );

        lenient().when(teacherRepository.findByEmployeeCodeIgnoreCase("TCH001")).thenReturn(Optional.of(teacher));
        lenient().when(studentRepository.findAll()).thenAnswer(inv -> List.of(student6A, student6B, student8A));
        lenient().when(studentRepository.findById(1L)).thenReturn(Optional.of(student6A));
        lenient().when(studentRepository.findById(2L)).thenReturn(Optional.of(student6B));
        lenient().when(studentRepository.findById(3L)).thenReturn(Optional.of(student8A));
        lenient().when(studentRepository.save(any(Student.class))).thenAnswer(inv -> inv.getArgument(0));
        lenient().when(admissionRepository.save(any(Admission.class))).thenAnswer(inv -> inv.getArgument(0));
        lenient().when(userRepository.findByUsername("999")).thenReturn(Optional.of(user6A));
        lenient().when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        lenient().when(classRepresentativeRepository.findByClassNameIgnoreCase(anyString()))
                .thenAnswer(inv -> {
                    String cls = inv.getArgument(0);
                    return repStore.stream()
                            .filter(r -> r.getClassName().equalsIgnoreCase(cls))
                            .toList();
                });

        lenient().when(classRepresentativeRepository.save(any(ClassRepresentative.class)))
                .thenAnswer(inv -> {
                    ClassRepresentative rep = inv.getArgument(0);
                    if (rep.getId() == null) {
                        rep.setId(nextRepId++);
                    }
                    repStore.add(rep);
                    return rep;
                });

        lenient().doAnswer(inv -> {
            Iterable<ClassRepresentative> items = inv.getArgument(0);
            for (ClassRepresentative item : items) {
                repStore.remove(item);
            }
            return null;
        }).when(classRepresentativeRepository).deleteAll(anyIterable());
    }

    @SuppressWarnings("unchecked")
    private <T> ObjectProvider<T> providerOf(T instance) {
        ObjectProvider<T> provider = mock(ObjectProvider.class);
        lenient().when(provider.getIfAvailable()).thenReturn(instance);
        return provider;
    }

    @Test
    void classTeacherCanEditStudentInAssignedClassAndSyncsAdmissionAndUser() {
        UpdateClassStudentRequest req = new UpdateClassStudentRequest();
        req.setFirstName("Mahesh");
        req.setLastName("Kumar");
        req.setFatherName("Srinivas");
        req.setMotherName("Padma");
        req.setGender("Male");
        req.setDateOfBirth("2012-06-05");
        req.setPhoneNumber("9998887776");
        req.setAddress("MVP Colony, Vizag");

        ClassStudentDto updated = teacherService.updateClassStudent("TCH001", 1L, req);

        assertEquals("Mahesh Kumar", updated.getFullName());
        assertEquals("Srinivas", updated.getFatherName());
        assertEquals("9998887776", updated.getPhoneNumber());
        assertEquals("Mahesh", admission6A.getFirstName());
        assertEquals("Kumar", admission6A.getLastName());
        assertEquals("Mahesh Kumar", user6A.getFullName());
        assertEquals("9998887776", user6A.getPhone());

        // Student in 8th cannot be edited by 6th A class teacher
        assertThrows(IllegalArgumentException.class,
                () -> teacherService.updateClassStudent("TCH001", 3L, req));
    }

    @Test
    void assignsClassRepresentativesWithOneRolePerStudentAndBlocksOtherClass() {
        AssignRepresentativeRequest assignMonitor = new AssignRepresentativeRequest();
        assignMonitor.setRoleType("CLASS_MONITOR");
        assignMonitor.setStudentId(1L);

        ClassStudentsResponse afterMonitor = teacherService.assignClassRepresentative("TCH001", assignMonitor);
        assertEquals(3, afterMonitor.getRepresentatives().size());
        assertEquals(1L, afterMonitor.getRepresentatives().get(0).getStudentId());
        assertEquals("Class Monitor", afterMonitor.getRepresentatives().get(0).getRoleLabel());

        // Trying to assign the same student (1L) to Cleaning Manager must be rejected
        AssignRepresentativeRequest duplicateStudentRole = new AssignRepresentativeRequest();
        duplicateStudentRole.setRoleType("ENVIRONMENTAL_CLEANING_MANAGER");
        duplicateStudentRole.setStudentId(1L);

        IllegalArgumentException dupEx = assertThrows(IllegalArgumentException.class,
                () -> teacherService.assignClassRepresentative("TCH001", duplicateStudentRole));
        org.junit.jupiter.api.Assertions.assertTrue(
                dupEx.getMessage().contains("already an assigned representative"));
        // Class Monitor remains unchanged
        assertEquals(1L, teacherService.getClassStudentsForTeacher("TCH001")
                .getRepresentatives().get(0).getStudentId());

        // Assign second student (2L) as Social Activities Manager
        AssignRepresentativeRequest assignSocial = new AssignRepresentativeRequest();
        assignSocial.setRoleType("SOCIAL_ACTIVITIES_MANAGER");
        assignSocial.setStudentId(2L);
        ClassStudentsResponse afterSocial = teacherService.assignClassRepresentative("TCH001", assignSocial);
        assertEquals(2L, afterSocial.getRepresentatives().get(2).getStudentId());

        // Clear Class Monitor, then assign 1L as Cleaning Manager succeeds
        AssignRepresentativeRequest clearMonitor = new AssignRepresentativeRequest();
        clearMonitor.setRoleType("CLASS_MONITOR");
        clearMonitor.setStudentId(null);
        ClassStudentsResponse afterClear = teacherService.assignClassRepresentative("TCH001", clearMonitor);
        assertNull(afterClear.getRepresentatives().get(0).getStudentId());

        AssignRepresentativeRequest assignCleaning = new AssignRepresentativeRequest();
        assignCleaning.setRoleType("ENVIRONMENTAL_CLEANING_MANAGER");
        assignCleaning.setStudentId(1L);
        ClassStudentsResponse afterMove = teacherService.assignClassRepresentative("TCH001", assignCleaning);
        assertEquals(1L, afterMove.getRepresentatives().get(1).getStudentId());

        // Reject student from another class
        AssignRepresentativeRequest invalidStudent = new AssignRepresentativeRequest();
        invalidStudent.setRoleType("CLASS_MONITOR");
        invalidStudent.setStudentId(3L);
        assertThrows(IllegalArgumentException.class,
                () -> teacherService.assignClassRepresentative("TCH001", invalidStudent));
    }

    @Test
    void filtersClassStudentsStrictlyByAssignedClassAndSectionAndBlocksUnassignedTeacher() throws Exception {
        Teacher teacherA = new Teacher();
        teacherA.setId(21L);
        teacherA.setEmployeeCode("TCH_6A");
        teacherA.setFullName("Teacher A");
        teacherA.setClassTeacherFor("6th Class - A");
        teacherA.setActive(true);

        Teacher teacherB = new Teacher();
        teacherB.setId(22L);
        teacherB.setEmployeeCode("TCH_7B");
        teacherB.setFullName("Teacher B");
        teacherB.setClassTeacherFor("7th Class - B");
        teacherB.setActive(true);

        Teacher unassigned = new Teacher();
        unassigned.setId(23L);
        unassigned.setEmployeeCode("TCH_NONE");
        unassigned.setFullName("Unassigned Teacher");
        unassigned.setClassTeacherFor(null);
        unassigned.setActive(true);

        Student s6a1 = new Student();
        s6a1.setId(101L);
        s6a1.setFirstName("Aarav");
        s6a1.setLastName("Rao");
        s6a1.setIdCardNumber("6A-01");
        s6a1.setStudentClass("6th A");

        Student s6a2 = new Student();
        s6a2.setId(102L);
        s6a2.setFirstName("Bhavna");
        s6a2.setLastName("Devi");
        s6a2.setIdCardNumber("6A-02");
        s6a2.setStudentClass("6th Class - A");

        Student s6b = new Student();
        s6b.setId(103L);
        s6b.setFirstName("Charan");
        s6b.setLastName("Tej");
        s6b.setIdCardNumber("6B-01");
        s6b.setStudentClass("6th Class - B");

        Student s7b = new Student();
        s7b.setId(104L);
        s7b.setFirstName("Divya");
        s7b.setLastName("Sri");
        s7b.setIdCardNumber("7B-01");
        s7b.setStudentClass("7th Class - B");

        Student s7a = new Student();
        s7a.setId(105L);
        s7a.setFirstName("Eshan");
        s7a.setLastName("Verma");
        s7a.setIdCardNumber("7A-01");
        s7a.setStudentClass("7th Section A");

        when(teacherRepository.findByEmployeeCodeIgnoreCase("TCH_6A")).thenReturn(Optional.of(teacherA));
        when(teacherRepository.findByEmployeeCodeIgnoreCase("TCH_7B")).thenReturn(Optional.of(teacherB));
        when(teacherRepository.findByEmployeeCodeIgnoreCase("TCH_NONE")).thenReturn(Optional.of(unassigned));
        when(studentRepository.findAll()).thenReturn(List.of(s6a1, s6a2, s6b, s7b, s7a));
        when(studentRepository.findById(103L)).thenReturn(Optional.of(s6b));
        when(studentRepository.findById(104L)).thenReturn(Optional.of(s7b));

        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new TeacherController(teacherService)).build();
        Authentication auth6A = new UsernamePasswordAuthenticationToken("TCH_6A", null, List.of());
        Authentication auth7B = new UsernamePasswordAuthenticationToken("TCH_7B", null, List.of());
        Authentication authNone = new UsernamePasswordAuthenticationToken("TCH_NONE", null, List.of());

        // Teacher A sees only 6th Class - Section A students (never 6th B or 7th B/A)
        mockMvc.perform(get("/api/teachers/me/students").principal(auth6A))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.classTeacherFor").value("6th Class - A"))
                .andExpect(jsonPath("$.students.length()").value(2))
                .andExpect(jsonPath("$.students[0].id").value(101))
                .andExpect(jsonPath("$.students[1].id").value(102));

        // Teacher B sees only 7th Class - Section B students
        mockMvc.perform(get("/api/teachers/me/students").principal(auth7B))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.students.length()").value(1))
                .andExpect(jsonPath("$.students[0].id").value(104));

        // Teacher without assignment is blocked (403 Forbidden), never sees all students
        mockMvc.perform(get("/api/teachers/me/students").principal(authNone))
                .andExpect(status().isForbidden());

        // Teacher A cannot update students in 6th B or 7th B
        UpdateClassStudentRequest editReq = new UpdateClassStudentRequest();
        editReq.setFirstName("Updated");
        editReq.setLastName("Name");
        editReq.setFatherName("F");
        editReq.setMotherName("M");
        editReq.setGender("Male");
        editReq.setDateOfBirth("2012-01-01");
        editReq.setPhoneNumber("9999999999");
        editReq.setAddress("Addr");
        assertThrows(IllegalArgumentException.class,
                () -> teacherService.updateClassStudent("TCH_6A", 103L, editReq));
        assertThrows(IllegalArgumentException.class,
                () -> teacherService.updateClassStudent("TCH_6A", 104L, editReq));
    }
}
