package com.school.student.diary;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.school.student.Student;
import com.school.student.StudentRepository;
import com.school.student.diary.dto.CreateDiaryEntryRequest;
import com.school.student.diary.dto.StudentDiaryDto;
import com.school.student.diary.dto.UpdateDiaryEntryRequest;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

@ExtendWith(MockitoExtension.class)
class StudentDiaryServiceTest {

    private static final ZoneId INDIA_ZONE = ZoneId.of("Asia/Kolkata");

    @Mock
    private StudentDiaryRepository diaryRepository;

    @Mock
    private StudentRepository studentRepository;

    @Test
    void createTodayEntry_storesCurrentIndiaDateAndDayName() {
        Clock decClock = Clock.fixed(Instant.parse("2026-12-07T06:00:00Z"), INDIA_ZONE);
        StudentDiaryService service = new StudentDiaryService(diaryRepository, studentRepository, decClock);

        Student student = buildStudent(5L, "STU2001");
        CreateDiaryEntryRequest request = new CreateDiaryEntryRequest();
        request.setDiaryContent("Revised quadratic equations and science lab notes.");

        when(studentRepository.findByIdCardNumber("STU2001")).thenReturn(Optional.of(student));
        when(diaryRepository.findByStudentIdAndDiaryDate(5L, LocalDate.of(2026, 12, 7)))
                .thenReturn(Optional.empty());
        when(diaryRepository.save(any(StudentDiaryEntry.class))).thenAnswer(inv -> {
            StudentDiaryEntry e = inv.getArgument(0);
            e.setId(99L);
            return e;
        });

        StudentDiaryDto created = service.createTodayEntry("STU2001", request);

        assertEquals(99L, created.getId());
        assertEquals(5L, created.getStudentId());
        assertEquals("2026-12-07", created.getDiaryDate());
        assertEquals("Monday", created.getDayName());
        assertEquals("Revised quadratic equations and science lab notes.", created.getDiaryContent());
    }

    @Test
    void createTodayEntry_rejectsSecondEntryOnSameDay() {
        Clock decClock = Clock.fixed(Instant.parse("2026-12-07T06:00:00Z"), INDIA_ZONE);
        StudentDiaryService service = new StudentDiaryService(diaryRepository, studentRepository, decClock);

        Student student = buildStudent(5L, "STU2001");
        StudentDiaryEntry existing = new StudentDiaryEntry();
        existing.setId(77L);

        CreateDiaryEntryRequest request = new CreateDiaryEntryRequest();
        request.setDiaryContent("Duplicate attempt");

        when(studentRepository.findByIdCardNumber("STU2001")).thenReturn(Optional.of(student));
        when(diaryRepository.findByStudentIdAndDiaryDate(5L, LocalDate.of(2026, 12, 7)))
                .thenReturn(Optional.of(existing));

        assertThrows(
                IllegalStateException.class,
                () -> service.createTodayEntry("STU2001", request)
        );
    }

    @Test
    void getEntryByDateSummary_returnsMissingMessageWhenNotFound() {
        Clock decClock = Clock.fixed(Instant.parse("2026-12-07T06:00:00Z"), INDIA_ZONE);
        StudentDiaryService service = new StudentDiaryService(diaryRepository, studentRepository, decClock);

        Student student = buildStudent(5L, "STU2001");
        LocalDate searchedDate = LocalDate.of(2026, 12, 2);

        when(studentRepository.findByIdCardNumber("STU2001")).thenReturn(Optional.of(student));
        when(diaryRepository.findByStudentIdAndDiaryDate(5L, searchedDate))
                .thenReturn(Optional.empty());

        Map<String, Object> result = service.getEntryByDateSummary("STU2001", searchedDate);

        assertEquals("2026-12-02", result.get("date"));
        assertEquals("Wednesday", result.get("dayName"));
        assertFalse((Boolean) result.get("exists"));
        assertNull(result.get("entry"));
        assertEquals("No diary entry found for this date.", result.get("message"));
    }

    @Test
    void updateEntry_rejectsAccessWhenEntryBelongsToAnotherStudent() {
        Clock decClock = Clock.fixed(Instant.parse("2026-12-07T06:00:00Z"), INDIA_ZONE);
        StudentDiaryService service = new StudentDiaryService(diaryRepository, studentRepository, decClock);

        Student caller = buildStudent(5L, "STU2001");
        Student otherOwner = buildStudent(8L, "STU9999");

        StudentDiaryEntry entry = new StudentDiaryEntry();
        entry.setId(33L);
        entry.setStudent(otherOwner);
        entry.setDiaryDate(LocalDate.of(2026, 12, 7));
        entry.setDayName("Monday");
        entry.setDiaryContent("Private note");

        UpdateDiaryEntryRequest request = new UpdateDiaryEntryRequest();
        request.setDiaryContent("Tampered update");

        when(studentRepository.findByIdCardNumber("STU2001")).thenReturn(Optional.of(caller));
        when(diaryRepository.findById(33L)).thenReturn(Optional.of(entry));

        assertThrows(
                AccessDeniedException.class,
                () -> service.updateEntry("STU2001", 33L, request)
        );
    }

    @Test
    void updateAndDeleteOwnEntry_succeedsAndPreservesDate() {
        Clock decClock = Clock.fixed(Instant.parse("2026-12-07T10:00:00Z"), INDIA_ZONE);
        StudentDiaryService service = new StudentDiaryService(diaryRepository, studentRepository, decClock);

        Student owner = buildStudent(5L, "STU2001");
        StudentDiaryEntry entry = new StudentDiaryEntry();
        entry.setId(33L);
        entry.setStudent(owner);
        entry.setDiaryDate(LocalDate.of(2026, 12, 4));
        entry.setDayName("Friday");
        entry.setDiaryContent("Initial note");

        UpdateDiaryEntryRequest request = new UpdateDiaryEntryRequest();
        request.setDiaryContent("Updated homework summary");

        when(studentRepository.findByIdCardNumber("STU2001")).thenReturn(Optional.of(owner));
        when(diaryRepository.findById(33L)).thenReturn(Optional.of(entry));
        when(diaryRepository.save(any(StudentDiaryEntry.class))).thenAnswer(inv -> inv.getArgument(0));

        StudentDiaryDto updated = service.updateEntry("STU2001", 33L, request);
        assertEquals("2026-12-04", updated.getDiaryDate());
        assertEquals("Friday", updated.getDayName());
        assertEquals("Updated homework summary", updated.getDiaryContent());

        service.deleteEntry("STU2001", 33L);
        verify(diaryRepository).delete(entry);
    }

    @Test
    void deleteCompletedPreviousMonthEntries_deletesBeforeFirstDayOfNewMonth() {
        Clock janClock = Clock.fixed(Instant.parse("2027-01-01T00:05:00Z"), INDIA_ZONE);
        StudentDiaryService service = new StudentDiaryService(diaryRepository, studentRepository, janClock);

        when(diaryRepository.deleteByDiaryDateBefore(LocalDate.of(2027, 1, 1))).thenReturn(14);

        int deleted = service.deleteCompletedPreviousMonthEntries();

        assertEquals(14, deleted);
        verify(diaryRepository).deleteByDiaryDateBefore(LocalDate.of(2027, 1, 1));
    }

    @Test
    void getTodayEntrySummary_returnsTodayEntryWhenPresent() {
        Clock decClock = Clock.fixed(Instant.parse("2026-12-07T06:00:00Z"), INDIA_ZONE);
        StudentDiaryService service = new StudentDiaryService(diaryRepository, studentRepository, decClock);

        Student owner = buildStudent(5L, "STU2001");
        StudentDiaryEntry entry = new StudentDiaryEntry();
        entry.setId(15L);
        entry.setStudent(owner);
        entry.setDiaryDate(LocalDate.of(2026, 12, 7));
        entry.setDayName("Monday");
        entry.setDiaryContent("Studied trigonometry.");

        when(studentRepository.findByIdCardNumber("STU2001")).thenReturn(Optional.of(owner));
        when(diaryRepository.findByStudentIdAndDiaryDate(5L, LocalDate.of(2026, 12, 7)))
                .thenReturn(Optional.of(entry));

        Map<String, Object> summary = service.getTodayEntrySummary("STU2001");
        assertTrue((Boolean) summary.get("exists"));
        assertNotNull(summary.get("entry"));
        assertEquals("2026-12-07", summary.get("todayDate"));
        assertEquals("Monday", summary.get("todayDayName"));
    }

    private static Student buildStudent(Long id, String idCardNumber) {
        Student student = new Student();
        student.setId(id);
        student.setIdCardNumber(idCardNumber);
        student.setFirstName("Diya");
        student.setLastName("Nair");
        student.setStudentClass("9th");
        return student;
    }
}
