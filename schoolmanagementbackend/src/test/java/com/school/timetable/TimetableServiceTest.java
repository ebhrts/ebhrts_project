package com.school.timetable;

import com.school.student.Student;
import com.school.student.StudentRepository;
import com.school.teacher.Teacher;
import com.school.teacher.TeacherRepository;
import com.school.teacher.TeacherService;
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
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.transaction.PlatformTransactionManager;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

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
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TimetableServiceTest {

    @Mock
    private TimetableRepository timetableRepository;

    @Mock
    private TeacherRepository teacherRepository;

    @Mock
    private TeacherService teacherService;

    @Mock
    private StudentRepository studentRepository;

    private TimetableService timetableService;
    private List<TimetableSlot> store;
    private List<Teacher> teachers;
    private long nextId;

    @BeforeEach
    void setUp() {
        store = new ArrayList<>();
        teachers = new ArrayList<>();
        nextId = 1L;

        teachers.add(makeTeacher(1L, "TCH001", "Anil Kumar", List.of("Mathematics"), "6th"));
        teachers.add(makeTeacher(2L, "TCH002", "Deepa Sharma", List.of("English"), "7th A"));
        teachers.add(makeTeacher(3L, "TCH003", "Kiran Rao", List.of("Science"), null));
        teachers.add(makeTeacher(4L, "TCH004", "Meena Devi", List.of("Telugu", "Hindi"), null));
        teachers.add(makeTeacher(5L, "TCH005", "Suresh Babu", List.of("Social Studies"), null));
        teachers.add(makeTeacher(6L, "TCH006", "Raju Coach", List.of("Games"), null));

        timetableService = new TimetableService(
                timetableRepository,
                teacherRepository,
                providerOf(teacherService),
                providerOf(studentRepository),
                providerOf(null)
        );

        lenient().when(teacherRepository.findAll()).thenAnswer(inv -> new ArrayList<>(teachers));
        lenient().when(timetableRepository.findAll()).thenAnswer(inv -> new ArrayList<>(store));

        lenient().when(timetableRepository.findById(any(Long.class)))
                .thenAnswer(inv -> {
                    Long id = inv.getArgument(0);
                    return store.stream().filter(s -> id.equals(s.getId())).findFirst();
                });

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

        lenient().when(timetableRepository.saveAndFlush(any(TimetableSlot.class))).thenAnswer(inv -> {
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

    @SuppressWarnings("unchecked")
    private <T> ObjectProvider<T> providerOf(T instance) {
        ObjectProvider<T> provider = mock(ObjectProvider.class);
        lenient().when(provider.getIfAvailable()).thenReturn(instance);
        return provider;
    }

    private Teacher makeTeacher(Long id, String code, String fullName, List<String> subjects, String classTeacherFor) {
        Teacher teacher = new Teacher();
        teacher.setId(id);
        teacher.setEmployeeCode(code);
        teacher.setFullName(fullName);
        teacher.setSubjects(subjects);
        teacher.setClassTeacherFor(classTeacherFor);
        teacher.setActive(true);
        return teacher;
    }

    @Test
    void metadataOnlyContainsClasses6thTo10thAndAutoMapsSubjectsAndLibraryAndFreePeriod() {
        TimetableMetadataResponse meta = timetableService.getMetadata();
        assertEquals(List.of("6th", "7th", "8th", "9th", "10th"), meta.getClasses());
        assertEquals(
                List.of("Telugu", "Hindi", "English", "Mathematics", "Science", "Social Studies", "Games", "Library", "Free Period"),
                meta.getSubjectsByClass().get("6th")
        );
        assertEquals("Anil Kumar", meta.getSubjectTeacherMap().get("Mathematics").getTeacherName());
        assertTrue(meta.getSubjectTeacherMap().get("Mathematics").isAssigned());
        assertEquals("Deepa Sharma", meta.getSubjectTeacherMap().get("English").getTeacherName());
        // Library maps to the class teacher of each class
        assertEquals("Anil Kumar", meta.getSubjectMappingsByClass().get("6th").get("Library").getTeacherName());
        assertEquals("Deepa Sharma", meta.getSubjectMappingsByClass().get("7th").get("Library").getTeacherName());
        assertFalse(meta.getSubjectMappingsByClass().get("8th").get("Library").isAssigned());
        // Free Period never requires a teacher
        assertFalse(meta.getSubjectMappingsByClass().get("6th").get("Free Period").isAssigned());

        UpdatePeriodRequest sectionReq = new UpdatePeriodRequest();
        sectionReq.setClassName("6th A");
        sectionReq.setDayOfWeek("Monday");
        sectionReq.setPeriodNumber(1);
        sectionReq.setSubject("Mathematics");
        assertThrows(IllegalArgumentException.class, () -> timetableService.createSlot(sectionReq));
    }

    @Test
    void createSlotHandlesLibraryClassTeacherFreePeriodAndUnmappedSubject() {
        // Library on 6th automatically assigns Anil Kumar (Class Teacher of 6th)
        UpdatePeriodRequest lib6Req = new UpdatePeriodRequest();
        lib6Req.setClassName("6th");
        lib6Req.setDayOfWeek("Monday");
        lib6Req.setPeriodNumber(4);
        lib6Req.setSubject("Library");
        ClassTimetableResponse createdLib6 = timetableService.createSlot(lib6Req);
        TimetablePeriodDto libSlot = createdLib6.getDays().get(0).getPeriods().get(3);
        assertEquals("Library", libSlot.getSubject());
        assertEquals("Anil Kumar", libSlot.getEffectiveTeacherName());
        assertEquals(1L, libSlot.getTeacherId());

        // Library on 8th (no class teacher assigned in teachers) must be rejected
        UpdatePeriodRequest lib8Req = new UpdatePeriodRequest();
        lib8Req.setClassName("8th");
        lib8Req.setDayOfWeek("Monday");
        lib8Req.setPeriodNumber(4);
        lib8Req.setSubject("Library");
        assertThrows(IllegalArgumentException.class, () -> timetableService.createSlot(lib8Req));

        // Free Period on 8th Monday Period 5 succeeds with no teacher and triggers class conflict on duplicate
        UpdatePeriodRequest freeReq = new UpdatePeriodRequest();
        freeReq.setClassName("8th");
        freeReq.setDayOfWeek("Monday");
        freeReq.setPeriodNumber(5);
        freeReq.setSubject("Free Period");
        ClassTimetableResponse createdFree = timetableService.createSlot(freeReq);
        TimetablePeriodDto freeSlot = createdFree.getDays().get(0).getPeriods().get(4);
        assertEquals("Free Period", freeSlot.getSubject());
        assertEquals("", freeSlot.getEffectiveTeacherName());

        UpdatePeriodRequest conflictOnFree = new UpdatePeriodRequest();
        conflictOnFree.setClassName("8th");
        conflictOnFree.setDayOfWeek("Monday");
        conflictOnFree.setPeriodNumber(5);
        conflictOnFree.setSubject("English");
        assertThrows(IllegalStateException.class, () -> timetableService.createSlot(conflictOnFree));

        // Unassigned regular subject must be rejected
        teachers.removeIf(t -> t.getSubjects().contains("Games"));
        UpdatePeriodRequest unmappedReq = new UpdatePeriodRequest();
        unmappedReq.setClassName("7th");
        unmappedReq.setDayOfWeek("Monday");
        unmappedReq.setPeriodNumber(2);
        unmappedReq.setSubject("Games");
        assertThrows(IllegalArgumentException.class, () -> timetableService.createSlot(unmappedReq));
    }

    @Test
    void detectsTeacherConflictClassConflictAndTimeOverlapAndAllowsSelfEdit() {
        // Assign Monday Period 1 (09:00-09:45) Mathematics -> Anil Kumar for 6th
        UpdatePeriodRequest slot6 = new UpdatePeriodRequest();
        slot6.setClassName("6th");
        slot6.setDayOfWeek("Monday");
        slot6.setPeriodNumber(1);
        slot6.setSubject("Mathematics");
        ClassTimetableResponse created = timetableService.createSlot(slot6);
        Long slot6Id = created.getDays().get(0).getPeriods().get(0).getId();

        // Teacher conflict on exact period across classes
        UpdatePeriodRequest teacherConflict = new UpdatePeriodRequest();
        teacherConflict.setClassName("7th");
        teacherConflict.setDayOfWeek("Monday");
        teacherConflict.setPeriodNumber(1);
        teacherConflict.setSubject("Mathematics");
        IllegalStateException teacherEx = assertThrows(
                IllegalStateException.class,
                () -> timetableService.createSlot(teacherConflict)
        );
        assertTrue(teacherEx.getMessage().contains("Teacher conflict"));

        // Time overlap: 09:30-10:15 for Anil Kumar in Class 7th Period 2 overlaps 09:00-09:45
        UpdatePeriodRequest timeOverlapTeacher = new UpdatePeriodRequest();
        timeOverlapTeacher.setClassName("7th");
        timeOverlapTeacher.setDayOfWeek("Monday");
        timeOverlapTeacher.setPeriodNumber(2);
        timeOverlapTeacher.setStartTime("09:30");
        timeOverlapTeacher.setEndTime("10:15");
        timeOverlapTeacher.setSubject("Mathematics");
        assertThrows(IllegalStateException.class, () -> timetableService.createSlot(timeOverlapTeacher));

        // Class conflict: Class 6th already has Mathematics on Monday Period 1
        UpdatePeriodRequest classConflict = new UpdatePeriodRequest();
        classConflict.setClassName("6th");
        classConflict.setDayOfWeek("Monday");
        classConflict.setPeriodNumber(1);
        classConflict.setSubject("English");
        IllegalStateException classEx = assertThrows(
                IllegalStateException.class,
                () -> timetableService.createSlot(classConflict)
        );
        assertTrue(classEx.getMessage().contains("Class conflict"));

        // Editing existing entry excludes itself from conflict and updates subject & teacher
        UpdatePeriodRequest editSelf = new UpdatePeriodRequest();
        editSelf.setClassName("6th");
        editSelf.setDayOfWeek("Monday");
        editSelf.setPeriodNumber(1);
        editSelf.setSubject("English");
        ClassTimetableResponse edited = timetableService.editSlot(slot6Id, editSelf);
        assertEquals("English", edited.getDays().get(0).getPeriods().get(0).getSubject());
        assertEquals("Deepa Sharma", edited.getDays().get(0).getPeriods().get(0).getEffectiveTeacherName());
    }

    @Test
    void teacherAndStudentEndpointsReturnOnlyAuthorizedPersonalSchedules() {
        UpdatePeriodRequest r1 = new UpdatePeriodRequest();
        r1.setClassName("8th");
        r1.setDayOfWeek("Monday");
        r1.setPeriodNumber(1);
        r1.setSubject("Mathematics");
        timetableService.createSlot(r1);

        UpdatePeriodRequest r2 = new UpdatePeriodRequest();
        r2.setClassName("9th");
        r2.setDayOfWeek("Tuesday");
        r2.setPeriodNumber(2);
        r2.setSubject("English");
        timetableService.createSlot(r2);

        when(teacherService.getTeacherByEmployeeCode("TCH001")).thenReturn(teachers.get(0));
        TeacherScheduleResponse anilSchedule = timetableService.getMyTeacherSchedule("TCH001");
        assertEquals("Anil Kumar", anilSchedule.getTeacherName());
        assertEquals(1, anilSchedule.getTotalPeriods());
        assertEquals("8th", anilSchedule.getPeriods().get(0).getClassName());
        assertEquals("Mathematics", anilSchedule.getPeriods().get(0).getSubject());

        Student student8 = new Student();
        student8.setId(10L);
        student8.setIdCardNumber("STU008");
        student8.setStudentClass("8th");
        when(studentRepository.findByIdCardNumber("STU008")).thenReturn(Optional.of(student8));

        ClassTimetableResponse studentTimetable = timetableService.getMyStudentTimetable("STU008");
        assertEquals("8th", studentTimetable.getClassName());
        assertEquals("Mathematics", studentTimetable.getDays().get(0).getPeriods().get(0).getSubject());
        assertEquals("Anil Kumar", studentTimetable.getDays().get(0).getPeriods().get(0).getEffectiveTeacherName());
    }

    @Test
    void simultaneousAdminRequestsCannotDoubleBookSameTeacher() throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch go = new CountDownLatch(1);

        Callable<Boolean> task6 = () -> {
            ready.countDown();
            go.await();
            UpdatePeriodRequest req = new UpdatePeriodRequest();
            req.setClassName("6th");
            req.setDayOfWeek("Wednesday");
            req.setPeriodNumber(3);
            req.setSubject("Mathematics");
            try {
                timetableService.createSlot(req);
                return true;
            } catch (IllegalStateException ex) {
                return false;
            }
        };

        Callable<Boolean> task7 = () -> {
            ready.countDown();
            go.await();
            UpdatePeriodRequest req = new UpdatePeriodRequest();
            req.setClassName("7th");
            req.setDayOfWeek("Wednesday");
            req.setPeriodNumber(3);
            req.setSubject("Mathematics");
            try {
                timetableService.createSlot(req);
                return true;
            } catch (IllegalStateException ex) {
                return false;
            }
        };

        Future<Boolean> f1 = pool.submit(task6);
        Future<Boolean> f2 = pool.submit(task7);
        ready.await();
        go.countDown();

        int successes = (f1.get() ? 1 : 0) + (f2.get() ? 1 : 0);
        pool.shutdown();
        assertEquals(1, successes, "Only one simultaneous booking for the same teacher/period can succeed");
    }

    @Test
    void generateTimetableCreatesClassesWithoutTeacherConflicts() {
        GenerateTimetableRequest request = new GenerateTimetableRequest();
        request.setCommonPeriod1(4);
        request.setCommonSubject1("Games");
        request.setCommonPeriod2(7);
        request.setCommonSubject2("Library");

        List<ClassTimetableResponse> generated = timetableService.generateTimetable(request);
        assertEquals(5, generated.size());

        Map<String, Set<String>> teachersPerSlot = new HashMap<>();
        for (ClassTimetableResponse clsTable : generated) {
            for (var dayRow : clsTable.getDays()) {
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
    void replaceAbsentTeacherAndSwapAndResetWorkCleanly() {
        UpdatePeriodRequest req1 = new UpdatePeriodRequest();
        req1.setClassName("6th");
        req1.setDayOfWeek("Monday");
        req1.setPeriodNumber(1);
        req1.setSubject("English");
        timetableService.createSlot(req1);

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

        AbsentCoverageResponse coverage = timetableService.getAbsentCoverage("Deepa Sharma", "Monday");
        assertEquals(1, coverage.getTotalAffectedPeriods());

        timetableService.resetSubstitute("6th", "Monday", 1);

        AbsentReplaceWithFreeRequest replaceReq = new AbsentReplaceWithFreeRequest();
        replaceReq.setAbsentTeacherName("Deepa Sharma");
        replaceReq.setDayOfWeek("Monday");
        AbsentReplacementResultDto replaceResult = timetableService.replaceAbsentWithFree(replaceReq);
        assertEquals(1, replaceResult.getCoveredPeriods());

        timetableService.restoreAbsentTeacher("Deepa Sharma", "Monday");

        teachers.add(makeTeacher(7L, "TCH007", "New Substitute Teacher", List.of("English"), null));
        AbsentAllocateTeacherRequest allocReq = new AbsentAllocateTeacherRequest();
        allocReq.setAbsentTeacherName("Deepa Sharma");
        allocReq.setReplacementTeacherName("New Substitute Teacher");
        allocReq.setDayOfWeek("ALL");
        allocReq.setPermanent(true);
        AbsentReplacementResultDto allocResult = timetableService.allocateTeacherForAbsent(allocReq);
        assertEquals(1, allocResult.getCoveredPeriods());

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

    @Test
    void supportsMultipleTeachersPerSubjectAndScienceSocialSubSubjects() {
        teachers.add(makeTeacher(8L, "TCH008", "Madhavi Rao", List.of("Chemistry"), null));
        teachers.add(makeTeacher(9L, "TCH009", "Kiran Kumar", List.of("Biology"), null));
        teachers.add(makeTeacher(10L, "TCH010", "Ravi Teja", List.of("Physics"), null));
        teachers.add(makeTeacher(11L, "TCH011", "Naveen Kumar", List.of("Geography"), null));
        teachers.add(makeTeacher(12L, "TCH012", "Deepika Rani", List.of("Economics"), null));
        teachers.add(makeTeacher(13L, "TCH013", "Swathi Reddy", List.of("Mathematics"), null));

        TimetableMetadataResponse meta = timetableService.getMetadata();
        List<String> scienceTeachers = meta.getSubjectTeacherMap().get("Science").getMatchingTeachers();
        assertTrue(scienceTeachers.containsAll(List.of("Kiran Rao", "Madhavi Rao", "Kiran Kumar", "Ravi Teja")));

        List<String> socialTeachers = meta.getSubjectTeacherMap().get("Social Studies").getMatchingTeachers();
        assertTrue(socialTeachers.containsAll(List.of("Suresh Babu", "Naveen Kumar", "Deepika Rani")));

        // Two different Science teachers can teach Science in different classes at the same period
        UpdatePeriodRequest class6Science = new UpdatePeriodRequest();
        class6Science.setClassName("6th");
        class6Science.setDayOfWeek("Tuesday");
        class6Science.setPeriodNumber(1);
        class6Science.setSubject("Science");
        class6Science.setTeacherId(8L);
        class6Science.setTeacherName("Madhavi Rao");
        ClassTimetableResponse res6 = timetableService.createSlot(class6Science);
        assertEquals("Madhavi Rao", res6.getDays().get(1).getPeriods().get(0).getEffectiveTeacherName());

        UpdatePeriodRequest class7Science = new UpdatePeriodRequest();
        class7Science.setClassName("7th");
        class7Science.setDayOfWeek("Tuesday");
        class7Science.setPeriodNumber(1);
        class7Science.setSubject("Science");
        class7Science.setTeacherId(10L);
        class7Science.setTeacherName("Ravi Teja");
        ClassTimetableResponse res7 = timetableService.createSlot(class7Science);
        assertEquals("Ravi Teja", res7.getDays().get(1).getPeriods().get(0).getEffectiveTeacherName());

        // Economics teacher works under Social Studies
        UpdatePeriodRequest class8Social = new UpdatePeriodRequest();
        class8Social.setClassName("8th");
        class8Social.setDayOfWeek("Tuesday");
        class8Social.setPeriodNumber(1);
        class8Social.setSubject("Social Studies");
        class8Social.setTeacherId(12L);
        class8Social.setTeacherName("Deepika Rani");
        ClassTimetableResponse res8 = timetableService.createSlot(class8Social);
        assertEquals("Deepika Rani", res8.getDays().get(1).getPeriods().get(0).getEffectiveTeacherName());

        // Rejects a teacher who does not teach the selected subject
        UpdatePeriodRequest wrongSubjectTeacher = new UpdatePeriodRequest();
        wrongSubjectTeacher.setClassName("9th");
        wrongSubjectTeacher.setDayOfWeek("Tuesday");
        wrongSubjectTeacher.setPeriodNumber(1);
        wrongSubjectTeacher.setSubject("Science");
        wrongSubjectTeacher.setTeacherId(13L);
        wrongSubjectTeacher.setTeacherName("Swathi Reddy");
        assertThrows(IllegalArgumentException.class, () -> timetableService.createSlot(wrongSubjectTeacher));
    }
}
