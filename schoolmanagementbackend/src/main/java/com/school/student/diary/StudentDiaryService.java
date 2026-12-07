package com.school.student.diary;

import com.school.common.exception.ResourceNotFoundException;
import com.school.student.Student;
import com.school.student.StudentRepository;
import com.school.student.diary.dto.CreateDiaryEntryRequest;
import com.school.student.diary.dto.StudentDiaryDto;
import com.school.student.diary.dto.UpdateDiaryEntryRequest;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.TextStyle;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StudentDiaryService {

    private static final Logger log = LoggerFactory.getLogger(StudentDiaryService.class);
    private static final ZoneId INDIA_ZONE = ZoneId.of("Asia/Kolkata");

    private final StudentDiaryRepository diaryRepository;
    private final StudentRepository studentRepository;
    private final Clock clock;

    @Autowired
    public StudentDiaryService(
            StudentDiaryRepository diaryRepository,
            StudentRepository studentRepository) {
        this(diaryRepository, studentRepository, Clock.system(INDIA_ZONE));
    }

    StudentDiaryService(
            StudentDiaryRepository diaryRepository,
            StudentRepository studentRepository,
            Clock clock) {
        this.diaryRepository = diaryRepository;
        this.studentRepository = studentRepository;
        this.clock = clock;
    }

    @Transactional
    public StudentDiaryDto createTodayEntry(String username, CreateDiaryEntryRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Diary entry request body is required.");
        }
        if (request.getExtraFields() != null && !request.getExtraFields().isEmpty()) {
            throw new IllegalArgumentException(
                    "Unsupported fields cannot be supplied: " + String.join(", ", request.getExtraFields())
            );
        }

        Student student = resolveAuthenticatedStudent(username);
        String content = validateContent(request.getDiaryContent());
        LocalDate today = LocalDate.now(clock);

        if (diaryRepository.findByStudentIdAndDiaryDate(student.getId(), today).isPresent()) {
            throw new IllegalStateException("You have already saved a diary entry for today.");
        }

        LocalDateTime now = LocalDateTime.now(clock);
        StudentDiaryEntry entry = new StudentDiaryEntry();
        entry.setStudent(student);
        entry.setDiaryDate(today);
        entry.setDayName(formatDayName(today));
        entry.setDiaryContent(content);
        entry.setCreatedAt(now);
        entry.setUpdatedAt(now);

        try {
            return StudentDiaryDto.fromEntity(diaryRepository.save(entry));
        } catch (DataIntegrityViolationException ex) {
            throw new IllegalStateException("You have already saved a diary entry for today.", ex);
        }
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getTodayEntrySummary(String username) {
        Student student = resolveAuthenticatedStudent(username);
        LocalDate today = LocalDate.now(clock);
        Optional<StudentDiaryDto> entryOpt = diaryRepository
                .findByStudentIdAndDiaryDate(student.getId(), today)
                .map(StudentDiaryDto::fromEntity);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("todayDate", today.toString());
        response.put("todayDayName", formatDayName(today));
        response.put("exists", entryOpt.isPresent());
        response.put("entry", entryOpt.orElse(null));
        return response;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getEntryByDateSummary(String username, LocalDate date) {
        if (date == null) {
            throw new IllegalArgumentException("A valid date (YYYY-MM-DD) is required.");
        }

        Student student = resolveAuthenticatedStudent(username);
        Optional<StudentDiaryDto> entryOpt = diaryRepository
                .findByStudentIdAndDiaryDate(student.getId(), date)
                .map(StudentDiaryDto::fromEntity);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("date", date.toString());
        response.put("dayName", formatDayName(date));
        response.put("exists", entryOpt.isPresent());
        response.put("entry", entryOpt.orElse(null));
        if (entryOpt.isEmpty()) {
            response.put("message", "No diary entry found for this date.");
        }
        return response;
    }

    @Transactional
    public StudentDiaryDto updateEntry(String username, Long entryId, UpdateDiaryEntryRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Diary update request body is required.");
        }
        if (request.getExtraFields() != null && !request.getExtraFields().isEmpty()) {
            throw new IllegalArgumentException(
                    "Unsupported fields cannot be updated: " + String.join(", ", request.getExtraFields())
            );
        }

        Student student = resolveAuthenticatedStudent(username);
        StudentDiaryEntry entry = diaryRepository.findById(entryId)
                .orElseThrow(() -> new ResourceNotFoundException("Diary entry not found with id: " + entryId));

        verifyOwnership(entry, student);

        entry.setDiaryContent(validateContent(request.getDiaryContent()));
        entry.setUpdatedAt(LocalDateTime.now(clock));

        return StudentDiaryDto.fromEntity(diaryRepository.save(entry));
    }

    @Transactional
    public void deleteEntry(String username, Long entryId) {
        Student student = resolveAuthenticatedStudent(username);
        StudentDiaryEntry entry = diaryRepository.findById(entryId)
                .orElseThrow(() -> new ResourceNotFoundException("Diary entry not found with id: " + entryId));

        verifyOwnership(entry, student);
        diaryRepository.delete(entry);
    }

    /**
     * Automatically deletes personal diary entries from completed previous calendar months.
     * Current month entries (diaryDate >= 1st of current Asia/Kolkata month) are preserved.
     */
    @Scheduled(cron = "0 5 0 * * *", zone = "Asia/Kolkata")
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public int deleteCompletedPreviousMonthEntries() {
        LocalDate firstDayOfCurrentMonth = LocalDate.now(clock).withDayOfMonth(1);
        int deletedCount = diaryRepository.deleteByDiaryDateBefore(firstDayOfCurrentMonth);
        if (deletedCount > 0) {
            log.info("Deleted {} student personal diary entries before {}", deletedCount, firstDayOfCurrentMonth);
        }
        return deletedCount;
    }

    private Student resolveAuthenticatedStudent(String username) {
        if (username == null || username.isBlank()) {
            throw new ResourceNotFoundException("Authenticated student username not found");
        }
        String identifier = username.trim();
        return studentRepository.findByIdCardNumber(identifier)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Student record not found for ID: " + identifier + ". Please ensure the admission is approved."
                ));
    }

    private static void verifyOwnership(StudentDiaryEntry entry, Student student) {
        if (entry.getStudent() == null
                || entry.getStudent().getId() == null
                || !entry.getStudent().getId().equals(student.getId())) {
            throw new AccessDeniedException("You are not authorized to access this diary entry.");
        }
    }

    private static String validateContent(String rawContent) {
        if (rawContent == null || rawContent.isBlank()) {
            throw new IllegalArgumentException("Diary entry cannot be empty.");
        }
        return rawContent.trim();
    }

    private static String formatDayName(LocalDate date) {
        return date.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH);
    }
}
