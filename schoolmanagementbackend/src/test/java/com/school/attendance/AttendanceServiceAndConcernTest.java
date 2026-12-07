package com.school.attendance;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.school.attendance.dto.AttendanceConcernDto;
import com.school.attendance.dto.AttendanceRecordRequest;
import com.school.attendance.dto.CorrectAttendanceRequest;
import com.school.attendance.dto.CreateConcernRequest;
import com.school.attendance.dto.MonthlyAttendanceReportDto;
import com.school.attendance.dto.SaveAttendanceRequest;
import com.school.attendance.dto.UpdateConcernRequest;
import com.school.student.Student;
import com.school.student.StudentRepository;
import com.school.teacher.Teacher;
import com.school.teacher.TeacherRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

@ExtendWith(MockitoExtension.class)
class AttendanceServiceAndConcernTest {

    @Mock
    private AttendanceRepository attendanceRepository;
    @Mock
    private StudentRepository studentRepository;
    @Mock
    private TeacherRepository teacherRepository;
    @Mock
    private AttendanceConcernRepository concernRepository;
    @Mock
    private AttendanceCorrectionAuditRepository auditRepository;

    private AttendanceService attendanceService;
    private AttendanceConcernService concernService;

    private Teacher class6Teacher;
    private Teacher class7Teacher;
    private Teacher unassignedTeacher;
    private Student class6Student;
    private Student class7Student;

    @BeforeEach
    void setUp() {
        attendanceService = new AttendanceService(
                attendanceRepository, studentRepository, teacherRepository);
        concernService = new AttendanceConcernService(
                concernRepository, auditRepository, attendanceRepository, teacherRepository, attendanceService);

        class6Teacher = new Teacher();
        class6Teacher.setId(10L);
        class6Teacher.setEmployeeCode("TCH006");
        class6Teacher.setFullName("Anita Sharma");
        class6Teacher.setClassTeacherFor("Class 6");
        class6Teacher.setActive(true);

        class7Teacher = new Teacher();
        class7Teacher.setId(11L);
        class7Teacher.setEmployeeCode("TCH007");
        class7Teacher.setFullName("Ravi Verma");
        class7Teacher.setClassTeacherFor("Class 7");
        class7Teacher.setActive(true);

        unassignedTeacher = new Teacher();
        unassignedTeacher.setId(12L);
        unassignedTeacher.setEmployeeCode("TCH099");
        unassignedTeacher.setFullName("New Teacher");
        unassignedTeacher.setClassTeacherFor("");
        unassignedTeacher.setActive(true);

        class6Student = new Student();
        class6Student.setId(101L);
        class6Student.setIdCardNumber("STU101");
        class6Student.setFirstName("Aarav");
        class6Student.setLastName("Patel");
        class6Student.setStudentClass("6th");

        class7Student = new Student();
        class7Student.setId(201L);
        class7Student.setIdCardNumber("STU201");
        class7Student.setFirstName("Diya");
        class7Student.setLastName("Nair");
        class7Student.setStudentClass("Class 7");
    }

    private Authentication auth(String username, String role) {
        return new UsernamePasswordAuthenticationToken(
                username, null, List.of(new SimpleGrantedAuthority("ROLE_" + role)));
    }

    @Test
    void teacherCannotAccessAnotherClassAttendance() {
        when(teacherRepository.findByEmployeeCodeIgnoreCase("TCH006"))
                .thenReturn(Optional.of(class6Teacher));

        assertThrows(
                AttendanceForbiddenException.class,
                () -> attendanceService.getClassAttendance(
                        "Class 7", LocalDate.of(2026, 12, 1), auth("TCH006", "TEACHER")));
    }

    @Test
    void teacherWithNoAssignedClassReceivesExpectedMessage() {
        when(teacherRepository.findByEmployeeCodeIgnoreCase("TCH099"))
                .thenReturn(Optional.of(unassignedTeacher));

        AttendanceForbiddenException ex = assertThrows(
                AttendanceForbiddenException.class,
                () -> attendanceService.getClassAttendance(
                        "Class 6", LocalDate.of(2026, 12, 1), auth("TCH099", "TEACHER")));
        assertEquals(
                "No class has been assigned to your account. Please contact the administrator.",
                ex.getMessage());
    }

    @Test
    void teacherCannotSaveAttendanceForStudentOutsideAssignedClass() {
        when(teacherRepository.findByEmployeeCodeIgnoreCase("TCH006"))
                .thenReturn(Optional.of(class6Teacher));
        when(studentRepository.findById(201L)).thenReturn(Optional.of(class7Student));

        SaveAttendanceRequest request = new SaveAttendanceRequest();
        request.setAttendanceDate(LocalDate.of(2026, 12, 1));
        AttendanceRecordRequest rec = new AttendanceRecordRequest();
        rec.setStudentId(201L);
        rec.setStatus("PRESENT");
        request.setRecords(List.of(rec));

        assertThrows(
                AttendanceForbiddenException.class,
                () -> attendanceService.saveAttendance(request, auth("TCH006", "TEACHER")));
        verify(attendanceRepository, never()).save(any());
    }

    @Test
    void studentCannotViewAnotherStudentsAttendanceHistory() {
        when(studentRepository.findById(201L)).thenReturn(Optional.of(class7Student));
        when(studentRepository.findByIdCardNumber("STU101")).thenReturn(Optional.of(class6Student));

        assertThrows(
                AttendanceForbiddenException.class,
                () -> attendanceService.getStudentAttendanceHistory(201L, auth("STU101", "STUDENT")));
    }

    @Test
    void teacherAssignedTo10thALoads10thStudentsWithoutSections() {
        Teacher naveen = new Teacher();
        naveen.setId(15L);
        naveen.setEmployeeCode("TCH010");
        naveen.setFullName("Naveen Kumar");
        naveen.setClassTeacherFor("10th A");
        naveen.setActive(true);

        Student s10 = new Student();
        s10.setId(301L);
        s10.setIdCardNumber("STU301");
        s10.setFirstName("Kiran");
        s10.setLastName("Rao");
        s10.setStudentClass("10th");

        Student s10B = new Student();
        s10B.setId(302L);
        s10B.setIdCardNumber("STU302");
        s10B.setFirstName("Meera");
        s10B.setLastName("Das");
        s10B.setStudentClass("10th B");

        when(teacherRepository.findByEmployeeCodeIgnoreCase("TCH010"))
                .thenReturn(Optional.of(naveen));
        when(studentRepository.findAll()).thenReturn(List.of(class6Student, s10, s10B));
        when(attendanceRepository.findByStudentIdInAndAttendanceDate(anyList(), any()))
                .thenReturn(List.of());
        when(attendanceRepository.findByStudentIdIn(anyList()))
                .thenReturn(List.of());

        var result = attendanceService.getClassAttendance(
                "10th A", LocalDate.of(2026, 12, 7), auth("TCH010", "TEACHER"));

        assertEquals(1, result.size());
        assertEquals("Kiran Rao", result.get(0).getStudentName());
        assertEquals("10th", result.get(0).getClassName());
    }

    @Test
    void monthlyReportCalculatesPercentageFromMarkedDaysOnly() {
        when(teacherRepository.findByEmployeeCodeIgnoreCase("TCH006"))
                .thenReturn(Optional.of(class6Teacher));
        when(studentRepository.findAll()).thenReturn(List.of(class6Student, class7Student));

        List<Attendance> records = new java.util.ArrayList<>();
        for (int day = 1; day <= 20; day++) {
            Attendance a = new Attendance();
            a.setId((long) day);
            a.setStudent(class6Student);
            a.setAttendanceDate(LocalDate.of(2026, 11, day));
            a.setStatus(day <= 18 ? "PRESENT" : "ABSENT");
            records.add(a);
        }
        // Unmarked record should not count as absent
        Attendance unmarked = new Attendance();
        unmarked.setId(99L);
        unmarked.setStudent(class6Student);
        unmarked.setAttendanceDate(LocalDate.of(2026, 11, 21));
        unmarked.setStatus("NOT_MARKED");
        records.add(unmarked);

        when(attendanceRepository.findByStudentIdInAndAttendanceDateBetween(
                anyList(), eq(LocalDate.of(2026, 11, 1)), eq(LocalDate.of(2026, 11, 30))))
                .thenReturn(records);

        MonthlyAttendanceReportDto report = attendanceService.getMonthlyAttendanceReport(
                "Class 6", "11", 2026, auth("TCH006", "TEACHER"));

        assertEquals(1, report.getTotalStudents());
        assertEquals(20, report.getTotalSchoolDays());
        assertEquals(18, report.getPresentRecords());
        assertEquals(2, report.getAbsentRecords());
        assertEquals(90.0, report.getAverageAttendance());
        assertEquals(1, report.getStudents().size());
        assertEquals(20, report.getStudents().get(0).getTotalWorkingDays());
        assertEquals(90.0, report.getStudents().get(0).getAttendancePercentage());
    }

    @Test
    void studentConcernCreationPreventsDuplicatesAndTeacherCanCorrectWithAudit() {
        Attendance absentRecord = new Attendance();
        absentRecord.setId(500L);
        absentRecord.setStudent(class6Student);
        absentRecord.setAttendanceDate(LocalDate.of(2026, 12, 2));
        absentRecord.setStatus("ABSENT");
        absentRecord.setMarkedBy(class6Teacher);

        when(studentRepository.findByIdCardNumber("STU101")).thenReturn(Optional.of(class6Student));
        when(attendanceRepository.findById(500L)).thenReturn(Optional.of(absentRecord));
        when(concernRepository.existsByStudentIdAndAttendanceIdAndConcernStatusIn(
                eq(101L), eq(500L), any())).thenReturn(false);
        when(teacherRepository.findByActiveTrueOrderByIdAsc()).thenReturn(List.of(class6Teacher, class7Teacher));
        when(concernRepository.save(any(AttendanceConcern.class))).thenAnswer(inv -> {
            AttendanceConcern c = inv.getArgument(0);
            if (c.getId() == null) c.setId(700L);
            return c;
        });

        CreateConcernRequest createReq = new CreateConcernRequest();
        createReq.setAttendanceId(500L);
        createReq.setDescription("I attended morning assembly and all classes.");

        AttendanceConcernDto created = concernService.createConcern(createReq, auth("STU101", "STUDENT"));
        assertNotNull(created.getConcernRef());
        assertTrue(created.getConcernRef().startsWith("CON-"));
        assertEquals("PENDING", created.getConcernStatus());
        assertEquals("Anita Sharma", created.getAssignedTeacherName());

        // Duplicate active concern should fail with 409 conflict exception
        when(concernRepository.existsByStudentIdAndAttendanceIdAndConcernStatusIn(
                eq(101L), eq(500L), any())).thenReturn(true);
        assertThrows(
                AttendanceConflictException.class,
                () -> concernService.createConcern(createReq, auth("STU101", "STUDENT")));

        // Teacher from another class cannot update or correct
        AttendanceConcern storedConcern = new AttendanceConcern();
        storedConcern.setId(700L);
        storedConcern.setConcernRef(created.getConcernRef());
        storedConcern.setStudent(class6Student);
        storedConcern.setTeacher(class6Teacher);
        storedConcern.setAttendance(absentRecord);
        storedConcern.setAttendanceDate(absentRecord.getAttendanceDate());
        storedConcern.setRecordedStatus("ABSENT");
        storedConcern.setDescription(createReq.getDescription());
        storedConcern.setConcernStatus("PENDING");

        when(concernRepository.findById(700L)).thenReturn(Optional.of(storedConcern));
        when(teacherRepository.findByEmployeeCodeIgnoreCase("TCH007"))
                .thenReturn(Optional.of(class7Teacher));

        UpdateConcernRequest updateReq = new UpdateConcernRequest();
        updateReq.setStatus("UNDER_REVIEW");
        assertThrows(
                AttendanceForbiddenException.class,
                () -> concernService.updateConcern(700L, updateReq, auth("TCH007", "TEACHER")));

        // Assigned Class 6 teacher corrects ABSENT -> PRESENT with audit
        when(teacherRepository.findByEmployeeCodeIgnoreCase("TCH006"))
                .thenReturn(Optional.of(class6Teacher));

        CorrectAttendanceRequest correctReq = new CorrectAttendanceRequest();
        correctReq.setCorrectionReason("Verified with subject teacher register");
        AttendanceConcernDto corrected = concernService.correctAttendance(
                700L, correctReq, auth("TCH006", "TEACHER"));

        assertEquals("RESOLVED", corrected.getConcernStatus());
        assertEquals("PRESENT", absentRecord.getStatus());

        ArgumentCaptor<AttendanceCorrectionAudit> auditCaptor =
                ArgumentCaptor.forClass(AttendanceCorrectionAudit.class);
        verify(auditRepository).save(auditCaptor.capture());
        assertEquals("ABSENT", auditCaptor.getValue().getPreviousStatus());
        assertEquals("PRESENT", auditCaptor.getValue().getUpdatedStatus());
        assertEquals("Verified with subject teacher register", auditCaptor.getValue().getCorrectionReason());
        assertEquals(10L, auditCaptor.getValue().getUpdatedByTeacher().getId());
    }
}
