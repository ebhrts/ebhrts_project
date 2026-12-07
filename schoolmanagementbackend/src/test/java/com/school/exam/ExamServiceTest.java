package com.school.exam;

import com.school.admission.AdmissionRepository;
import com.school.attendance.Attendance;
import com.school.attendance.AttendanceRepository;
import com.school.auth.UserRepository;
import com.school.exam.dto.ClassPerformanceAnalyticsDto;
import com.school.exam.dto.ExamPermissionDto;
import com.school.exam.dto.MeritListResponseDto;
import com.school.exam.dto.ReportCardDto;
import com.school.student.Student;
import com.school.teacher.Teacher;
import com.school.teacher.TeacherService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ExamServiceTest {

    @Mock
    private ExamRepository examRepository;
    @Mock
    private ExamMarkRepository examMarkRepository;
    @Mock
    private StudentResultRepository studentResultRepository;
    @Mock
    private AdmissionRepository admissionRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private JdbcTemplate jdbcTemplate;
    @Mock
    private TeacherService teacherService;
    @Mock
    private AttendanceRepository attendanceRepository;

    private ExamService examService;

    @BeforeEach
    void setUp() {
        examService = new ExamService(
                examRepository,
                examMarkRepository,
                studentResultRepository,
                admissionRepository,
                userRepository,
                jdbcTemplate,
                teacherService,
                attendanceRepository
        );
    }

    private Authentication auth(String username, String role) {
        return new UsernamePasswordAuthenticationToken(
                username,
                "pass",
                List.of(new SimpleGrantedAuthority(role))
        );
    }

    @Test
    void classTeacherCanCreateExamOnlyForAssignedClassAndSection() {
        Teacher classTeacher = new Teacher();
        classTeacher.setEmployeeCode("T101");
        classTeacher.setClassTeacherFor("10th A");
        when(teacherService.getTeacherByEmployeeCode("T101")).thenReturn(classTeacher);

        ExamPermissionDto perm = examService.getExamPermissions(auth("T101", "ROLE_TEACHER"));
        assertTrue(perm.isCanCreateExam());
        assertEquals("10", perm.getAssignedClass());
        assertEquals("A", perm.getAssignedSection());

        // Allowed for 10 - A
        assertDoesNotThrow(() ->
                examService.verifyClassTeacherAuthorization(auth("T101", "ROLE_TEACHER"), "10", "A"));

        // Forbidden for 9 - A
        ResponseStatusException wrongClassEx = assertThrows(ResponseStatusException.class, () ->
                examService.verifyClassTeacherAuthorization(auth("T101", "ROLE_TEACHER"), "9", "A"));
        assertEquals(HttpStatus.FORBIDDEN, wrongClassEx.getStatusCode());

        // Forbidden for 10 - B
        ResponseStatusException wrongSecEx = assertThrows(ResponseStatusException.class, () ->
                examService.verifyClassTeacherAuthorization(auth("T101", "ROLE_TEACHER"), "10", "B"));
        assertEquals(HttpStatus.FORBIDDEN, wrongSecEx.getStatusCode());
    }

    @Test
    void nonClassTeacherAndStudentAreForbiddenFromCreatingExam() {
        Teacher regularTeacher = new Teacher();
        regularTeacher.setEmployeeCode("T102");
        regularTeacher.setClassTeacherFor("");
        when(teacherService.getTeacherByEmployeeCode("T102")).thenReturn(regularTeacher);

        ExamPermissionDto perm = examService.getExamPermissions(auth("T102", "ROLE_TEACHER"));
        assertFalse(perm.isCanCreateExam());

        ResponseStatusException teacherEx = assertThrows(ResponseStatusException.class, () ->
                examService.verifyClassTeacherAuthorization(auth("T102", "ROLE_TEACHER"), "10", "A"));
        assertEquals(HttpStatus.FORBIDDEN, teacherEx.getStatusCode());

        ResponseStatusException studentEx = assertThrows(ResponseStatusException.class, () ->
                examService.verifyClassTeacherAuthorization(auth("S101", "ROLE_STUDENT"), "10", "A"));
        assertEquals(HttpStatus.FORBIDDEN, studentEx.getStatusCode());
    }

    @Test
    void analyticsAndMeritListHandleTiesAbsentAndIncompleteStudentsCorrectly() {
        Exam mathExam = new Exam();
        mathExam.setId(1L);
        mathExam.setName("Unit Test 1");
        mathExam.setClassName("10");
        mathExam.setSection("A");
        mathExam.setSubject("Mathematics");
        mathExam.setExamDate(LocalDate.of(2026, 7, 10));
        mathExam.setTotalMarks(100);
        mathExam.setDuration(60);
        mathExam.setStatus("COMPLETED");

        when(examRepository.findAll()).thenReturn(List.of(mathExam));
        when(jdbcTemplate.queryForList(anyString(), eq(String.class))).thenReturn(List.of());

        List<Map<String, Object>> studentRows = List.of(
                Map.of("id", 1L, "first_name", "Alice", "last_name", "A", "class", "10th A", "id_card_number", "R01"),
                Map.of("id", 2L, "first_name", "Bob", "last_name", "B", "class", "10th A", "id_card_number", "R02"),
                Map.of("id", 3L, "first_name", "Charlie", "last_name", "C", "class", "10th A", "id_card_number", "R03"),
                Map.of("id", 4L, "first_name", "Diana", "last_name", "D", "class", "10th A", "id_card_number", "R04"),
                Map.of("id", 5L, "first_name", "Evan", "last_name", "E", "class", "10th A", "id_card_number", "R05")
        );
        when(jdbcTemplate.queryForList("SELECT * FROM students ORDER BY id")).thenReturn(studentRows);

        ExamMark m1 = new ExamMark();
        m1.setExamId(1L);
        m1.setStudentId(1L);
        m1.setMarksObtained(BigDecimal.valueOf(95));
        m1.setTotalMarks(100);
        m1.setPercentage(BigDecimal.valueOf(95));
        m1.setGrade("A+");

        ExamMark m2 = new ExamMark();
        m2.setExamId(1L);
        m2.setStudentId(2L);
        m2.setMarksObtained(BigDecimal.valueOf(95));
        m2.setTotalMarks(100);
        m2.setPercentage(BigDecimal.valueOf(95));
        m2.setGrade("A+");

        ExamMark m3 = new ExamMark();
        m3.setExamId(1L);
        m3.setStudentId(3L);
        m3.setMarksObtained(BigDecimal.valueOf(30));
        m3.setTotalMarks(100);
        m3.setPercentage(BigDecimal.valueOf(30));
        m3.setGrade("F");

        when(examMarkRepository.findByExamIdIn(List.of(1L))).thenReturn(List.of(m1, m2, m3));
        when(studentResultRepository.findByExamId(1L)).thenReturn(List.of());

        Student absentStudent = new Student();
        absentStudent.setId(4L);
        Attendance att = new Attendance();
        att.setStudent(absentStudent);
        att.setStatus("ABSENT");
        att.setAttendanceDate(LocalDate.of(2026, 7, 10));
        when(attendanceRepository.findByStudentIdInAndAttendanceDate(anyList(), eq(LocalDate.of(2026, 7, 10))))
                .thenReturn(List.of(att));

        ClassPerformanceAnalyticsDto analytics =
                examService.getClassPerformanceAnalytics("Unit Test 1", "10", "A");

        assertEquals(5, analytics.getTotalStudents());
        assertEquals(3, analytics.getEvaluatedStudents());
        assertEquals(2, analytics.getPassedCount());
        assertEquals(1, analytics.getFailedCount());
        assertEquals(1, analytics.getAbsentCount());
        assertEquals(1, analytics.getIncompleteCount());
        assertEquals(new BigDecimal("73.33"), analytics.getClassAveragePercentage());
        assertEquals(BigDecimal.valueOf(95), analytics.getHighestMarks());
        assertEquals(BigDecimal.valueOf(30), analytics.getLowestMarks());

        MeritListResponseDto merit = examService.getMeritList("Unit Test 1", "10", "A");
        assertEquals(2, merit.getFullMeritList().size());
        assertEquals(1, merit.getFullMeritList().get(0).getRank());
        assertEquals(1, merit.getFullMeritList().get(1).getRank());
        assertEquals(3, merit.getExcludedStudents().size());

        ReportCardDto card = examService.getTeacherReportCard("Unit Test 1", "10", "A", 1L);
        assertEquals("Alice A", card.getStudentName());
        assertEquals(1, card.getRank());
        assertEquals("PASS", card.getResultStatus());

        ReportCardDto failedCard = examService.getTeacherReportCard("Unit Test 1", "10", "A", 3L);
        assertNull(failedCard.getRank());
        assertEquals("FAIL", failedCard.getResultStatus());
    }

    @Test
    void studentMarksheetOnlyReturnsAuthenticatedStudentsOwnPublishedResult() {
        when(jdbcTemplate.queryForList(anyString(), eq(String.class))).thenReturn(List.of());
        when(userRepository.findByUsername("R01")).thenReturn(Optional.empty());
        when(jdbcTemplate.queryForList("SELECT * FROM students ORDER BY id")).thenReturn(List.of(
                Map.of("id", 1L, "first_name", "Alice", "last_name", "A", "class", "10th A", "id_card_number", "R01")
        ));
        when(examMarkRepository.findByStudentId(1L)).thenReturn(List.of());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () ->
                examService.getStudentMarksheet("R01", "Unit Test 1"));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
    }

    @Test
    void class6AndClass7TeachersSeeAndManageOnlyTheirOwnClassAndSection() {
        Teacher class6Teacher = new Teacher();
        class6Teacher.setEmployeeCode("T006");
        class6Teacher.setClassTeacherFor("6th A");

        Teacher class7Teacher = new Teacher();
        class7Teacher.setEmployeeCode("T007");
        class7Teacher.setClassTeacherFor("7th A");

        when(teacherService.getTeacherByEmployeeCode("T006")).thenReturn(class6Teacher);
        when(teacherService.getTeacherByEmployeeCode("T007")).thenReturn(class7Teacher);

        Exam exam6A = new Exam();
        exam6A.setId(101L);
        exam6A.setName("Unit Test 1");
        exam6A.setClassName("6");
        exam6A.setSection("A");
        exam6A.setSubject("Mathematics");

        Exam exam6B = new Exam();
        exam6B.setId(102L);
        exam6B.setName("Unit Test 1");
        exam6B.setClassName("6");
        exam6B.setSection("B");
        exam6B.setSubject("Mathematics");

        Exam exam7A = new Exam();
        exam7A.setId(103L);
        exam7A.setName("Unit Test 1");
        exam7A.setClassName("7");
        exam7A.setSection("A");
        exam7A.setSubject("Science");

        when(examRepository.findAll()).thenReturn(List.of(exam6A, exam6B, exam7A));

        StudentResult res6A = new StudentResult();
        res6A.setExamId(101L);
        res6A.setStudentId(601L);

        StudentResult res7A = new StudentResult();
        res7A.setExamId(103L);
        res7A.setStudentId(701L);

        when(studentResultRepository.findAll()).thenReturn(List.of(res6A, res7A));

        Authentication auth6 = auth("T006", "ROLE_TEACHER");
        Authentication auth7 = auth("T007", "ROLE_TEACHER");

        // Test 1: Class 6 Teacher sees only Class 6 Section A exams & results
        List<Exam> examsFor6 = examService.getExamsForUser(auth6);
        assertEquals(1, examsFor6.size());
        assertEquals(101L, examsFor6.get(0).getId());

        List<StudentResult> resultsFor6 = examService.getResultsForUser(auth6);
        assertEquals(1, resultsFor6.size());
        assertEquals(101L, resultsFor6.get(0).getExamId());

        assertDoesNotThrow(() -> examService.verifyClassTeacherAuthorization(auth6, "6", "A"));
        ResponseStatusException c6Create7 = assertThrows(ResponseStatusException.class, () ->
                examService.verifyClassTeacherAuthorization(auth6, "7", "A"));
        assertEquals(HttpStatus.FORBIDDEN, c6Create7.getStatusCode());

        // Test 2: Class 7 Teacher sees only Class 7 Section A exams & results
        List<Exam> examsFor7 = examService.getExamsForUser(auth7);
        assertEquals(1, examsFor7.size());
        assertEquals(103L, examsFor7.get(0).getId());

        List<StudentResult> resultsFor7 = examService.getResultsForUser(auth7);
        assertEquals(1, resultsFor7.size());
        assertEquals(103L, resultsFor7.get(0).getExamId());

        assertDoesNotThrow(() -> examService.verifyClassTeacherAuthorization(auth7, "7", "A"));

        // Class 7 Teacher attempting to access Class 6 student's marks gets 403 Forbidden
        when(jdbcTemplate.queryForList("SELECT * FROM students WHERE id = ?", 601L)).thenReturn(List.of(
                Map.of("id", 601L, "first_name", "Stu", "last_name", "Six", "class", "6th A")
        ));
        ResponseStatusException c7ReadC6Marks = assertThrows(ResponseStatusException.class, () ->
                examService.getMarksByStudentForUser(601L, auth7));
        assertEquals(HttpStatus.FORBIDDEN, c7ReadC6Marks.getStatusCode());
    }
}
