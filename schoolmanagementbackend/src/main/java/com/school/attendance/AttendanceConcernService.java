package com.school.attendance;

import com.school.attendance.dto.AttendanceConcernDto;
import com.school.attendance.dto.AttendanceCorrectionAuditDto;
import com.school.attendance.dto.CorrectAttendanceRequest;
import com.school.attendance.dto.CreateConcernRequest;
import com.school.attendance.dto.UpdateConcernRequest;
import com.school.common.exception.ResourceNotFoundException;
import com.school.student.Student;
import com.school.teacher.Teacher;
import com.school.teacher.TeacherRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AttendanceConcernService {

    private static final Set<String> ACTIVE_CONCERN_STATUSES = Set.of("PENDING", "UNDER_REVIEW");
    private static final Set<String> TEACHER_UPDATABLE_STATUSES = Set.of("UNDER_REVIEW", "RESOLVED", "REJECTED");
    private static final DateTimeFormatter REF_DATE_FMT = DateTimeFormatter.BASIC_ISO_DATE;

    private final AttendanceConcernRepository concernRepository;
    private final AttendanceCorrectionAuditRepository auditRepository;
    private final AttendanceRepository attendanceRepository;
    private final TeacherRepository teacherRepository;
    private final AttendanceService attendanceService;

    public AttendanceConcernService(
            AttendanceConcernRepository concernRepository,
            AttendanceCorrectionAuditRepository auditRepository,
            AttendanceRepository attendanceRepository,
            TeacherRepository teacherRepository,
            AttendanceService attendanceService) {
        this.concernRepository = concernRepository;
        this.auditRepository = auditRepository;
        this.attendanceRepository = attendanceRepository;
        this.teacherRepository = teacherRepository;
        this.attendanceService = attendanceService;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getAssignedTeacherForStudent(Authentication authentication) {
        if (!AttendanceService.hasRole(authentication, "STUDENT")) {
            throw new AttendanceForbiddenException("Only students can access their assigned class teacher.");
        }
        Student student = attendanceService.resolveAuthenticatedStudent(authentication);
        Teacher assignedTeacher = resolveTeacherForClass(student.getStudentClass(), null);
        return Map.of(
                "studentId", student.getId(),
                "rollNo", AttendanceService.resolveRollNo(student),
                "studentName", AttendanceService.buildFullName(student),
                "className", student.getStudentClass() != null ? student.getStudentClass() : "",
                "teacherId", assignedTeacher != null ? assignedTeacher.getId() : 0L,
                "teacherName", assignedTeacher != null ? assignedTeacher.getFullName() : "Not Assigned"
        );
    }

    @Transactional
    public AttendanceConcernDto createConcern(CreateConcernRequest request, Authentication authentication) {
        if (!AttendanceService.hasRole(authentication, "STUDENT")) {
            throw new AttendanceForbiddenException("Only students can submit attendance concerns.");
        }

        Student student = attendanceService.resolveAuthenticatedStudent(authentication);
        Attendance attendance = attendanceRepository.findById(request.getAttendanceId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Attendance record not found with ID: " + request.getAttendanceId()));

        if (!attendance.getStudent().getId().equals(student.getId())) {
            throw new AttendanceForbiddenException(
                    "Access denied: You can only raise concerns for your own attendance records.");
        }

        if (!"ABSENT".equalsIgnoreCase(attendance.getStatus())) {
            throw new IllegalArgumentException(
                    "Concerns can only be raised for attendance records marked as ABSENT.");
        }

        if (concernRepository.existsByStudentIdAndAttendanceIdAndConcernStatusIn(
                student.getId(), attendance.getId(), ACTIVE_CONCERN_STATUSES)) {
            throw new AttendanceConflictException(
                    "An active concern already exists for this attendance record.");
        }

        Teacher assignedTeacher = resolveTeacherForClass(student.getStudentClass(), attendance.getMarkedBy());

        AttendanceConcern concern = new AttendanceConcern();
        concern.setConcernRef(generateConcernRef());
        concern.setStudent(student);
        concern.setTeacher(assignedTeacher);
        concern.setAttendance(attendance);
        concern.setAttendanceDate(attendance.getAttendanceDate());
        concern.setRecordedStatus(attendance.getStatus());
        concern.setDescription(request.getDescription().trim());
        concern.setConcernStatus("PENDING");

        AttendanceConcern saved = concernRepository.save(concern);
        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public List<AttendanceConcernDto> getMyConcerns(Authentication authentication) {
        if (!AttendanceService.hasRole(authentication, "STUDENT")) {
            throw new AttendanceForbiddenException("Only students can view their own concerns.");
        }
        Student student = attendanceService.resolveAuthenticatedStudent(authentication);
        return concernRepository.findByStudentIdOrderByCreatedAtDesc(student.getId()).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AttendanceConcernDto> getTeacherConcerns(Authentication authentication) {
        if (!AttendanceService.hasRole(authentication, "TEACHER")) {
            throw new AttendanceForbiddenException("Only teachers can view class attendance concerns.");
        }
        Teacher teacher = attendanceService.resolveAuthenticatedTeacher(authentication);
        String assignedClass = attendanceService.requireAssignedClass(teacher);

        List<Long> classStudentIds = attendanceService.findStudentsByClass(assignedClass).stream()
                .map(Student::getId)
                .toList();

        if (classStudentIds.isEmpty()) {
            return List.of();
        }

        return concernRepository.findByStudentIdInOrderByCreatedAtDesc(classStudentIds).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public AttendanceConcernDto updateConcern(
            Long concernId,
            UpdateConcernRequest request,
            Authentication authentication) {
        if (!AttendanceService.hasRole(authentication, "TEACHER")) {
            throw new AttendanceForbiddenException("Only teachers can update attendance concerns.");
        }
        Teacher teacher = attendanceService.resolveAuthenticatedTeacher(authentication);
        String assignedClass = attendanceService.requireAssignedClass(teacher);

        AttendanceConcern concern = concernRepository.findById(concernId)
                .orElseThrow(() -> new ResourceNotFoundException("Concern not found with ID: " + concernId));

        if (!AttendanceService.classesMatch(concern.getStudent().getStudentClass(), assignedClass)) {
            throw new AttendanceForbiddenException(
                    "Access denied: This concern belongs to a student outside your assigned class ("
                            + assignedClass + ").");
        }

        String normalizedStatus = normalizeTeacherStatus(request.getStatus());
        concern.setConcernStatus(normalizedStatus);
        if (concern.getTeacher() == null) {
            concern.setTeacher(teacher);
        }
        if (request.getTeacherResponse() != null && !request.getTeacherResponse().isBlank()) {
            concern.setTeacherResponse(request.getTeacherResponse().trim());
        }
        if ("RESOLVED".equals(normalizedStatus) || "REJECTED".equals(normalizedStatus)) {
            concern.setResolvedAt(LocalDateTime.now());
        } else {
            concern.setResolvedAt(null);
        }

        AttendanceConcern saved = concernRepository.save(concern);
        return toDto(saved);
    }

    @Transactional
    public AttendanceConcernDto correctAttendance(
            Long concernId,
            CorrectAttendanceRequest request,
            Authentication authentication) {
        if (!AttendanceService.hasRole(authentication, "TEACHER")) {
            throw new AttendanceForbiddenException("Only teachers can correct attendance records.");
        }
        Teacher teacher = attendanceService.resolveAuthenticatedTeacher(authentication);
        String assignedClass = attendanceService.requireAssignedClass(teacher);

        AttendanceConcern concern = concernRepository.findById(concernId)
                .orElseThrow(() -> new ResourceNotFoundException("Concern not found with ID: " + concernId));

        if (!AttendanceService.classesMatch(concern.getStudent().getStudentClass(), assignedClass)) {
            throw new AttendanceForbiddenException(
                    "Access denied: You can only correct attendance for students in your assigned class ("
                            + assignedClass + ").");
        }

        Attendance attendance = concern.getAttendance();
        String previousStatus = attendance.getStatus();
        if ("PRESENT".equalsIgnoreCase(previousStatus)) {
            throw new IllegalArgumentException("Attendance record is already marked as PRESENT.");
        }

        attendance.setStatus("PRESENT");
        attendance.setMarkedBy(teacher);
        attendanceRepository.save(attendance);

        AttendanceCorrectionAudit audit = new AttendanceCorrectionAudit();
        audit.setAttendance(attendance);
        audit.setConcern(concern);
        audit.setPreviousStatus(previousStatus);
        audit.setUpdatedStatus("PRESENT");
        audit.setUpdatedByTeacher(teacher);
        audit.setCorrectionReason(request.getCorrectionReason().trim());
        audit.setCorrectedAt(LocalDateTime.now());
        auditRepository.save(audit);

        concern.setConcernStatus("RESOLVED");
        concern.setTeacher(teacher);
        concern.setResolvedAt(LocalDateTime.now());
        if (request.getTeacherResponse() != null && !request.getTeacherResponse().isBlank()) {
            concern.setTeacherResponse(request.getTeacherResponse().trim());
        } else {
            concern.setTeacherResponse(
                    "Attendance corrected from " + previousStatus + " to PRESENT. Reason: "
                            + request.getCorrectionReason().trim());
        }

        AttendanceConcern saved = concernRepository.save(concern);
        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public List<AttendanceCorrectionAuditDto> getConcernAuditHistory(
            Long concernId,
            Authentication authentication) {
        AttendanceConcern concern = concernRepository.findById(concernId)
                .orElseThrow(() -> new ResourceNotFoundException("Concern not found with ID: " + concernId));

        if (AttendanceService.hasRole(authentication, "STUDENT")) {
            Student student = attendanceService.resolveAuthenticatedStudent(authentication);
            if (!concern.getStudent().getId().equals(student.getId())) {
                throw new AttendanceForbiddenException("Access denied to this concern's audit history.");
            }
        } else if (AttendanceService.hasRole(authentication, "TEACHER")) {
            Teacher teacher = attendanceService.resolveAuthenticatedTeacher(authentication);
            String assignedClass = attendanceService.requireAssignedClass(teacher);
            if (!AttendanceService.classesMatch(concern.getStudent().getStudentClass(), assignedClass)) {
                throw new AttendanceForbiddenException("Access denied to this concern's audit history.");
            }
        } else if (!AttendanceService.hasRole(authentication, "ADMIN")) {
            throw new AttendanceForbiddenException("Access denied.");
        }

        return auditRepository.findByAttendanceIdOrderByCorrectedAtDesc(concern.getAttendance().getId())
                .stream()
                .map(this::toAuditDto)
                .toList();
    }

    private Teacher resolveTeacherForClass(String studentClass, Teacher fallback) {
        if (studentClass != null && !studentClass.isBlank()) {
            Teacher matched = teacherRepository.findByActiveTrueOrderByIdAsc().stream()
                    .filter(t -> AttendanceService.classesMatch(t.getClassTeacherFor(), studentClass))
                    .findFirst()
                    .orElse(null);
            if (matched != null) {
                return matched;
            }
        }
        return fallback;
    }

    private String generateConcernRef() {
        String datePart = LocalDate.now().format(REF_DATE_FMT);
        String randomPart = UUID.randomUUID().toString().replace("-", "")
                .substring(0, 6)
                .toUpperCase(Locale.ROOT);
        return "CON-" + datePart + "-" + randomPart;
    }

    private String normalizeTeacherStatus(String status) {
        if (status == null || status.isBlank()) {
            throw new IllegalArgumentException("Concern status is required.");
        }
        String normalized = status.trim().toUpperCase(Locale.ROOT).replace(' ', '_');
        if (!TEACHER_UPDATABLE_STATUSES.contains(normalized)) {
            throw new IllegalArgumentException(
                    "Invalid concern status. Allowed values: UNDER_REVIEW, RESOLVED, REJECTED.");
        }
        return normalized;
    }

    private AttendanceConcernDto toDto(AttendanceConcern concern) {
        Student student = concern.getStudent();
        Teacher teacher = concern.getTeacher();
        Attendance attendance = concern.getAttendance();

        AttendanceConcernDto dto = new AttendanceConcernDto();
        dto.setId(concern.getId());
        dto.setConcernRef(concern.getConcernRef());
        dto.setAttendanceId(attendance.getId());
        dto.setAttendanceDate(concern.getAttendanceDate().toString());
        dto.setStudentId(student.getId());
        dto.setRollNo(AttendanceService.resolveRollNo(student));
        dto.setStudentName(AttendanceService.buildFullName(student));
        dto.setClassName(student.getStudentClass() != null ? student.getStudentClass() : "");
        dto.setRecordedStatus(concern.getRecordedStatus());
        dto.setCurrentAttendanceStatus(attendance.getStatus());
        dto.setDescription(concern.getDescription());
        dto.setAssignedTeacherId(teacher != null ? teacher.getId() : null);
        dto.setAssignedTeacherName(teacher != null ? teacher.getFullName() : "Not Assigned");
        dto.setConcernStatus(concern.getConcernStatus());
        dto.setTeacherResponse(concern.getTeacherResponse());
        dto.setCreatedAt(concern.getCreatedAt() != null ? concern.getCreatedAt().toString() : null);
        dto.setUpdatedAt(concern.getUpdatedAt() != null ? concern.getUpdatedAt().toString() : null);
        dto.setResolvedAt(concern.getResolvedAt() != null ? concern.getResolvedAt().toString() : null);
        return dto;
    }

    private AttendanceCorrectionAuditDto toAuditDto(AttendanceCorrectionAudit audit) {
        AttendanceCorrectionAuditDto dto = new AttendanceCorrectionAuditDto();
        dto.setId(audit.getId());
        dto.setAttendanceId(audit.getAttendance().getId());
        dto.setConcernId(audit.getConcern() != null ? audit.getConcern().getId() : null);
        dto.setPreviousStatus(audit.getPreviousStatus());
        dto.setUpdatedStatus(audit.getUpdatedStatus());
        dto.setUpdatedByTeacherId(audit.getUpdatedByTeacher().getId());
        dto.setUpdatedByTeacherName(audit.getUpdatedByTeacher().getFullName());
        dto.setCorrectionReason(audit.getCorrectionReason());
        dto.setCorrectedAt(audit.getCorrectedAt() != null ? audit.getCorrectedAt().toString() : null);
        return dto;
    }
}
