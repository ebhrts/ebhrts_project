package com.school.timetable;

import com.school.common.exception.ResourceNotFoundException;
import com.school.teacher.Teacher;
import com.school.teacher.TeacherRepository;
import com.school.timetable.dto.AbsentAllocateTeacherRequest;
import com.school.timetable.dto.AbsentCoverageResponse;
import com.school.timetable.dto.AbsentCoverageSlotDto;
import com.school.timetable.dto.AbsentReplaceWithFreeRequest;
import com.school.timetable.dto.AbsentReplacementResultDto;
import com.school.timetable.dto.AvailableTeachersResponse;
import com.school.timetable.dto.ClassTimetableResponse;
import com.school.timetable.dto.DayScheduleDto;
import com.school.timetable.dto.GenerateTimetableRequest;
import com.school.timetable.dto.SubstituteRequest;
import com.school.timetable.dto.SwapPeriodsRequest;
import com.school.timetable.dto.TeacherOptionDto;
import com.school.timetable.dto.TeacherPeriodDto;
import com.school.timetable.dto.TeacherScheduleResponse;
import com.school.timetable.dto.TimetableMetadataResponse;
import com.school.timetable.dto.TimetablePeriodDto;
import com.school.timetable.dto.UpdatePeriodRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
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
    public static final List<String> COMMON_SUBJECTS = List.of(
            "Library", "Games", "Activity", "Study Hour", "Assembly"
    );
    public static final List<String> SUBJECTS = List.of(
            "English",
            "Maths",
            "Mathematics",
            "Science",
            "Social",
            "History",
            "Geography",
            "Economics",
            "Telugu",
            "Hindi",
            "Games",
            "Library",
            "Activity",
            "Study Hour",
            "Assembly"
    );
    public static final List<String> HIGH_SCHOOL_SUBJECTS = List.of(
            "English",
            "Maths",
            "Mathematics",
            "Physics",
            "Chemistry",
            "Biology",
            "Social",
            "History",
            "Geography",
            "Economics",
            "Telugu",
            "Hindi",
            "Games",
            "Library",
            "Activity",
            "Study Hour",
            "Assembly"
    );
    public static final List<String> TIMINGS = List.of(
            "9:00 - 9:45",
            "9:45 - 10:30",
            "10:30 - 11:15",
            "11:30 - 12:15",
            "12:15 - 1:00",
            "1:45 - 2:30",
            "2:30 - 3:15"
    );

    private final TimetableRepository timetableRepository;
    private final TeacherRepository teacherRepository;

    public TimetableService(
            TimetableRepository timetableRepository,
            TeacherRepository teacherRepository) {
        this.timetableRepository = timetableRepository;
        this.teacherRepository = teacherRepository;
    }

    @Transactional(readOnly = true)
    public TimetableMetadataResponse getMetadata() {
        Map<String, List<String>> subjectsByClass = new LinkedHashMap<>();
        for (String cls : CLASSES) {
            subjectsByClass.put(cls, getValidSubjectsForClass(cls));
        }

        List<TeacherOptionDto> teacherDetails = teacherRepository.findAll().stream()
                .filter(t -> t.getFullName() != null && !t.getFullName().isBlank())
                .map(t -> new TeacherOptionDto(
                        t.getId(),
                        t.getEmployeeCode(),
                        t.getFullName().trim(),
                        t.getSubjects() != null ? List.copyOf(t.getSubjects()) : List.of(),
                        t.getClassTeacherFor() != null ? t.getClassTeacherFor() : ""
                ))
                .toList();

        List<String> activeTeachers = getAllKnownTeacherNames();
        return new TimetableMetadataResponse(
                ACADEMIC_YEAR,
                SHORT_BREAK,
                LUNCH_BREAK,
                CLASSES,
                DAYS,
                TIMINGS,
                activeTeachers,
                getScheduledTeacherNames(activeTeachers),
                teacherDetails,
                COMMON_SUBJECTS,
                subjectsByClass
        );
    }

    @Transactional(readOnly = true)
    public ClassTimetableResponse getClassTimetable(String className) {
        String normalizedClass = normalizeClassName(className);
        return buildClassTimetableResponse(normalizedClass);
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
     * teachers stored in the backend teachers table, reserving two common periods per day.
     */
    @Transactional
    public List<ClassTimetableResponse> generateTimetable(GenerateTimetableRequest request) {
        List<Teacher> dbTeachers = teacherRepository.findAll().stream()
                .filter(t -> t.getFullName() != null && !t.getFullName().isBlank())
                .toList();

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

                if (periodNum == commonP1 || periodNum == commonP2) {
                    String commonSubject = periodNum == commonP1 ? commonSub1 : commonSub2;
                    for (String cls : CLASSES) {
                        generatedSlots.add(new TimetableSlot(cls, day, periodNum, commonSubject, "", null));
                    }
                    continue;
                }

                Set<String> usedTeachersInPeriod = new HashSet<>();
                for (int c = 0; c < CLASSES.size(); c++) {
                    String cls = CLASSES.get(c);
                    List<String> regularSubjects = getRegularSubjectsForClass(cls);
                    Teacher chosen = pickBestFreeTeacher(
                            dbTeachers,
                            usedTeachersInPeriod,
                            teacherLoad,
                            regularSubjects,
                            (c + d + p) % dbTeachers.size()
                    );

                    if (chosen == null) {
                        // Fewer teachers in DB than classes; keep period free rather than double-booking.
                        continue;
                    }

                    String chosenName = chosen.getFullName().trim();
                    usedTeachersInPeriod.add(chosenName.toLowerCase());
                    teacherLoad.merge(chosenName, 1, Integer::sum);

                    String chosenSubject = pickSubjectForTeacher(chosen, regularSubjects, c + d + p);
                    generatedSlots.add(new TimetableSlot(cls, day, periodNum, chosenSubject, chosenName, null));
                }
            }
        }

        timetableRepository.saveAll(generatedSlots);
        return getAllClassTimetables();
    }

    @Transactional(readOnly = true)
    public TeacherScheduleResponse getTeacherSchedule(String teacherName) {
        if (teacherName == null || teacherName.isBlank()) {
            throw new IllegalArgumentException("Teacher name is required");
        }
        String targetTeacher = resolveTeacherDisplayName(teacherName.trim());

        List<TimetableSlot> allSlots = timetableRepository.findAll();
        Map<String, Map<Integer, List<TimetableSlot>>> byDayAndPeriod = new LinkedHashMap<>();
        for (String day : DAYS) {
            byDayAndPeriod.put(day, new LinkedHashMap<>());
        }

        for (TimetableSlot slot : allSlots) {
            if (slot.getEffectiveTeacherName().equalsIgnoreCase(targetTeacher)) {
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
                    periods.add(new TeacherPeriodDto(
                            slot.getDayOfWeek(),
                            slot.getPeriodNumber(),
                            getTimingForPeriod(slot.getPeriodNumber()),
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

    @Transactional
    public ClassTimetableResponse updatePeriod(UpdatePeriodRequest request) {
        String normalizedClass = normalizeClassName(request.getClassName());
        String normalizedDay = normalizeDay(request.getDayOfWeek());
        int period = validatePeriod(request.getPeriodNumber());
        String normalizedSubject = normalizeSubject(normalizedClass, request.getSubject());

        String rawTeacher = request.getTeacherName() != null ? request.getTeacherName().trim() : "";
        boolean isCommon = COMMON_SUBJECTS.stream().anyMatch(c -> c.equalsIgnoreCase(normalizedSubject));
        if (rawTeacher.isEmpty() && !isCommon) {
            throw new IllegalArgumentException("Teacher name is required");
        }

        String teacherName = rawTeacher.isEmpty() ? "" : resolveTeacherDisplayName(rawTeacher);

        if (!teacherName.isEmpty() && hasTeacherConflict(normalizedDay, period, teacherName, normalizedClass)) {
            throw new IllegalStateException(teacherName + " already has a class at this time!");
        }

        TimetableSlot slot = timetableRepository
                .findByClassNameAndDayOfWeekAndPeriodNumber(normalizedClass, normalizedDay, period)
                .orElseGet(() -> new TimetableSlot(normalizedClass, normalizedDay, period, normalizedSubject, teacherName, null));

        slot.setSubject(normalizedSubject);
        slot.setTeacherName(teacherName);
        slot.setSubstituteTeacherName(null);
        timetableRepository.save(slot);

        return buildClassTimetableResponse(normalizedClass);
    }

    @Transactional
    public ClassTimetableResponse deletePeriod(String className, String dayOfWeek, Integer periodNumber) {
        String normalizedClass = normalizeClassName(className);
        String normalizedDay = normalizeDay(dayOfWeek);
        int period = validatePeriod(periodNumber);

        TimetableSlot slot = findSlotOrThrow(normalizedClass, normalizedDay, period);
        timetableRepository.delete(slot);
        return buildClassTimetableResponse(normalizedClass);
    }

    @Transactional
    public ClassTimetableResponse swapPeriods(SwapPeriodsRequest request) {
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
            String tempTeacher = slot1.getTeacherName();
            String tempSub = slot1.getSubstituteTeacherName();

            slot1.setSubject(slot2.getSubject());
            slot1.setTeacherName(slot2.getTeacherName());
            slot1.setSubstituteTeacherName(slot2.getSubstituteTeacherName());

            slot2.setSubject(tempSubject);
            slot2.setTeacherName(tempTeacher);
            slot2.setSubstituteTeacherName(tempSub);

            timetableRepository.saveAll(List.of(slot1, slot2));
        } else if (opt1.isPresent()) {
            TimetableSlot slot1 = opt1.get();
            slot1.setPeriodNumber(p2);
            timetableRepository.save(slot1);
        } else {
            TimetableSlot slot2 = opt2.get();
            slot2.setPeriodNumber(p1);
            timetableRepository.save(slot2);
        }

        return buildClassTimetableResponse(normalizedClass);
    }

    @Transactional
    public ClassTimetableResponse resetClassTimetable(String className) {
        String normalizedClass = normalizeClassName(className);
        timetableRepository.deleteByClassName(normalizedClass);
        timetableRepository.flush();
        return buildClassTimetableResponse(normalizedClass);
    }

    @Transactional
    public TimetablePeriodDto assignSubstitute(SubstituteRequest request) {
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
    }

    @Transactional
    public TimetablePeriodDto resetSubstitute(String className, String dayOfWeek, Integer periodNumber) {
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

    /**
     * Replaces every scheduled period of an absent teacher (for a day or full week)
     * using real teachers from the database who have a free period at that slot.
     */
    @Transactional
    public AbsentReplacementResultDto replaceAbsentWithFree(AbsentReplaceWithFreeRequest request) {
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

            // Pick the free teacher with the lowest current load so substitutions distribute fairly.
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
    }

    /**
     * Allocates a chosen (often newly added) teacher to cover all classes/periods
     * of an absent teacher, either as substitute or permanent assignment, checking conflicts first.
     */
    @Transactional
    public AbsentReplacementResultDto allocateTeacherForAbsent(AbsentAllocateTeacherRequest request) {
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
            boolean busyElsewhere = allSlots.stream()
                    .filter(s -> s.getDayOfWeek().equalsIgnoreCase(slot.getDayOfWeek())
                            && s.getPeriodNumber().equals(slot.getPeriodNumber())
                            && !s.getClassName().equalsIgnoreCase(slot.getClassName()))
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

        List<TimetablePeriodDto> coveredSlots = new ArrayList<>();
        for (TimetableSlot slot : affected) {
            if (request.isPermanent()) {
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
    }

    @Transactional
    public AbsentReplacementResultDto restoreAbsentTeacher(String teacherName, String dayOfWeek) {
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
    }

    private Teacher pickBestFreeTeacher(
            List<Teacher> dbTeachers,
            Set<String> usedTeachersInPeriod,
            Map<String, Integer> teacherLoad,
            List<String> regularSubjects,
            int startOffset) {
        List<Teacher> candidates = new ArrayList<>();
        for (int i = 0; i < dbTeachers.size(); i++) {
            Teacher candidate = dbTeachers.get((startOffset + i) % dbTeachers.size());
            String name = candidate.getFullName().trim();
            if (!usedTeachersInPeriod.contains(name.toLowerCase())) {
                candidates.add(candidate);
            }
        }
        if (candidates.isEmpty()) {
            return null;
        }

        return candidates.stream()
                .min(Comparator
                        .comparingInt((Teacher t) -> teacherLoad.getOrDefault(t.getFullName().trim(), 0))
                        .thenComparingInt(t -> hasMatchingSubject(t, regularSubjects) ? 0 : 1))
                .orElse(candidates.get(0));
    }

    private boolean hasMatchingSubject(Teacher teacher, List<String> regularSubjects) {
        if (teacher.getSubjects() == null || teacher.getSubjects().isEmpty()) {
            return false;
        }
        return teacher.getSubjects().stream()
                .anyMatch(s -> regularSubjects.stream().anyMatch(rs -> rs.equalsIgnoreCase(s)));
    }

    private String pickSubjectForTeacher(Teacher teacher, List<String> regularSubjects, int seed) {
        if (teacher.getSubjects() != null && !teacher.getSubjects().isEmpty()) {
            List<String> matching = regularSubjects.stream()
                    .filter(rs -> teacher.getSubjects().stream().anyMatch(ts -> ts.equalsIgnoreCase(rs)))
                    .toList();
            if (!matching.isEmpty()) {
                return matching.get(Math.floorMod(seed, matching.size()));
            }
        }
        return regularSubjects.get(Math.floorMod(seed, regularSubjects.size()));
    }

    private List<String> getRegularSubjectsForClass(String className) {
        return getValidSubjectsForClass(className).stream()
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
                    periods.add(new TimetablePeriodDto(
                            null,
                            className,
                            day,
                            periodNum,
                            getTimingForPeriod(periodNum),
                            "",
                            "",
                            "",
                            ""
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
        for (Teacher teacher : teacherRepository.findAll()) {
            if (teacher.getFullName() != null && !teacher.getFullName().isBlank()) {
                names.add(teacher.getFullName().trim());
            }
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
        return CLASSES.stream()
                .filter(c -> c.equalsIgnoreCase(trimmed))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Invalid class name: " + raw));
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

    private String normalizeSubject(String className, String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Subject is required");
        }
        String trimmed = raw.trim();
        return getValidSubjectsForClass(className).stream()
                .filter(s -> s.equalsIgnoreCase(trimmed))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException(
                        "Invalid subject '" + raw + "' for class " + className
                ));
    }

    private String getTimingForPeriod(int periodNumber) {
        return TIMINGS.get(periodNumber - 1);
    }

    private TimetablePeriodDto toPeriodDto(TimetableSlot slot) {
        String substitute = slot.getSubstituteTeacherName() != null ? slot.getSubstituteTeacherName() : "";
        return new TimetablePeriodDto(
                slot.getId(),
                slot.getClassName(),
                slot.getDayOfWeek(),
                slot.getPeriodNumber(),
                getTimingForPeriod(slot.getPeriodNumber()),
                slot.getSubject(),
                slot.getTeacherName() != null ? slot.getTeacherName() : "",
                substitute,
                slot.getEffectiveTeacherName()
        );
    }
}
