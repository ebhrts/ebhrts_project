package com.school.student;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.school.admission.Admission;
import com.school.admission.AdmissionRepository;
import com.school.auth.User;
import com.school.auth.UserRepository;
import com.school.student.dto.StudentProfileDto;
import com.school.student.dto.UpdateStudentProfileRequest;
import com.school.teacher.ClassRepresentative;
import com.school.teacher.ClassRepresentativeRepository;
import com.school.teacher.Teacher;
import com.school.teacher.TeacherRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class StudentServiceTest {

    @Mock
    private StudentRepository studentRepository;

    @Mock
    private AdmissionRepository admissionRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private TeacherRepository teacherRepository;

    @Mock
    private ClassRepresentativeRepository classRepresentativeRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    private StudentService studentService;

    @BeforeEach
    void setUp() {
        studentService = new StudentService(
                studentRepository,
                admissionRepository,
                userRepository,
                teacherRepository,
                classRepresentativeRepository,
                passwordEncoder
        );
    }

    @Test
    void getCurrentStudentProfile_resolvesClassTeacherNameAndRepresentativeRole() {
        Student student = buildSampleStudent();

        Teacher teacherOther = new Teacher();
        teacherOther.setFullName("Anita Sharma");
        teacherOther.setClassTeacherFor("7th");
        teacherOther.setActive(true);

        Teacher teacherClass8 = new Teacher();
        teacherClass8.setFullName("Ramesh Kulkarni");
        teacherClass8.setClassTeacherFor("8th");
        teacherClass8.setActive(true);

        ClassRepresentative rep = new ClassRepresentative();
        rep.setId(3L);
        rep.setStudentId(10L);
        rep.setClassName("8th");
        rep.setRoleType("CLASS_MONITOR");

        when(studentRepository.findByIdCardNumber("STU1001")).thenReturn(Optional.of(student));
        when(teacherRepository.findByActiveTrueOrderByIdAsc()).thenReturn(List.of(teacherOther, teacherClass8));
        when(classRepresentativeRepository.findByStudentIdOrderByIdDesc(10L)).thenReturn(List.of(rep));

        StudentProfileDto profile = studentService.getCurrentStudentProfile("STU1001");

        assertEquals("Ramesh Kulkarni", profile.getClassTeacherName());
        assertEquals("8th", profile.getStudentClass());
        assertEquals("STU1001", profile.getIdNumber());
        assertEquals("Class Monitor", profile.getRepresentativeRole());
    }

    @Test
    void getCurrentStudentProfile_returnsNotAssignedWhenNoClassTeacherMatches() {
        Student student = buildSampleStudent();
        when(studentRepository.findByIdCardNumber("STU1001")).thenReturn(Optional.of(student));
        when(teacherRepository.findByActiveTrueOrderByIdAsc()).thenReturn(List.of());

        StudentProfileDto profile = studentService.getCurrentStudentProfile("STU1001");

        assertEquals("Not Assigned", profile.getClassTeacherName());
    }

    @Test
    void updateCurrentStudentProfile_updatesOnlyEightAllowedFieldsAndPreservesRestrictedFields() {
        Student student = buildSampleStudent();
        Admission admission = new Admission();
        admission.setId(42L);
        student.setAdmission(admission);

        User linkedUser = new User();
        linkedUser.setUsername("STU1001");
        linkedUser.setRole("STUDENT");

        UpdateStudentProfileRequest request = validUpdateRequest();

        when(studentRepository.findByIdCardNumber("STU1001")).thenReturn(Optional.of(student));
        when(studentRepository.save(any(Student.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userRepository.findByUsername("STU1001")).thenReturn(Optional.of(linkedUser));
        when(teacherRepository.findByActiveTrueOrderByIdAsc()).thenReturn(List.of());

        StudentProfileDto updated = studentService.updateCurrentStudentProfile("STU1001", request);

        assertEquals("Aarav", updated.getFirstName());
        assertEquals("Verma", updated.getLastName());
        assertEquals("9876543210", updated.getPhone());
        assertEquals("Suresh Verma", updated.getFather());
        assertEquals("Kavita Verma", updated.getMother());
        assertEquals("2012-05-14", updated.getDob());
        assertEquals("Male", updated.getGender());
        assertEquals("14 MG Road, Hyderabad", updated.getAddress());

        // Restricted fields must remain untouched
        assertEquals(10L, updated.getId());
        assertEquals(42L, updated.getAdmissionId());
        assertEquals("STU1001", updated.getIdNumber());
        assertEquals("8th", updated.getStudentClass());

        assertEquals("Aarav Verma", linkedUser.getFullName());
        assertEquals("9876543210", linkedUser.getPhone());
        verify(userRepository).save(linkedUser);
    }

    @Test
    void updateCurrentStudentProfile_rejectsRestrictedExtraFields() {
        UpdateStudentProfileRequest request = validUpdateRequest();
        request.handleUnknownField("studentClass", "10th");

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> studentService.updateCurrentStudentProfile("STU1001", request)
        );

        assertNotNull(ex.getMessage());
    }

    @Test
    void updateCurrentStudentProfile_rejectsFutureDateOfBirth() {
        Student student = buildSampleStudent();
        UpdateStudentProfileRequest request = validUpdateRequest();
        request.setDob(LocalDate.now().plusDays(10).toString());

        when(studentRepository.findByIdCardNumber("STU1001")).thenReturn(Optional.of(student));

        assertThrows(
                IllegalArgumentException.class,
                () -> studentService.updateCurrentStudentProfile("STU1001", request)
        );
    }

    private static Student buildSampleStudent() {
        Student student = new Student();
        student.setId(10L);
        student.setIdCardNumber("STU1001");
        student.setStudentClass("8th");
        student.setFirstName("OldFirst");
        student.setLastName("OldLast");
        student.setPhoneNumber("9000000000");
        student.setFatherName("Old Father");
        student.setMotherName("Old Mother");
        student.setDateOfBirth(LocalDate.of(2012, 1, 1));
        student.setGender("Male");
        student.setAddress("Old Address");
        return student;
    }

    private static UpdateStudentProfileRequest validUpdateRequest() {
        UpdateStudentProfileRequest request = new UpdateStudentProfileRequest();
        request.setFirstName("Aarav");
        request.setLastName("Verma");
        request.setPhone("9876543210");
        request.setFather("Suresh Verma");
        request.setMother("Kavita Verma");
        request.setDob("2012-05-14");
        request.setGender("male");
        request.setAddress("14 MG Road, Hyderabad");
        return request;
    }
}
