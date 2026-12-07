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
import org.springframework.security.crypto.password.PasswordEncoder;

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
}
