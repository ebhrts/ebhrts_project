package com.school.timetable;

import com.school.teacher.Teacher;
import com.school.teacher.TeacherRepository;
import com.school.timetable.dto.AbsentAllocateTeacherRequest;
import com.school.timetable.dto.AbsentCoverageResponse;
import com.school.timetable.dto.AbsentReplaceWithFreeRequest;
import com.school.timetable.dto.AbsentReplacementResultDto;
import com.school.timetable.dto.AvailableTeachersResponse;
import com.school.timetable.dto.ClassTimetableResponse;
import com.school.timetable.dto.GenerateTimetableRequest;
import com.school.timetable.dto.SubstituteRequest;
import com.school.timetable.dto.SwapPeriodsRequest;
import com.school.timetable.dto.TeacherScheduleResponse;
import com.school.timetable.dto.TimetableMetadataResponse;
import com.school.timetable.dto.TimetablePeriodDto;
import com.school.timetable.dto.UpdatePeriodRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.lenient;

@ExtendWith(MockitoExtension.class)
class TimetableServiceTest {

    @Mock
    private TimetableRepository timetableRepository;

    @Mock
    private TeacherRepository teacherRepository;

    private TimetableService timetableService;
    private List<TimetableSlot> store;
    private List<Teacher> teachers;
    private long nextId;

    @BeforeEach
    void setUp() {
        store = new ArrayList<>();
        teachers = new ArrayList<>();
        nextId = 1L;

        teachers.add(makeTeacher(1L, "Anil Kumar", List.of("Mathematics", "Physics")));
        teachers.add(makeTeacher(2L, "Deepa Sharma", List.of("English")));
        teachers.add(makeTeacher(3L, "Kiran Rao", List.of("Science", "Biology")));
        teachers.add(makeTeacher(4L, "Meena Devi", List.of("Telugu", "Hindi")));
        teachers.add(makeTeacher(5L, "Suresh Babu", List.of("Social", "History")));
        teachers.add(makeTeacher(6L, "Raju Coach", List.of("Games", "Geography")));

        timetableService = new TimetableService(timetableRepository, teacherRepository);

        lenient().when(teacherRepository.findAll()).thenAnswer(inv -> new ArrayList<>(teachers));
        lenient().when(timetableRepository.findAll()).thenAnswer(inv -> new ArrayList<>(store));

        lenient().when(timetableRepository.findByClassNameOrderByPeriodNumberAsc(anyString()))
                .thenAnswer(inv -> {
                    String cls = inv.getArgument(0);
                    return store.stream()
                            .filter(s -> s.getClassName().equalsIgnoreCase(cls))
                            .sorted((a, b) -> Integer.compare(a.getPeriodNumber(), b.getPeriodNumber()))
                            .toList();
                });

        lenient().when(timetableRepository.findByClassNameAndDayOfWeekAndPeriodNumber(
                anyString(), anyString(), anyInt()))
                .thenAnswer(inv -> {
                    String cls = inv.getArgument(0);
                    String day = inv.getArgument(1);
                    int period = inv.getArgument(2);
                    return store.stream()
                            .filter(s -> s.getClassName().equalsIgnoreCase(cls)
                                    && s.getDayOfWeek().equalsIgnoreCase(day)
                                    && s.getPeriodNumber() == period)
                            .findFirst();
                });

        lenient().when(timetableRepository.findByDayOfWeekAndPeriodNumber(anyString(), anyInt()))
                .thenAnswer(inv -> {
                    String day = inv.getArgument(0);
                    int period = inv.getArgument(1);
                    return store.stream()
                            .filter(s -> s.getDayOfWeek().equalsIgnoreCase(day)
                                    && s.getPeriodNumber() == period)
                            .toList();
                });

        lenient().when(timetableRepository.save(any(TimetableSlot.class))).thenAnswer(inv -> {
            TimetableSlot slot = inv.getArgument(0);
            if (slot.getId() == null) {
                slot.setId(nextId++);
                store.add(slot);
            }
            return slot;
        });

        lenient().when(timetableRepository.saveAll(anyList())).thenAnswer(inv -> {
            List<TimetableSlot> slots = inv.getArgument(0);
            for (TimetableSlot slot : slots) {
                if (slot.getId() == null) {
                    slot.setId(nextId++);
                    store.add(slot);
                }
            }
            return slots;
        });

        lenient().doAnswer(inv -> {
            store.clear();
            return null;
        }).when(timetableRepository).deleteAllInBatch();

        lenient().doAnswer(inv -> {
            TimetableSlot target = inv.getArgument(0);
            store.remove(target);
            return null;
        }).when(timetableRepository).delete(any(TimetableSlot.class));

        lenient().doAnswer(inv -> {
            String cls = inv.getArgument(0);
            store.removeIf(s -> s.getClassName().equalsIgnoreCase(cls));
            return null;
        }).when(timetableRepository).deleteByClassName(anyString());
    }

    private Teacher makeTeacher(Long id, String fullName, List<String> subjects) {
        Teacher teacher = new Teacher();
        teacher.setId(id);
        teacher.setEmployeeCode("EMP" + id);
        teacher.setFullName(fullName);
        teacher.setSubjects(subjects);
        return teacher;
    }

    @Test
    void returnsEmptySlotsWhenDatabaseEmptyAndReadsTeachersFromDatabase() {
        TimetableMetadataResponse meta = timetableService.getMetadata();
        assertEquals(6, meta.getTeachers().size());
        assertTrue(meta.getTeachers().contains("Anil Kumar"));

        ClassTimetableResponse sixth = timetableService.getClassTimetable("6th");
        assertEquals(6, sixth.getDays().size());
        assertEquals(7, sixth.getDays().get(0).getPeriods().size());
        assertEquals("", sixth.getDays().get(0).getPeriods().get(0).getSubject());
        assertEquals("", sixth.getDays().get(0).getPeriods().get(0).getEffectiveTeacherName());
    }

    @Test
    void generateTimetableCreatesAllClassesWithTwoCommonPeriodsAndZeroConflicts() {
        GenerateTimetableRequest request = new GenerateTimetableRequest();
        request.setCommonPeriod1(4);
        request.setCommonSubject1("Library");
        request.setCommonPeriod2(7);
        request.setCommonSubject2("Games");

        List<ClassTimetableResponse> generated = timetableService.generateTimetable(request);
        assertEquals(5, generated.size());

        // Verify 2 common periods are shared across 6th-10th and zero teacher conflicts occur anywhere
        Map<String, Set<String>> teachersPerSlot = new HashMap<>();
        for (ClassTimetableResponse clsTable : generated) {
            for (var dayRow : clsTable.getDays()) {
                assertEquals("Library", dayRow.getPeriods().get(3).getSubject());
                assertEquals("Games", dayRow.getPeriods().get(6).getSubject());

                for (TimetablePeriodDto period : dayRow.getPeriods()) {
                    if (!period.getEffectiveTeacherName().isBlank()) {
                        String key = dayRow.getDay() + "#" + period.getPeriodNumber();
                        boolean added = teachersPerSlot
                                .computeIfAbsent(key, k -> new HashSet<>())
                                .add(period.getEffectiveTeacherName());
                        assertTrue(added, "Teacher conflict at " + key + " for " + period.getEffectiveTeacherName());
                    }
                }
            }
        }
    }

    @Test
    void updateAndDeletePeriodDetectConflict() {
        UpdatePeriodRequest req7 = new UpdatePeriodRequest();
        req7.setClassName("7th");
        req7.setDayOfWeek("Monday");
        req7.setPeriodNumber(1);
        req7.setSubject("Maths");
        req7.setTeacherName("Anil Kumar");
        timetableService.updatePeriod(req7);

        UpdatePeriodRequest conflictReq = new UpdatePeriodRequest();
        conflictReq.setClassName("6th");
        conflictReq.setDayOfWeek("Monday");
        conflictReq.setPeriodNumber(1);
        conflictReq.setSubject("English");
        conflictReq.setTeacherName("Anil Kumar");

        IllegalStateException conflict = assertThrows(
                IllegalStateException.class,
                () -> timetableService.updatePeriod(conflictReq)
        );
        assertTrue(conflict.getMessage().contains("Anil Kumar already has a class at this time!"));

        ClassTimetableResponse afterDelete = timetableService.deletePeriod("7th", "Monday", 1);
        assertEquals("", afterDelete.getDays().get(0).getPeriods().get(0).getSubject());
    }

    @Test
    void replaceAbsentTeacherWithFreeTeachersAndAllocateNewTeacher() {
        GenerateTimetableRequest genReq = new GenerateTimetableRequest();
        genReq.setCommonPeriod1(4);
        genReq.setCommonPeriod2(7);
        timetableService.generateTimetable(genReq);

        AbsentCoverageResponse coverage = timetableService.getAbsentCoverage("Anil Kumar", "Monday");
        assertTrue(coverage.getTotalAffectedPeriods() > 0);

        AbsentReplaceWithFreeRequest replaceReq = new AbsentReplaceWithFreeRequest();
        replaceReq.setAbsentTeacherName("Anil Kumar");
        replaceReq.setDayOfWeek("Monday");
        AbsentReplacementResultDto replaceResult = timetableService.replaceAbsentWithFree(replaceReq);
        assertEquals(coverage.getTotalAffectedPeriods(), replaceResult.getCoveredPeriods());
        assertEquals(0, replaceResult.getUncoveredPeriods());

        // Restore Monday substitutes, then add a brand new teacher and allocate them for full week
        timetableService.restoreAbsentTeacher("Anil Kumar", "Monday");

        teachers.add(makeTeacher(7L, "New Substitute Teacher", List.of("Mathematics", "Physics")));

        AbsentAllocateTeacherRequest allocReq = new AbsentAllocateTeacherRequest();
        allocReq.setAbsentTeacherName("Anil Kumar");
        allocReq.setReplacementTeacherName("New Substitute Teacher");
        allocReq.setDayOfWeek("ALL");
        allocReq.setPermanent(true);

        AbsentReplacementResultDto allocResult = timetableService.allocateTeacherForAbsent(allocReq);
        assertTrue(allocResult.getCoveredPeriods() > 0);
        assertEquals(0, timetableService.getTeacherSchedule("Anil Kumar").getTotalPeriods());
        assertEquals(allocResult.getCoveredPeriods(),
                timetableService.getTeacherSchedule("New Substitute Teacher").getTotalPeriods());
    }

    @Test
    void assignAndResetSingleSubstituteUsesDatabaseTeachers() {
        UpdatePeriodRequest req = new UpdatePeriodRequest();
        req.setClassName("6th");
        req.setDayOfWeek("Monday");
        req.setPeriodNumber(1);
        req.setSubject("English");
        req.setTeacherName("Deepa Sharma");
        timetableService.updatePeriod(req);

        AvailableTeachersResponse avail = timetableService.getAvailableTeachers("6th", "Monday", 1);
        assertFalse(avail.getAvailableTeachers().contains("Deepa Sharma"));
        assertTrue(avail.getAvailableTeachers().contains("Kiran Rao"));

        SubstituteRequest subReq = new SubstituteRequest();
        subReq.setClassName("6th");
        subReq.setDayOfWeek("Monday");
        subReq.setPeriodNumber(1);
        subReq.setSubstituteTeacherName("Kiran Rao");

        TimetablePeriodDto assigned = timetableService.assignSubstitute(subReq);
        assertEquals("Kiran Rao", assigned.getSubstituteTeacherName());

        TeacherScheduleResponse subSchedule = timetableService.getTeacherSchedule("Kiran Rao");
        assertEquals(1, subSchedule.getTotalPeriods());
        assertTrue(subSchedule.getPeriods().get(0).isSubstitute());

        TimetablePeriodDto restored = timetableService.resetSubstitute("6th", "Monday", 1);
        assertEquals("", restored.getSubstituteTeacherName());
        assertEquals("Deepa Sharma", restored.getEffectiveTeacherName());
    }

    @Test
    void swapPeriodsAndResetClassWorkCleanly() {
        UpdatePeriodRequest req1 = new UpdatePeriodRequest();
        req1.setClassName("6th");
        req1.setDayOfWeek("Monday");
        req1.setPeriodNumber(1);
        req1.setSubject("English");
        req1.setTeacherName("Deepa Sharma");
        timetableService.updatePeriod(req1);

        SwapPeriodsRequest swap = new SwapPeriodsRequest();
        swap.setClassName("6th");
        swap.setDayOfWeek("Monday");
        swap.setPeriod1(1);
        swap.setPeriod2(3);
        ClassTimetableResponse swapped = timetableService.swapPeriods(swap);
        assertEquals("", swapped.getDays().get(0).getPeriods().get(0).getSubject());
        assertEquals("English", swapped.getDays().get(0).getPeriods().get(2).getSubject());

        ClassTimetableResponse cleared = timetableService.resetClassTimetable("6th");
        assertNotNull(cleared);
        assertEquals("", cleared.getDays().get(0).getPeriods().get(2).getSubject());
    }
}
