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
        assertEquals(3, merit.getFullMeritList().size());
        assertEquals(1, merit.getFullMeritList().get(0).getRank());
        assertEquals(1, merit.getFullMeritList().get(1).getRank());
        assertEquals(3, merit.getFullMeritList().get(2).getRank());
        assertEquals(2, merit.getExcludedStudents().size());

        ReportCardDto card = examService.getTeacherReportCard("Unit Test 1", "10", "A", 1L);
        assertEquals("Alice A", card.getStudentName());
        assertEquals(1, card.getRank());
        assertEquals("PASS", card.getResultStatus());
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
}
