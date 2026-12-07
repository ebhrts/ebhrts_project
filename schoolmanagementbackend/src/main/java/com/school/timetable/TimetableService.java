package com.school.timetable;

import com.school.common.exception.ResourceNotFoundException;
import com.school.student.Student;
import com.school.student.StudentRepository;
import com.school.teacher.Teacher;
import com.school.teacher.TeacherRepository;
import com.school.teacher.TeacherService;
import com.school.timetable.dto.AbsentAllocateTeacherRequest;
import com.school.timetable.dto.AbsentCoverageResponse;
import com.school.timetable.dto.AbsentCoverageSlotDto;
import com.school.timetable.dto.AbsentReplaceWithFreeRequest;
import com.school.timetable.dto.AbsentReplacementResultDto;
import com.school.timetable.dto.AvailableTeachersResponse;
import com.school.timetable.dto.ClassTimetableResponse;
import com.school.timetable.dto.DayScheduleDto;
import com.school.timetable.dto.GenerateTimetableRequest;
import com.school.timetable.dto.PeriodTimingDto;
import com.school.timetable.dto.SubjectTeacherMappingDto;
import com.school.timetable.dto.SubstituteRequest;
import com.school.timetable.dto.SwapPeriodsRequest;
import com.school.timetable.dto.TeacherOptionDto;
import com.school.timetable.dto.TeacherPeriodDto;
import com.school.timetable.dto.TeacherScheduleResponse;
import com.school.timetable.dto.TimetableMetadataResponse;
import com.school.timetable.dto.TimetablePeriodDto;
import com.school.timetable.dto.UpdatePeriodRequest;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.locks.ReentrantLock;
import java.util.function.Supplier;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class TimetableService {

    public static final String ACADEMIC_YEAR = "2026-2027";
    public static final String SHORT_BREAK = "11:15 AM - 11:30 AM";
    public static final String LUNCH_BREAK = "1:00 PM - 1:45 PM";

    public static final List<String> CLASSES = List.of("6th", "7th", "8th", "9th", "10th");
    public static final List<String> DAYS = List.of(
            "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"
    );
    public static final String FREE_PERIOD_SUBJECT = "Free Period";
    public static final String LIBRARY_SUBJECT = "Library";

    public static final List<String> COMMON_SUBJECTS = List.of(
            "Library", "Free Period"
    );
    public static final List<String> SUBJECTS = List.of(
            "Telugu",
            "Hindi",
            "English",
            "Mathematics",
            "Science",
            "Social Studies",
            "Games",
            "Library",
            "Free Period"
    );
    public static final List<String> HIGH_SCHOOL_SUBJECTS = SUBJECTS;
    public static final List<String> TIMINGS = List.of(
            "9:00 - 9:45",
            "9:45 - 10:30",
            "10:30 - 11:15",
            "11:30 - 12:15",
            "12:15 - 1:00",
            "1:45 - 2:30",
            "2:30 - 3:15"
    );
    private static final List<LocalTime> PERIOD_START_TIMES = List.of(
            LocalTime.of(9, 0),
            LocalTime.of(9, 45),
            LocalTime.of(10, 30),
            LocalTime.of(11, 30),
            LocalTime.of(12, 15),
            LocalTime.of(13, 45),
            LocalTime.of(14, 30)
    );
    private static final List<LocalTime> PERIOD_END_TIMES = List.of(
            LocalTime.of(9, 45),
            LocalTime.of(10, 30),
            LocalTime.of(11, 15),
            LocalTime.of(12, 15),
            LocalTime.of(13, 0),
            LocalTime.of(14, 30),
            LocalTime.of(15, 15)
    );

    private static final DateTimeFormatter HH_MM_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");
    private static final DateTimeFormatter DISPLAY_TIME_FORMATTER = DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH);
    private static final Pattern NUMERIC_CLASS_PATTERN = Pattern.compile("^(?:class\\s*)?(6|7|8|9|10)(?:th)?$", Pattern.CASE_INSENSITIVE);
    private static final Pattern TEACHER_ASSIGNED_CLASS_PATTERN = Pattern.compile("^(?:class\\s*)?(6|7|8|9|10)(?:th)?(?:\\s*-?\\s*[a-z])?$", Pattern.CASE_INSENSITIVE);

    private final TimetableRepository timetableRepository;
    private final TeacherRepository teacherRepository;
    private final TeacherService teacherService;
    private final StudentRepository studentRepository;
    private final TransactionTemplate writeTransactionTemplate;
    private final ReentrantLock writeLock = new ReentrantLock(true);

    public TimetableService(
            TimetableRepository timetableRepository,
            TeacherRepository teacherRepository) {
        this.timetableRepository = timetableRepository;
        this.teacherRepository = teacherRepository;
        this.teacherService = null;
        this.studentRepository = null;
        this.writeTransactionTemplate = null;
    }

    @Autowired
    public TimetableService(
            TimetableRepository timetableRepository,
            TeacherRepository teacherRepository,
            ObjectProvider<TeacherService> teacherServiceProvider,
            ObjectProvider<StudentRepository> studentRepositoryProvider,
            ObjectProvider<PlatformTransactionManager> transactionManagerProvider) {
        this.timetableRepository = timetableRepository;
        this.teacherRepository = teacherRepository;
        this.teacherService = teacherServiceProvider.getIfAvailable();
        this.studentRepository = studentRepositoryProvider.getIfAvailable();
        PlatformTransactionManager txManager = transactionManagerProvider.getIfAvailable();
        this.writeTransactionTemplate = txManager != null ? new TransactionTemplate(txManager) : null;
    }

    @Transactional(readOnly = true)
    public TimetableMetadataResponse getMetadata() {
        List<Teacher> activeTeachers = getActiveTeachers();

        Map<String, List<String>> subjectsByClass = new LinkedHashMap<>();
        Map<String, Map<String, SubjectTeacherMappingDto>> subjectMappingsByClass = new LinkedHashMap<>();
        for (String cls : CLASSES) {
            List<String> validSubjects = SUBJECTS;
            subjectsByClass.put(cls, validSubjects);

            Map<String, SubjectTeacherMappingDto> classMap = new LinkedHashMap<>();
            for (String subj : validSubjects) {
                classMap.put(subj, buildSubjectTeacherMappingForClass(cls, subj, activeTeachers));
            }
            subjectMappingsByClass.put(cls, classMap);
        }

        List<TeacherOptionDto> teacherDetails = activeTeachers.stream()
                .map(t -> new TeacherOptionDto(
                        t.getId(),
                        t.getEmployeeCode(),
                        t.getFullName().trim(),
                        t.getSubjects() != null ? List.copyOf(t.getSubjects()) : List.of(),
                        t.getClassTeacherFor() != null ? t.getClassTeacherFor() : ""
                ))
                .toList();

        List<PeriodTimingDto> periodTimings = buildPeriodTimings();
        List<SubjectTeacherMappingDto> subjectMappings = new ArrayList<>();
        Map<String, SubjectTeacherMappingDto> subjectTeacherMap = new LinkedHashMap<>();
        for (String subj : SUBJECTS) {
            SubjectTeacherMappingDto mapping = buildSubjectTeacherMapping(subj, activeTeachers);
            subjectMappings.add(mapping);
            subjectTeacherMap.put(subj, mapping);
        }

        List<String> activeTeacherNames = activeTeachers.stream()
                .map(t -> t.getFullName().trim())
                .distinct()
                .toList();

        return new TimetableMetadataResponse(
                ACADEMIC_YEAR,
                SHORT_BREAK,
                LUNCH_BREAK,
                CLASSES,
                DAYS,
                TIMINGS,
                activeTeacherNames,
                getScheduledTeacherNames(activeTeacherNames),
                teacherDetails,
                COMMON_SUBJECTS,
                subjectsByClass,
                periodTimings,
                subjectMappings,
                subjectTeacherMap,
                subjectMappingsByClass
        );
    }

    @Transactional(readOnly = true)
    public ClassTimetableResponse getClassTimetable(String className) {
        String normalizedClass = normalizeClassName(className);
        return buildClassTimetableResponse(normalizedClass);
    }

    @Transactional(readOnly = true)
    public ClassTimetableResponse getMyStudentTimetable(String username) {
        String studentClass = getStudentClassName(username);
        return buildClassTimetableResponse(studentClass);
    }

    @Transactional(readOnly = true)
    public String getStudentClassName(String username) {
        if (username == null || username.isBlank()) {
            throw new IllegalArgumentException("Authenticated student username not found.");
        }
        if (studentRepository == null) {
            throw new IllegalStateException("Student repository is not available.");
        }
        Student student = studentRepository.findByIdCardNumber(username.trim())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Student record not found for ID: " + username.trim()
                ));
        String rawClass = student.getStudentClass();
        if (rawClass == null || rawClass.isBlank()) {
            throw new IllegalArgumentException("No class is assigned to your student profile.");
        }
        return normalizeClassName(rawClass);
    }

    @Transactional(readOnly = true)
    public List<ClassTimetableResponse> getAllClassTimetables() {
        List<ClassTimetableResponse> result = new ArrayList<>();
        for (String cls : CLASSES) {
            result.add(buildClassTimetableResponse(cls));
        }
        return result;
    }

    /**
     * Generates conflict-free timetables for classes 6th through 10th using only
     * subject-mapped active teachers stored in the database.
     */
    public List<ClassTimetableResponse> generateTimetable(GenerateTimetableRequest request) {
        return executeSerializedWrite(() -> {
            List<Teacher> dbTeachers = getActiveTeachers();
            if (dbTeachers.isEmpty()) {
                throw new IllegalStateException("No teachers found in database. Please add teachers first.");
            }

            int commonP1 = request != null && request.getCommonPeriod1() != null ? request.getCommonPeriod1() : 4;
            int commonP2 = request != null && request.getCommonPeriod2() != null ? request.getCommonPeriod2() : 7;
            validatePeriod(commonP1);
            validatePeriod(commonP2);
            if (commonP1 == commonP2) {
                throw new IllegalArgumentException("The 2 common periods must be different periods!");
            }

            String commonSub1 = (request != null && request.getCommonSubject1() != null && !request.getCommonSubject1().isBlank())
                    ? request.getCommonSubject1().trim()
                    : "Library";
            String commonSub2 = (request != null && request.getCommonSubject2() != null && !request.getCommonSubject2().isBlank())
                    ? request.getCommonSubject2().trim()
                    : "Games";

            timetableRepository.deleteAllInBatch();
            timetableRepository.flush();

            List<TimetableSlot> generatedSlots = new ArrayList<>();
            Map<String, Integer> teacherLoad = new HashMap<>();
            for (Teacher t : dbTeachers) {
                teacherLoad.put(t.getFullName().trim(), 0);
            }

            for (int d = 0; d < DAYS.size(); d++) {
                String day = DAYS.get(d);
                for (int p = 0; p < TIMINGS.size(); p++) {
                    int periodNum = p + 1;
                    LocalTime start = getDefaultStartTime(periodNum);
                    LocalTime end = getDefaultEndTime(periodNum);

                    if (periodNum == commonP1 || periodNum == commonP2) {
                        String commonSubject = periodNum == commonP1 ? commonSub1 : commonSub2;
                        for (int c = 0; c < CLASSES.size(); c++) {
                            String cls = CLASSES.get(c);
                            if (FREE_PERIOD_SUBJECT.equalsIgnoreCase(commonSubject)) {
                                generatedSlots.add(new TimetableSlot(
                                        cls, day, periodNum, start, end, FREE_PERIOD_SUBJECT,
                                        null, "", null, ACADEMIC_YEAR
                                ));
                                continue;
                            }
                            if (LIBRARY_SUBJECT.equalsIgnoreCase(commonSubject)) {
                                Optional<Teacher> classTeacher = findClassTeacherForClass(cls, dbTeachers);
                                if (classTeacher.isPresent()) {
                                    Teacher ct = classTeacher.get();
                                    generatedSlots.add(new TimetableSlot(
                                            cls, day, periodNum, start, end, LIBRARY_SUBJECT,
                                            ct.getId(), ct.getFullName().trim(), null, ACADEMIC_YEAR
                                    ));
                                }
                                continue;
                            }
                            Optional<Teacher> commonTeacher = findSingleTeacherForSubject(commonSubject, dbTeachers);
                            if (commonTeacher.isPresent()
                                    && cls.equals(CLASSES.get(Math.floorMod(d + p, CLASSES.size())))) {
                                Teacher mapped = commonTeacher.get();
                                generatedSlots.add(new TimetableSlot(
                                        cls, day, periodNum, start, end, commonSubject,
                                        mapped.getId(), mapped.getFullName().trim(), null, ACADEMIC_YEAR
                                ));
                            }
                        }
                        continue;
                    }

                    Set<String> usedTeachersInPeriod = new HashSet<>();
                    for (int c = 0; c < CLASSES.size(); c++) {
                        String cls = CLASSES.get(c);
                        List<String> regularSubjects = getRegularSubjectsForClass(cls, dbTeachers).stream()
                                .filter(subj -> findSingleTeacherForSubject(subj, dbTeachers).isPresent())
                                .toList();
                        if (regularSubjects.isEmpty()) {
                            continue;
                        }

                        List<String> availableSubjects = regularSubjects.stream()
                                .filter(subj -> findAvailableTeacherForSubject(
                                        subj, dbTeachers, usedTeachersInPeriod, teacherLoad
                                ).isPresent())
                                .toList();
                        if (availableSubjects.isEmpty()) {
                            continue;
                        }

                        String chosenSubject = availableSubjects.stream()
                                .min(Comparator.comparingInt(subj -> {
                                    Teacher t = findAvailableTeacherForSubject(
                                            subj, dbTeachers, usedTeachersInPeriod, teacherLoad
                                    ).orElseThrow();
                                    return teacherLoad.getOrDefault(t.getFullName().trim(), 0);
                                }))
                                .orElse(availableSubjects.get(Math.floorMod(c + d + p, availableSubjects.size())));

                        Teacher chosen = findAvailableTeacherForSubject(
                                chosenSubject, dbTeachers, usedTeachersInPeriod, teacherLoad
                        ).orElseThrow();
                        String chosenName = chosen.getFullName().trim();
                        usedTeachersInPeriod.add(chosenName.toLowerCase());
                        teacherLoad.merge(chosenName, 1, Integer::sum);

                        generatedSlots.add(new TimetableSlot(
                                cls, day, periodNum, start, end, chosenSubject,
                                chosen.getId(), chosenName, null, ACADEMIC_YEAR
                        ));
                    }
                }
            }

            timetableRepository.saveAll(generatedSlots);
            return getAllClassTimetables();
        });
    }

    @Transactional(readOnly = true)
    public TeacherScheduleResponse getMyTeacherSchedule(String username) {
        if (username == null || username.isBlank()) {
            throw new IllegalArgumentException("Authenticated teacher username not found.");
        }
        Teacher teacher = resolveTeacherByUsername(username.trim());
        if (teacher == null || teacher.getFullName() == null || teacher.getFullName().isBlank()) {
            throw new ResourceNotFoundException("Teacher profile not found for account: " + username.trim());
        }
        return buildTeacherScheduleResponse(teacher.getFullName().trim(), teacher.getId());
    }

    @Transactional(readOnly = true)
    public TeacherScheduleResponse getTeacherSchedule(String teacherName) {
        if (teacherName == null || teacherName.isBlank()) {
            throw new IllegalArgumentException("Teacher name is required");
        }
        String targetTeacher = resolveTeacherDisplayName(teacherName.trim());
        Long targetId = getActiveTeachers().stream()
                .filter(t -> t.getFullName().trim().equalsIgnoreCase(targetTeacher))
                .map(Teacher::getId)
                .findFirst()
                .orElse(null);
        return buildTeacherScheduleResponse(targetTeacher, targetId);
    }

    public boolean isSameAuthenticatedTeacher(String username, String requestedTeacherName) {
        if (username == null || username.isBlank() || requestedTeacherName == null || requestedTeacherName.isBlank()) {
            return false;
        }
        Teacher teacher = resolveTeacherByUsername(username.trim());
        return teacher != null
                && teacher.getFullName() != null
                && teacher.getFullName().trim().equalsIgnoreCase(requestedTeacherName.trim());
    }

    private TeacherScheduleResponse buildTeacherScheduleResponse(String targetTeacher, Long targetTeacherId) {
        List<TimetableSlot> allSlots = timetableRepository.findAll();
        Map<String, Map<Integer, List<TimetableSlot>>> byDayAndPeriod = new LinkedHashMap<>();
        for (String day : DAYS) {
            byDayAndPeriod.put(day, new LinkedHashMap<>());
        }

        for (TimetableSlot slot : allSlots) {
            if (isSlotTaughtByTeacher(slot, targetTeacher, targetTeacherId)) {
                byDayAndPeriod
                        .computeIfAbsent(slot.getDayOfWeek(), k -> new LinkedHashMap<>())
                        .computeIfAbsent(slot.getPeriodNumber(), k -> new ArrayList<>())
                        .add(slot);
            }
        }

        List<TeacherPeriodDto> periods = new ArrayList<>();
        Set<String> assignedClasses = new LinkedHashSet<>();
        int workingDays = 0;

        for (String day : DAYS) {
            boolean hasClassOnDay = false;
            Map<Integer, List<TimetableSlot>> periodsForDay = byDayAndPeriod.getOrDefault(day, Map.of());
            for (int periodNum = 1; periodNum <= TIMINGS.size(); periodNum++) {
                List<TimetableSlot> matchingSlots = periodsForDay.getOrDefault(periodNum, List.of());
                if (!matchingSlots.isEmpty()) {
                    hasClassOnDay = true;
                    matchingSlots.sort(Comparator.comparingInt(s -> CLASSES.indexOf(s.getClassName())));
                }
                for (TimetableSlot slot : matchingSlots) {
                    assignedClasses.add(slot.getClassName());
                    boolean isSub = slot.getSubstituteTeacherName() != null
                            && !slot.getSubstituteTeacherName().isBlank();
                    LocalTime start = resolveSlotStartTime(slot);
                    LocalTime end = resolveSlotEndTime(slot);
                    periods.add(new TeacherPeriodDto(
                            slot.getDayOfWeek(),
                            slot.getPeriodNumber(),
                            formatTime24(start),
                            formatTime24(end),
                            formatDisplayTimeRange(start, end),
                            slot.getClassName(),
                            slot.getSubject(),
                            isSub
                    ));
                }
            }
            if (hasClassOnDay) {
                workingDays++;
            }
        }

        return new TeacherScheduleResponse(
                targetTeacher,
                ACADEMIC_YEAR,
                SHORT_BREAK,
                LUNCH_BREAK,
                workingDays,
                periods.size(),
                assignedClasses.size(),
                List.copyOf(assignedClasses),
                TIMINGS,
                periods
        );
    }

    @Transactional(readOnly = true)
    public AvailableTeachersResponse getAvailableTeachers(String className, String dayOfWeek, Integer periodNumber) {
        String normalizedClass = normalizeClassName(className);
        String normalizedDay = normalizeDay(dayOfWeek);
        int period = validatePeriod(periodNumber);

        Optional<TimetableSlot> targetOpt = timetableRepository
                .findByClassNameAndDayOfWeekAndPeriodNumber(normalizedClass, normalizedDay, period);

        String subject = targetOpt.map(TimetableSlot::getSubject).orElse("");
        String absentTeacher = targetOpt.map(TimetableSlot::getEffectiveTeacherName).orElse("");
        String currentSubstitute = targetOpt
                .map(TimetableSlot::getSubstituteTeacherName)
                .filter(s -> !s.isBlank())
                .orElse("");

        List<TimetableSlot> slotsAtTime = timetableRepository.findByDayOfWeekAndPeriodNumber(normalizedDay, period);
        List<String> availableTeachers = getFreeTeachersAtTime(slotsAtTime, normalizedClass, absentTeacher);

        return new AvailableTeachersResponse(
                normalizedClass,
                normalizedDay,
                period,
                getTimingForPeriod(period),
                subject,
                absentTeacher,
                currentSubstitute,
                availableTeachers
        );
    }

    public ClassTimetableResponse createSlot(UpdatePeriodRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Timetable entry details are required.");
        }
        return saveSlotInternal(null, request, false);
    }

    public ClassTimetableResponse editSlot(Long id, UpdatePeriodRequest request) {
        if (id == null) {
            throw new IllegalArgumentException("Timetable slot ID is required for editing.");
        }
        if (request == null) {
            throw new IllegalArgumentException("Timetable entry details are required.");
        }
        return saveSlotInternal(id, request, true);
    }

    public ClassTimetableResponse updatePeriod(UpdatePeriodRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Timetable entry details are required.");
        }
        if (request.getId() != null) {
            return saveSlotInternal(request.getId(), request, true);
        }
        return saveSlotInternal(null, request, Boolean.TRUE.equals(request.getAllowOverwrite()));
    }

    private ClassTimetableResponse saveSlotInternal(Long explicitSlotId, UpdatePeriodRequest request, boolean allowUpdateExisting) {
        return executeSerializedWrite(() -> {
            String normalizedClass = normalizeClassName(request.getClassName());
            String normalizedDay = normalizeDay(request.getDayOfWeek());
            int period = validatePeriod(request.getPeriodNumber());

            List<Teacher> activeTeachers = getActiveTeachers();
            String normalizedSubject = normalizeSubject(normalizedClass, request.getSubject(), activeTeachers);

            LocalTime startTime = resolveRequestedTime(
                    request.getStartTime(),
                    getDefaultStartTime(period),
                    "Start time"
            );
            LocalTime endTime = resolveRequestedTime(
                    request.getEndTime(),
                    getDefaultEndTime(period),
                    "End time"
            );
            if (!endTime.isAfter(startTime)) {
                throw new IllegalArgumentException("End time must be after start time.");
            }

            // Identify existing slot if editing.
            TimetableSlot targetSlot = null;
            if (explicitSlotId != null) {
                targetSlot = timetableRepository.findById(explicitSlotId)
                        .orElseThrow(() -> new ResourceNotFoundException("Timetable slot not found: " + explicitSlotId));
                if (!targetSlot.getClassName().equalsIgnoreCase(normalizedClass)) {
                    throw new IllegalArgumentException("Cannot reassign an entry to a different class while editing.");
                }
            } else if (allowUpdateExisting) {
                targetSlot = timetableRepository
                        .findByClassNameAndDayOfWeekAndPeriodNumber(normalizedClass, normalizedDay, period)
                        .orElse(null);
            }

            Long excludedSlotId = targetSlot != null ? targetSlot.getId() : null;

            // Validate Class conflicts (applies to all subjects including Free Period and Library).
            List<TimetableSlot> slotsForDay = timetableRepository.findAll().stream()
                    .filter(s -> normalizedDay.equalsIgnoreCase(s.getDayOfWeek()))
                    .toList();

            validateClassConflict(slotsForDay, normalizedClass, normalizedDay, period, startTime, endTime, excludedSlotId);

            Long resolvedTeacherId = null;
            String resolvedTeacherName = "";

            if (FREE_PERIOD_SUBJECT.equalsIgnoreCase(normalizedSubject)) {
                if (request.getTeacherId() != null
                        || (request.getTeacherName() != null && !request.getTeacherName().isBlank())) {
                    throw new IllegalArgumentException("Free Period cannot have a teacher assigned.");
                }
            } else if (LIBRARY_SUBJECT.equalsIgnoreCase(normalizedSubject)) {
                List<Teacher> classTeachers = findClassTeachersForClass(normalizedClass, activeTeachers);
                if (classTeachers.isEmpty()) {
                    throw new IllegalArgumentException(
                            "No Class Teacher is assigned to Class " + normalizedClass
                                    + " in the database. Please assign a Class Teacher in Teachers before scheduling Library."
                    );
                }
                Teacher classTeacher = resolveRequestedOrDefaultTeacher(normalizedSubject, classTeachers, request);
                resolvedTeacherId = classTeacher.getId();
                resolvedTeacherName = classTeacher.getFullName().trim();

                validateTeacherConflict(slotsForDay, classTeacher, normalizedDay, period, startTime, endTime, excludedSlotId);
            } else {
                List<Teacher> matchingTeachers = findMatchingTeachersForSubject(normalizedSubject, activeTeachers);
                if (matchingTeachers.isEmpty()) {
                    throw new IllegalArgumentException(
                            "No active teacher is assigned to subject '" + normalizedSubject
                                    + "' in the database. Please assign a teacher to this subject first."
                    );
                }
                Teacher mappedTeacher = resolveRequestedOrDefaultTeacher(normalizedSubject, matchingTeachers, request);
                resolvedTeacherId = mappedTeacher.getId();
                resolvedTeacherName = mappedTeacher.getFullName().trim();

                validateTeacherConflict(slotsForDay, mappedTeacher, normalizedDay, period, startTime, endTime, excludedSlotId);
            }

            if (targetSlot == null) {
                targetSlot = new TimetableSlot(
                        normalizedClass,
                        normalizedDay,
                        period,
                        startTime,
                        endTime,
                        normalizedSubject,
                        resolvedTeacherId,
                        resolvedTeacherName,
                        null,
                        ACADEMIC_YEAR
                );
            } else {
                targetSlot.setDayOfWeek(normalizedDay);
                targetSlot.setPeriodNumber(period);
                targetSlot.setStartTime(startTime);
                targetSlot.setEndTime(endTime);
                targetSlot.setSubject(normalizedSubject);
                targetSlot.setTeacherId(resolvedTeacherId);
                targetSlot.setTeacherName(resolvedTeacherName);
                targetSlot.setSubstituteTeacherName(null);
                targetSlot.setAcademicYear(ACADEMIC_YEAR);
            }

            timetableRepository.saveAndFlush(targetSlot);
            return buildClassTimetableResponse(normalizedClass);
        });
    }

    public ClassTimetableResponse deleteSlot(Long id) {
        if (id == null) {
            throw new IllegalArgumentException("Timetable slot ID is required.");
        }
        return executeSerializedWrite(() -> {
            TimetableSlot slot = timetableRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Timetable slot not found: " + id));
            String className = slot.getClassName();
            timetableRepository.delete(slot);
            timetableRepository.flush();
            return buildClassTimetableResponse(className);
        });
    }

    public ClassTimetableResponse deletePeriod(String className, String dayOfWeek, Integer periodNumber) {
        return executeSerializedWrite(() -> {
            String normalizedClass = normalizeClassName(className);
            String normalizedDay = normalizeDay(dayOfWeek);
            int period = validatePeriod(periodNumber);

            TimetableSlot slot = findSlotOrThrow(normalizedClass, normalizedDay, period);
            timetableRepository.delete(slot);
            timetableRepository.flush();
            return buildClassTimetableResponse(normalizedClass);
        });
    }

    public ClassTimetableResponse swapPeriods(SwapPeriodsRequest request) {
        return executeSerializedWrite(() -> {
            String normalizedClass = normalizeClassName(request.getClassName());
            String normalizedDay = normalizeDay(request.getDayOfWeek());
            int p1 = validatePeriod(request.getPeriod1());
            int p2 = validatePeriod(request.getPeriod2());

            if (p1 == p2) {
                throw new IllegalArgumentException("Select two different periods!");
            }

            Optional<TimetableSlot> opt1 = timetableRepository
                    .findByClassNameAndDayOfWeekAndPeriodNumber(normalizedClass, normalizedDay, p1);
            Optional<TimetableSlot> opt2 = timetableRepository
                    .findByClassNameAndDayOfWeekAndPeriodNumber(normalizedClass, normalizedDay, p2);

            if (opt1.isEmpty() && opt2.isEmpty()) {
                throw new IllegalArgumentException("Both selected periods are empty!");
            }

            String teacher1 = opt1.map(TimetableSlot::getEffectiveTeacherName).orElse("");
            String teacher2 = opt2.map(TimetableSlot::getEffectiveTeacherName).orElse("");

            if (hasTeacherConflict(normalizedDay, p1, teacher2, normalizedClass)
                    || hasTeacherConflict(normalizedDay, p2, teacher1, normalizedClass)) {
                throw new IllegalStateException("Teacher conflict! Swap not possible.");
            }

            if (opt1.isPresent() && opt2.isPresent()) {
                TimetableSlot slot1 = opt1.get();
                TimetableSlot slot2 = opt2.get();

                String tempSubject = slot1.getSubject();
                Long tempTeacherId = slot1.getTeacherId();
                String tempTeacher = slot1.getTeacherName();
                String tempSub = slot1.getSubstituteTeacherName();

                slot1.setSubject(slot2.getSubject());
                slot1.setTeacherId(slot2.getTeacherId());
                slot1.setTeacherName(slot2.getTeacherName());
                slot1.setSubstituteTeacherName(slot2.getSubstituteTeacherName());

                slot2.setSubject(tempSubject);
                slot2.setTeacherId(tempTeacherId);
                slot2.setTeacherName(tempTeacher);
                slot2.setSubstituteTeacherName(tempSub);

                timetableRepository.saveAll(List.of(slot1, slot2));
            } else if (opt1.isPresent()) {
                TimetableSlot slot1 = opt1.get();
                slot1.setPeriodNumber(p2);
                slot1.setStartTime(getDefaultStartTime(p2));
                slot1.setEndTime(getDefaultEndTime(p2));
                timetableRepository.save(slot1);
            } else {
                TimetableSlot slot2 = opt2.get();
                slot2.setPeriodNumber(p1);
                slot2.setStartTime(getDefaultStartTime(p1));
                slot2.setEndTime(getDefaultEndTime(p1));
                timetableRepository.save(slot2);
            }

            return buildClassTimetableResponse(normalizedClass);
        });
    }

    public ClassTimetableResponse resetClassTimetable(String className) {
        return executeSerializedWrite(() -> {
            String normalizedClass = normalizeClassName(className);
            timetableRepository.deleteByClassName(normalizedClass);
            timetableRepository.flush();
            return buildClassTimetableResponse(normalizedClass);
        });
    }

    public TimetablePeriodDto assignSubstitute(SubstituteRequest request) {
        return executeSerializedWrite(() -> {
            if (request.getSubstituteTeacherName() == null || request.getSubstituteTeacherName().isBlank()) {
                throw new IllegalArgumentException("Please select a free teacher!");
            }

            String normalizedClass = normalizeClassName(request.getClassName());
            String normalizedDay = normalizeDay(request.getDayOfWeek());
            int period = validatePeriod(request.getPeriodNumber());

            TimetableSlot slot = findSlotOrThrow(normalizedClass, normalizedDay, period);
            AvailableTeachersResponse availability = getAvailableTeachers(normalizedClass, normalizedDay, period);

            String requestedTeacher = request.getSubstituteTeacherName().trim();
            String matchedAvailable = availability.getAvailableTeachers().stream()
                    .filter(name -> name.equalsIgnoreCase(requestedTeacher))
                    .findFirst()
                    .orElseThrow(() -> new IllegalStateException("This teacher is not free at this time!"));

            slot.setSubstituteTeacherName(matchedAvailable);
            TimetableSlot saved = timetableRepository.save(slot);
            return toPeriodDto(saved);
        });
    }

    public TimetablePeriodDto resetSubstitute(String className, String dayOfWeek, Integer periodNumber) {
        return executeSerializedWrite(() -> {
            String normalizedClass = normalizeClassName(className);
            String normalizedDay = normalizeDay(dayOfWeek);
            int period = validatePeriod(periodNumber);

            TimetableSlot slot = findSlotOrThrow(normalizedClass, normalizedDay, period);
            if (slot.getSubstituteTeacherName() == null || slot.getSubstituteTeacherName().isBlank()) {
                throw new IllegalArgumentException("No substitute assigned for this period!");
            }

            slot.setSubstituteTeacherName(null);
            TimetableSlot saved = timetableRepository.save(slot);
            return toPeriodDto(saved);
        });
    }

    @Transactional(readOnly = true)
    public AbsentCoverageResponse getAbsentCoverage(String teacherName, String dayOfWeek) {
        if (teacherName == null || teacherName.isBlank()) {
            throw new IllegalArgumentException("Absent teacher name is required");
        }
        String absentTeacher = resolveTeacherDisplayName(teacherName.trim());
        String scopeDay = normalizeOptionalDay(dayOfWeek);

        List<TimetableSlot> allSlots = timetableRepository.findAll();
        List<TimetableSlot> affected = findAffectedSlotsForTeacher(allSlots, absentTeacher, scopeDay, false);

        List<AbsentCoverageSlotDto> coverageSlots = new ArrayList<>();
        for (TimetableSlot slot : affected) {
            List<TimetableSlot> slotsAtTime = allSlots.stream()
                    .filter(s -> s.getDayOfWeek().equalsIgnoreCase(slot.getDayOfWeek())
                            && s.getPeriodNumber().equals(slot.getPeriodNumber()))
                    .toList();
            List<String> freeTeachers = getFreeTeachersAtTime(slotsAtTime, slot.getClassName(), absentTeacher);
            coverageSlots.add(new AbsentCoverageSlotDto(
                    slot.getClassName(),
                    slot.getDayOfWeek(),
                    slot.getPeriodNumber(),
                    getTimingForPeriod(slot.getPeriodNumber()),
                    slot.getSubject(),
                    slot.getSubstituteTeacherName() != null ? slot.getSubstituteTeacherName() : "",
                    freeTeachers
            ));
        }

        return new AbsentCoverageResponse(absentTeacher, scopeDay, coverageSlots.size(), coverageSlots);
    }

    public AbsentReplacementResultDto replaceAbsentWithFree(AbsentReplaceWithFreeRequest request) {
        return executeSerializedWrite(() -> {
            String absentTeacher = resolveTeacherDisplayName(request.getAbsentTeacherName().trim());
            String scopeDay = normalizeOptionalDay(request.getDayOfWeek());

            List<TimetableSlot> allSlots = timetableRepository.findAll();
            List<TimetableSlot> affected = findAffectedSlotsForTeacher(allSlots, absentTeacher, scopeDay, true);
            if (affected.isEmpty()) {
                throw new IllegalArgumentException("No scheduled periods found for " + absentTeacher + " in " + scopeDay);
            }

            Map<String, Integer> weeklyLoad = new HashMap<>();
            for (String name : getAllKnownTeacherNames()) {
                weeklyLoad.put(name.toLowerCase(), 0);
            }
            for (TimetableSlot slot : allSlots) {
                String eff = slot.getEffectiveTeacherName();
                if (!eff.isBlank()) {
                    weeklyLoad.merge(eff.toLowerCase(), 1, Integer::sum);
                }
            }

            List<TimetablePeriodDto> coveredSlots = new ArrayList<>();
            List<String> uncoveredMessages = new ArrayList<>();
            List<TimetableSlot> toSave = new ArrayList<>();

            for (TimetableSlot slot : affected) {
                List<TimetableSlot> slotsAtTime = allSlots.stream()
                        .filter(s -> s.getDayOfWeek().equalsIgnoreCase(slot.getDayOfWeek())
                                && s.getPeriodNumber().equals(slot.getPeriodNumber()))
                        .toList();

                List<String> freeTeachers = getFreeTeachersAtTime(slotsAtTime, slot.getClassName(), absentTeacher);
                if (freeTeachers.isEmpty()) {
                    uncoveredMessages.add(
                            slot.getClassName() + " • " + slot.getDayOfWeek() + " Period " + slot.getPeriodNumber()
                                    + " (" + slot.getSubject() + "): No free teacher available"
                    );
                    continue;
                }

                String chosen = freeTeachers.stream()
                        .min(Comparator.comparingInt(name -> weeklyLoad.getOrDefault(name.toLowerCase(), 0)))
                        .orElse(freeTeachers.get(0));

                slot.setSubstituteTeacherName(chosen);
                weeklyLoad.merge(chosen.toLowerCase(), 1, Integer::sum);
                toSave.add(slot);
                coveredSlots.add(toPeriodDto(slot));
            }

            if (!toSave.isEmpty()) {
                timetableRepository.saveAll(toSave);
            }

            return new AbsentReplacementResultDto(
                    absentTeacher,
                    scopeDay,
                    affected.size(),
                    coveredSlots.size(),
                    uncoveredMessages.size(),
                    coveredSlots,
                    uncoveredMessages
            );
        });
    }

    public AbsentReplacementResultDto allocateTeacherForAbsent(AbsentAllocateTeacherRequest request) {
        return executeSerializedWrite(() -> {
            String absentTeacher = resolveTeacherDisplayName(request.getAbsentTeacherName().trim());
            String replacementTeacher = resolveTeacherDisplayName(request.getReplacementTeacherName().trim());
            String scopeDay = normalizeOptionalDay(request.getDayOfWeek());

            if (absentTeacher.equalsIgnoreCase(replacementTeacher)) {
                throw new IllegalArgumentException("Replacement teacher must be different from the absent teacher.");
            }

            List<TimetableSlot> allSlots = timetableRepository.findAll();
            List<TimetableSlot> affected = findAffectedSlotsForTeacher(allSlots, absentTeacher, scopeDay, false);
            if (affected.isEmpty()) {
                throw new IllegalArgumentException("No scheduled periods found for " + absentTeacher + " in " + scopeDay);
            }

            List<String> conflicts = new ArrayList<>();
            for (TimetableSlot slot : affected) {
                LocalTime sStart = resolveSlotStartTime(slot);
                LocalTime sEnd = resolveSlotEndTime(slot);
                boolean busyElsewhere = allSlots.stream()
                        .filter(s -> s.getDayOfWeek().equalsIgnoreCase(slot.getDayOfWeek())
                                && !s.getClassName().equalsIgnoreCase(slot.getClassName()))
                        .filter(s -> s.getPeriodNumber().equals(slot.getPeriodNumber())
                                || timesOverlap(resolveSlotStartTime(s), resolveSlotEndTime(s), sStart, sEnd))
                        .anyMatch(s -> s.getEffectiveTeacherName().equalsIgnoreCase(replacementTeacher));
                if (busyElsewhere) {
                    conflicts.add(slot.getDayOfWeek() + " Period " + slot.getPeriodNumber());
                }
            }

            if (!conflicts.isEmpty()) {
                throw new IllegalStateException(
                        replacementTeacher + " already has classes during: " + String.join(", ", conflicts)
                );
            }

            Long replacementId = getActiveTeachers().stream()
                    .filter(t -> t.getFullName().trim().equalsIgnoreCase(replacementTeacher))
                    .map(Teacher::getId)
                    .findFirst()
                    .orElse(null);

            List<TimetablePeriodDto> coveredSlots = new ArrayList<>();
            for (TimetableSlot slot : affected) {
                if (request.isPermanent()) {
                    slot.setTeacherId(replacementId);
                    slot.setTeacherName(replacementTeacher);
                    slot.setSubstituteTeacherName(null);
                } else {
                    slot.setSubstituteTeacherName(replacementTeacher);
                }
                coveredSlots.add(toPeriodDto(slot));
            }

            timetableRepository.saveAll(affected);

            return new AbsentReplacementResultDto(
                    absentTeacher,
                    scopeDay,
                    affected.size(),
                    coveredSlots.size(),
                    0,
                    coveredSlots,
                    List.of()
            );
        });
    }

    public AbsentReplacementResultDto restoreAbsentTeacher(String teacherName, String dayOfWeek) {
        return executeSerializedWrite(() -> {
            if (teacherName == null || teacherName.isBlank()) {
                throw new IllegalArgumentException("Teacher name is required");
            }
            String absentTeacher = resolveTeacherDisplayName(teacherName.trim());
            String scopeDay = normalizeOptionalDay(dayOfWeek);

            List<TimetableSlot> allSlots = timetableRepository.findAll();
            List<TimetableSlot> toRestore = allSlots.stream()
                    .filter(s -> s.getTeacherName() != null && s.getTeacherName().equalsIgnoreCase(absentTeacher))
                    .filter(s -> "ALL".equals(scopeDay) || s.getDayOfWeek().equalsIgnoreCase(scopeDay))
                    .filter(s -> s.getSubstituteTeacherName() != null && !s.getSubstituteTeacherName().isBlank())
                    .sorted(slotComparator())
                    .toList();

            if (toRestore.isEmpty()) {
                throw new IllegalArgumentException("No substitute assignments found to restore for " + absentTeacher);
            }

            List<TimetablePeriodDto> restoredDtos = new ArrayList<>();
            for (TimetableSlot slot : toRestore) {
                slot.setSubstituteTeacherName(null);
                restoredDtos.add(toPeriodDto(slot));
            }
            timetableRepository.saveAll(toRestore);

            return new AbsentReplacementResultDto(
                    absentTeacher,
                    scopeDay,
                    toRestore.size(),
                    restoredDtos.size(),
                    0,
                    restoredDtos,
                    List.of()
            );
        });
    }

    private <T> T executeSerializedWrite(Supplier<T> action) {
        writeLock.lock();
        try {
            if (writeTransactionTemplate != null) {
                return writeTransactionTemplate.execute(status -> action.get());
            }
            return action.get();
        } finally {
            writeLock.unlock();
        }
    }

    private void validateClassConflict(
            List<TimetableSlot> slotsForDay,
            String className,
            String dayOfWeek,
            int periodNumber,
            LocalTime startTime,
            LocalTime endTime,
            Long excludedSlotId) {
        for (TimetableSlot existing : slotsForDay) {
            if (excludedSlotId != null && Objects.equals(existing.getId(), excludedSlotId)) {
                continue;
            }
            if (!existing.getClassName().equalsIgnoreCase(className)) {
                continue;
            }
            LocalTime existingStart = resolveSlotStartTime(existing);
            LocalTime existingEnd = resolveSlotEndTime(existing);
            boolean samePeriod = Objects.equals(existing.getPeriodNumber(), periodNumber);
            boolean overlaps = timesOverlap(existingStart, existingEnd, startTime, endTime);
            if (samePeriod || overlaps) {
                String conflictType = samePeriod
                        ? "Period " + periodNumber
                        : formatDisplayTimeRange(existingStart, existingEnd) + " overlapping " + formatDisplayTimeRange(startTime, endTime);
                throw new IllegalStateException(
                        "Class conflict: Class " + className + " already has " + existing.getSubject()
                                + " scheduled on " + dayOfWeek + " (" + conflictType + ")."
                );
            }
        }
    }

    private void validateTeacherConflict(
            List<TimetableSlot> slotsForDay,
            Teacher mappedTeacher,
            String dayOfWeek,
            int periodNumber,
            LocalTime startTime,
            LocalTime endTime,
            Long excludedSlotId) {
        String teacherFullName = mappedTeacher.getFullName().trim();
        for (TimetableSlot existing : slotsForDay) {
            if (excludedSlotId != null && Objects.equals(existing.getId(), excludedSlotId)) {
                continue;
            }
            if (!isSlotTaughtByTeacher(existing, teacherFullName, mappedTeacher.getId())) {
                continue;
            }
            LocalTime existingStart = resolveSlotStartTime(existing);
            LocalTime existingEnd = resolveSlotEndTime(existing);
            boolean samePeriod = Objects.equals(existing.getPeriodNumber(), periodNumber);
            boolean overlaps = timesOverlap(existingStart, existingEnd, startTime, endTime);
            if (samePeriod || overlaps) {
                throw new IllegalStateException(
                        "Teacher conflict: " + teacherFullName + " is already assigned to "
                                + existing.getClassName() + " (" + existing.getSubject() + ") on "
                                + dayOfWeek + " Period " + existing.getPeriodNumber()
                                + " (" + formatDisplayTimeRange(existingStart, existingEnd) + ")."
                );
            }
        }
    }

    private boolean isSlotTaughtByTeacher(TimetableSlot slot, String teacherFullName, Long teacherId) {
        boolean hasSub = slot.getSubstituteTeacherName() != null && !slot.getSubstituteTeacherName().isBlank();
        if (hasSub) {
            return slot.getSubstituteTeacherName().trim().equalsIgnoreCase(teacherFullName);
        }
        if (teacherId != null && slot.getTeacherId() != null) {
            return Objects.equals(slot.getTeacherId(), teacherId);
        }
        String effective = slot.getEffectiveTeacherName();
        return !effective.isBlank() && effective.trim().equalsIgnoreCase(teacherFullName);
    }

    private boolean timesOverlap(LocalTime start1, LocalTime end1, LocalTime start2, LocalTime end2) {
        return start1.isBefore(end2) && start2.isBefore(end1);
    }

    private Teacher resolveTeacherByUsername(String username) {
        if (teacherService != null) {
            return teacherService.getTeacherByEmployeeCode(username);
        }
        return teacherRepository.findByEmployeeCodeIgnoreCase(username)
                .filter(t -> !Boolean.FALSE.equals(t.getActive()))
                .orElse(null);
    }

    private List<Teacher> getActiveTeachers() {
        return teacherRepository.findAll().stream()
                .filter(t -> !Boolean.FALSE.equals(t.getActive()))
                .filter(t -> t.getFullName() != null && !t.getFullName().isBlank())
                .sorted(Comparator.comparing(t -> t.getId() != null ? t.getId() : Long.MAX_VALUE))
                .toList();
    }

    private Optional<Teacher> findSingleTeacherForSubject(String subject, List<Teacher> activeTeachers) {
        List<Teacher> matches = findMatchingTeachersForSubject(subject, activeTeachers);
        return matches.isEmpty() ? Optional.empty() : Optional.of(matches.get(0));
    }

    private Optional<Teacher> findAvailableTeacherForSubject(
            String subject,
            List<Teacher> activeTeachers,
            Set<String> usedTeachersInPeriod,
            Map<String, Integer> teacherLoad) {
        return findMatchingTeachersForSubject(subject, activeTeachers).stream()
                .filter(t -> !usedTeachersInPeriod.contains(t.getFullName().trim().toLowerCase()))
                .min(Comparator.comparingInt(t -> teacherLoad.getOrDefault(t.getFullName().trim(), 0)));
    }

    private List<Teacher> findMatchingTeachersForSubject(String subject, List<Teacher> activeTeachers) {
        if (subject == null || subject.isBlank()) {
            return List.of();
        }
        String trimmed = subject.trim();
        Map<Long, Teacher> combined = new LinkedHashMap<>();
        for (Teacher t : activeTeachers) {
            if (t.getSubjects() != null && t.getSubjects().stream()
                    .anyMatch(s -> s != null && s.trim().equalsIgnoreCase(trimmed))) {
                combined.put(t.getId(), t);
            }
        }

        List<String> aliases = getSubjectAliases(trimmed);
        if (!aliases.isEmpty()) {
            for (Teacher t : activeTeachers) {
                if (t.getSubjects() != null && t.getSubjects().stream()
                        .anyMatch(s -> s != null && aliases.stream().anyMatch(alias -> alias.equalsIgnoreCase(s.trim())))) {
                    combined.putIfAbsent(t.getId(), t);
                }
            }
        }
        return List.copyOf(combined.values());
    }

    private List<String> getSubjectAliases(String subject) {
        if ("Maths".equalsIgnoreCase(subject)) {
            return List.of("Mathematics");
        }
        if ("Mathematics".equalsIgnoreCase(subject)) {
            return List.of("Maths");
        }
        if ("Science".equalsIgnoreCase(subject)) {
            return List.of("General Science", "Physics", "Chemistry", "Biology");
        }
        if ("Social Studies".equalsIgnoreCase(subject)) {
            return List.of("Social", "History", "Geography", "Economics");
        }
        if ("Social".equalsIgnoreCase(subject)) {
            return List.of("Social Studies", "History", "Geography", "Economics");
        }
        return List.of();
    }

    private List<Teacher> findClassTeachersForClass(String className, List<Teacher> activeTeachers) {
        Map<Long, Teacher> combined = new LinkedHashMap<>();
        for (Teacher t : activeTeachers) {
            if (t.getClassTeacherFor() != null && t.getClassTeacherFor().trim().equalsIgnoreCase(className)) {
                combined.put(t.getId(), t);
            }
        }
        for (Teacher t : activeTeachers) {
            if (t.getClassTeacherFor() != null && !t.getClassTeacherFor().isBlank()) {
                Matcher matcher = TEACHER_ASSIGNED_CLASS_PATTERN.matcher(t.getClassTeacherFor().trim());
                if (matcher.matches() && (matcher.group(1) + "th").equalsIgnoreCase(className)) {
                    combined.putIfAbsent(t.getId(), t);
                }
            }
        }
        return List.copyOf(combined.values());
    }

    private Optional<Teacher> findClassTeacherForClass(String className, List<Teacher> activeTeachers) {
        List<Teacher> matches = findClassTeachersForClass(className, activeTeachers);
        return matches.isEmpty() ? Optional.empty() : Optional.of(matches.get(0));
    }

    private Teacher resolveRequestedOrDefaultTeacher(
            String normalizedSubject,
            List<Teacher> matchingTeachers,
            UpdatePeriodRequest request) {
        Long requestedId = request.getTeacherId();
        String requestedName = request.getTeacherName() != null ? request.getTeacherName().trim() : "";

        if (requestedId == null && requestedName.isBlank()) {
            return matchingTeachers.get(0);
        }

        for (Teacher candidate : matchingTeachers) {
            boolean idMatches = requestedId != null && Objects.equals(candidate.getId(), requestedId);
            boolean nameMatches = !requestedName.isBlank()
                    && candidate.getFullName() != null
                    && candidate.getFullName().trim().equalsIgnoreCase(requestedName);
            if ((requestedId == null || idMatches) && (requestedName.isBlank() || nameMatches)) {
                return candidate;
            }
        }

        String allowedNames = matchingTeachers.stream()
                .map(t -> t.getFullName().trim())
                .distinct()
                .collect(Collectors.joining(", "));
        String requestedLabel = !requestedName.isBlank() ? requestedName : String.valueOf(requestedId);
        throw new IllegalArgumentException(
                "Teacher '" + requestedLabel + "' is not assigned to '" + normalizedSubject
                        + "'. Eligible teachers: " + allowedNames + "."
        );
    }

    private SubjectTeacherMappingDto buildSubjectTeacherMappingForClass(
            String className,
            String subject,
            List<Teacher> activeTeachers) {
        if (FREE_PERIOD_SUBJECT.equalsIgnoreCase(subject)) {
            return new SubjectTeacherMappingDto(subject, null, "", false, List.of());
        }
        if (LIBRARY_SUBJECT.equalsIgnoreCase(subject)) {
            List<Teacher> matches = findClassTeachersForClass(className, activeTeachers);
            if (matches.isEmpty()) {
                return new SubjectTeacherMappingDto(subject, null, "", false, List.of());
            }
            Teacher primary = matches.get(0);
            List<String> names = matches.stream().map(t -> t.getFullName().trim()).distinct().toList();
            return new SubjectTeacherMappingDto(subject, primary.getId(), primary.getFullName().trim(), true, names);
        }
        return buildSubjectTeacherMapping(subject, activeTeachers);
    }

    private SubjectTeacherMappingDto buildSubjectTeacherMapping(String subject, List<Teacher> activeTeachers) {
        List<Teacher> matches = findMatchingTeachersForSubject(subject, activeTeachers);
        List<String> names = matches.stream()
                .map(t -> t.getFullName().trim())
                .distinct()
                .toList();
        if (matches.isEmpty()) {
            return new SubjectTeacherMappingDto(subject, null, "", false, List.of());
        }
        Teacher primary = matches.get(0);
        return new SubjectTeacherMappingDto(subject, primary.getId(), primary.getFullName().trim(), true, names);
    }

    private List<String> getValidSubjectsWithDatabaseAdditions(String className, List<Teacher> activeTeachers) {
        return getValidSubjectsForClass(className);
    }

    private List<PeriodTimingDto> buildPeriodTimings() {
        List<PeriodTimingDto> list = new ArrayList<>();
        for (int i = 0; i < TIMINGS.size(); i++) {
            int periodNum = i + 1;
            LocalTime start = getDefaultStartTime(periodNum);
            LocalTime end = getDefaultEndTime(periodNum);
            list.add(new PeriodTimingDto(
                    periodNum,
                    formatTime24(start),
                    formatTime24(end),
                    formatDisplayTimeRange(start, end)
            ));
        }
        return list;
    }

    private List<String> getRegularSubjectsForClass(String className, List<Teacher> activeTeachers) {
        return getValidSubjectsWithDatabaseAdditions(className, activeTeachers).stream()
                .filter(s -> COMMON_SUBJECTS.stream().noneMatch(cs -> cs.equalsIgnoreCase(s)))
                .toList();
    }

    private List<TimetableSlot> findAffectedSlotsForTeacher(
            List<TimetableSlot> allSlots,
            String teacherName,
            String scopeDay,
            boolean onlyEffective) {
        return allSlots.stream()
                .filter(slot -> {
                    if (onlyEffective) {
                        return slot.getEffectiveTeacherName().equalsIgnoreCase(teacherName);
                    }
                    return (slot.getTeacherName() != null && slot.getTeacherName().equalsIgnoreCase(teacherName))
                            || slot.getEffectiveTeacherName().equalsIgnoreCase(teacherName);
                })
                .filter(slot -> "ALL".equals(scopeDay) || slot.getDayOfWeek().equalsIgnoreCase(scopeDay))
                .sorted(slotComparator())
                .toList();
    }

    private Comparator<TimetableSlot> slotComparator() {
        return Comparator
                .comparingInt((TimetableSlot s) -> DAYS.indexOf(s.getDayOfWeek()))
                .thenComparingInt(TimetableSlot::getPeriodNumber)
                .thenComparingInt(s -> CLASSES.indexOf(s.getClassName()));
    }

    private List<String> getFreeTeachersAtTime(
            List<TimetableSlot> slotsAtTime,
            String targetClassName,
            String excludedTeacherName) {
        return getAllKnownTeacherNames().stream()
                .filter(name -> excludedTeacherName == null || excludedTeacherName.isBlank()
                        || !name.equalsIgnoreCase(excludedTeacherName))
                .filter(name -> slotsAtTime.stream()
                        .filter(slot -> !slot.getClassName().equalsIgnoreCase(targetClassName))
                        .noneMatch(slot -> slot.getEffectiveTeacherName().equalsIgnoreCase(name)))
                .collect(Collectors.toList());
    }

    private ClassTimetableResponse buildClassTimetableResponse(String className) {
        List<TimetableSlot> slots = timetableRepository.findByClassNameOrderByPeriodNumberAsc(className);
        Map<String, Map<Integer, TimetableSlot>> slotMap = new HashMap<>();
        for (TimetableSlot slot : slots) {
            slotMap
                    .computeIfAbsent(slot.getDayOfWeek(), k -> new HashMap<>())
                    .put(slot.getPeriodNumber(), slot);
        }

        List<DayScheduleDto> daySchedules = new ArrayList<>();
        for (String day : DAYS) {
            Map<Integer, TimetableSlot> daySlots = slotMap.getOrDefault(day, Map.of());
            List<TimetablePeriodDto> periods = new ArrayList<>();
            for (int periodNum = 1; periodNum <= TIMINGS.size(); periodNum++) {
                TimetableSlot existing = daySlots.get(periodNum);
                if (existing != null) {
                    periods.add(toPeriodDto(existing));
                } else {
                    LocalTime start = getDefaultStartTime(periodNum);
                    LocalTime end = getDefaultEndTime(periodNum);
                    periods.add(new TimetablePeriodDto(
                            null,
                            className,
                            day,
                            periodNum,
                            formatTime24(start),
                            formatTime24(end),
                            getTimingForPeriod(periodNum),
                            "",
                            null,
                            "",
                            "",
                            "",
                            ACADEMIC_YEAR
                    ));
                }
            }
            daySchedules.add(new DayScheduleDto(day, periods));
        }

        return new ClassTimetableResponse(
                className,
                ACADEMIC_YEAR,
                SHORT_BREAK,
                LUNCH_BREAK,
                TIMINGS,
                daySchedules
        );
    }

    private boolean hasTeacherConflict(
            String dayOfWeek,
            int periodNumber,
            String teacherName,
            String ignoredClassName) {
        if (teacherName == null || teacherName.isBlank()) {
            return false;
        }
        List<TimetableSlot> slotsAtTime = timetableRepository.findByDayOfWeekAndPeriodNumber(dayOfWeek, periodNumber);
        return slotsAtTime.stream()
                .filter(slot -> !slot.getClassName().equalsIgnoreCase(ignoredClassName))
                .anyMatch(slot -> slot.getEffectiveTeacherName().equalsIgnoreCase(teacherName.trim()));
    }

    private TimetableSlot findSlotOrThrow(String className, String dayOfWeek, int periodNumber) {
        return timetableRepository
                .findByClassNameAndDayOfWeekAndPeriodNumber(className, dayOfWeek, periodNumber)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No class scheduled for " + className + " on " + dayOfWeek + " period " + periodNumber
                ));
    }

    private List<String> getAllKnownTeacherNames() {
        Set<String> names = new LinkedHashSet<>();
        for (Teacher teacher : getActiveTeachers()) {
            names.add(teacher.getFullName().trim());
        }
        return List.copyOf(names);
    }

    private List<String> getScheduledTeacherNames(List<String> activeTeachers) {
        Set<String> names = new LinkedHashSet<>(activeTeachers);
        for (TimetableSlot slot : timetableRepository.findAll()) {
            if (slot.getTeacherName() != null && !slot.getTeacherName().isBlank()) {
                names.add(slot.getTeacherName().trim());
            }
        }
        return List.copyOf(names);
    }

    private String resolveTeacherDisplayName(String rawName) {
        return getAllKnownTeacherNames().stream()
                .filter(name -> name.equalsIgnoreCase(rawName))
                .findFirst()
                .orElse(rawName);
    }

    private String normalizeClassName(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Class name is required");
        }
        String trimmed = raw.trim();
        Optional<String> direct = CLASSES.stream()
                .filter(c -> c.equalsIgnoreCase(trimmed))
                .findFirst();
        if (direct.isPresent()) {
            return direct.get();
        }
        Matcher matcher = NUMERIC_CLASS_PATTERN.matcher(trimmed);
        if (matcher.matches()) {
            String normalized = matcher.group(1) + "th";
            if (CLASSES.contains(normalized)) {
                return normalized;
            }
        }
        throw new IllegalArgumentException("Invalid class name '" + raw + "'. Only classes 6th to 10th are allowed.");
    }

    private String normalizeDay(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Day of week is required");
        }
        String trimmed = raw.trim();
        return DAYS.stream()
                .filter(d -> d.equalsIgnoreCase(trimmed))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Invalid day of week: " + raw));
    }

    private String normalizeOptionalDay(String raw) {
        if (raw == null || raw.isBlank() || "ALL".equalsIgnoreCase(raw.trim())) {
            return "ALL";
        }
        return normalizeDay(raw);
    }

    private int validatePeriod(Integer periodNumber) {
        if (periodNumber == null || periodNumber < 1 || periodNumber > TIMINGS.size()) {
            throw new IllegalArgumentException("Period number must be between 1 and " + TIMINGS.size());
        }
        return periodNumber;
    }

    private List<String> getValidSubjectsForClass(String className) {
        return ("9th".equals(className) || "10th".equals(className))
                ? HIGH_SCHOOL_SUBJECTS
                : SUBJECTS;
    }

    private String normalizeSubject(String className, String raw, List<Teacher> activeTeachers) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Subject is required");
        }
        String trimmed = raw.trim();
        List<String> validSubjects = getValidSubjectsWithDatabaseAdditions(className, activeTeachers);
        Optional<String> matched = validSubjects.stream()
                .filter(s -> s.equalsIgnoreCase(trimmed))
                .findFirst();
        if (matched.isPresent()) {
            return matched.get();
        }
        for (String alias : getSubjectAliases(trimmed)) {
            if ("Maths".equalsIgnoreCase(trimmed) && validSubjects.contains("Mathematics")) {
                return "Mathematics";
            }
            if ("Social".equalsIgnoreCase(trimmed) && validSubjects.contains("Social Studies")) {
                return "Social Studies";
            }
            Optional<String> aliasMatch = validSubjects.stream()
                    .filter(s -> s.equalsIgnoreCase(alias))
                    .findFirst();
            if (aliasMatch.isPresent()) {
                return aliasMatch.get();
            }
        }
        throw new IllegalArgumentException(
                "Invalid subject '" + raw + "' for class " + className
        );
    }

    private LocalTime resolveRequestedTime(String raw, LocalTime fallback, String fieldName) {
        if (raw == null || raw.isBlank()) {
            return fallback;
        }
        String trimmed = raw.trim();
        try {
            return LocalTime.parse(trimmed);
        } catch (DateTimeParseException ex) {
            try {
                return LocalTime.parse(trimmed, DateTimeFormatter.ofPattern("H:mm"));
            } catch (DateTimeParseException ex2) {
                throw new IllegalArgumentException(fieldName + " must be in HH:mm format (for example 09:00).");
            }
        }
    }

    private LocalTime getDefaultStartTime(int periodNumber) {
        return PERIOD_START_TIMES.get(periodNumber - 1);
    }

    private LocalTime getDefaultEndTime(int periodNumber) {
        return PERIOD_END_TIMES.get(periodNumber - 1);
    }

    private LocalTime resolveSlotStartTime(TimetableSlot slot) {
        return slot.getStartTime() != null ? slot.getStartTime() : getDefaultStartTime(slot.getPeriodNumber());
    }

    private LocalTime resolveSlotEndTime(TimetableSlot slot) {
        return slot.getEndTime() != null ? slot.getEndTime() : getDefaultEndTime(slot.getPeriodNumber());
    }

    private String formatTime24(LocalTime time) {
        return time != null ? time.format(HH_MM_FORMATTER) : "";
    }

    private String formatDisplayTimeRange(LocalTime start, LocalTime end) {
        return start.format(DISPLAY_TIME_FORMATTER) + " - " + end.format(DISPLAY_TIME_FORMATTER);
    }

    private String getTimingForPeriod(int periodNumber) {
        return TIMINGS.get(periodNumber - 1);
    }

    private TimetablePeriodDto toPeriodDto(TimetableSlot slot) {
        LocalTime start = resolveSlotStartTime(slot);
        LocalTime end = resolveSlotEndTime(slot);
        String substitute = slot.getSubstituteTeacherName() != null ? slot.getSubstituteTeacherName() : "";
        String timing = formatDisplayTimeRange(start, end);
        String academicYear = slot.getAcademicYear() != null && !slot.getAcademicYear().isBlank()
                ? slot.getAcademicYear()
                : ACADEMIC_YEAR;
        return new TimetablePeriodDto(
                slot.getId(),
                slot.getClassName(),
                slot.getDayOfWeek(),
                slot.getPeriodNumber(),
                formatTime24(start),
                formatTime24(end),
                timing,
                slot.getSubject(),
                slot.getTeacherId(),
                slot.getTeacherName() != null ? slot.getTeacherName() : "",
                substitute,
                slot.getEffectiveTeacherName(),
                academicYear
        );
    }
}
