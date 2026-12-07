package com.school.fee;

import com.school.common.exception.ResourceNotFoundException;
import com.school.fee.dto.*;
import com.school.student.Student;
import com.school.student.StudentRepository;
import com.school.teacher.Teacher;
import com.school.teacher.TeacherService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class FeeConcernService {

    public static final List<String> ALLOWED_CATEGORIES = List.of(
            "Fee Amount Issue",
            "Payment Not Updated",
            "Payment Receipt Issue",
            "Transport Fee Issue",
            "Additional Fee Issue",
            "Other"
    );

    public static final List<String> ALLOWED_STATUSES = List.of(
            FeeConcern.STATUS_PENDING,
            FeeConcern.STATUS_UNDER_REVIEW,
            FeeConcern.STATUS_RESOLVED,
            FeeConcern.STATUS_REJECTED
    );

    private final FeeConcernRepository feeConcernRepository;
    private final StudentRepository studentRepository;
    private final TeacherService teacherService;
    private final JdbcTemplate jdbcTemplate;
    private final PlatformTransactionManager transactionManager;
    private volatile boolean tableEnsured;

    public FeeConcernService(
            FeeConcernRepository feeConcernRepository,
            StudentRepository studentRepository,
            TeacherService teacherService) {
        this(feeConcernRepository, studentRepository, teacherService, null, null);
    }

    @Autowired
    public FeeConcernService(
            FeeConcernRepository feeConcernRepository,
            StudentRepository studentRepository,
            TeacherService teacherService,
            JdbcTemplate jdbcTemplate,
            PlatformTransactionManager transactionManager) {
        this.feeConcernRepository = feeConcernRepository;
        this.studentRepository = studentRepository;
        this.teacherService = teacherService;
        this.jdbcTemplate = jdbcTemplate;
        this.transactionManager = transactionManager;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onApplicationReady() {
        ensureFeeConcernsTable();
    }

    private void ensureFeeConcernsTable() {
        if (tableEnsured || jdbcTemplate == null) {
            return;
        }
        synchronized (this) {
            if (tableEnsured) {
                return;
            }
            Runnable createDdl = () -> {
                jdbcTemplate.execute("""
                        CREATE TABLE IF NOT EXISTS fee_concerns (
                            id BIGSERIAL PRIMARY KEY,
                            student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
                            concern_category VARCHAR(80) NOT NULL CHECK (
                                concern_category IN (
                                    'Fee Amount Issue',
                                    'Payment Not Updated',
                                    'Payment Receipt Issue',
                                    'Transport Fee Issue',
                                    'Additional Fee Issue',
                                    'Other'
                                )
                            ),
                            concern_message TEXT NOT NULL,
                            status VARCHAR(30) NOT NULL DEFAULT 'Pending' CHECK (
                                status IN (
                                    'Pending',
                                    'Under Review',
                                    'Resolved',
                                    'Rejected'
                                )
                            ),
                            teacher_response TEXT,
                            responded_by VARCHAR(120),
                            responded_at TIMESTAMP,
                            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                        )
                        """);
                jdbcTemplate.execute("""
                        CREATE INDEX IF NOT EXISTS idx_fee_concerns_student_created
                            ON fee_concerns (student_id, created_at DESC)
                        """);
            };

            if (transactionManager != null) {
                TransactionTemplate txTemplate = new TransactionTemplate(transactionManager);
                txTemplate.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
                txTemplate.setReadOnly(false);
                txTemplate.executeWithoutResult(status -> createDdl.run());
            } else {
                createDdl.run();
            }
            tableEnsured = true;
        }
    }

    @Transactional
    public FeeConcernDto submitStudentConcern(
            Authentication authentication,
            CreateFeeConcernRequest request) {
        Student student = resolveAuthenticatedStudent(authentication);
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Concern details are required.");
        }

        String category = validateCategory(request.concernCategory());
        String message = validateMessage(request.concernMessage());

        ensureFeeConcernsTable();

        FeeConcern concern = new FeeConcern();
        concern.setStudentId(student.getId());
        concern.setConcernCategory(category);
        concern.setConcernMessage(message);
        concern.setStatus(FeeConcern.STATUS_PENDING);

        FeeConcern saved = feeConcernRepository.saveAndFlush(concern);
        return toDto(saved, student);
    }

    @Transactional(readOnly = true)
    public List<FeeConcernDto> getStudentConcerns(Authentication authentication) {
        Student student = resolveAuthenticatedStudent(authentication);
        ensureFeeConcernsTable();
        return feeConcernRepository.findByStudentIdOrderByCreatedAtDescIdDesc(student.getId()).stream()
                .map(concern -> toDto(concern, student))
                .toList();
    }

    @Transactional(readOnly = true)
    public TeacherFeeConcernsResponse getTeacherFeeConcerns(Authentication authentication) {
        AccessScope scope = resolveTeacherOrAdminScope(authentication);
        ensureFeeConcernsTable();

        Map<Long, Student> studentsById = new HashMap<>();
        for (Student student : studentRepository.findAll()) {
            if (student.getId() != null) {
                studentsById.put(student.getId(), student);
            }
        }

        List<FeeConcernDto> authorizedConcerns = new ArrayList<>();
        for (FeeConcern concern : feeConcernRepository.findAllByOrderByCreatedAtDescIdDesc()) {
            Student student = studentsById.get(concern.getStudentId());
            if (student == null) {
                continue;
            }
            if (!scope.isAdmin() && !AdditionalFeeService.matchesAssignedClass(student.getStudentClass(), scope.assignedClass())) {
                continue;
            }
            authorizedConcerns.add(toDto(concern, student));
        }

        long totalConcerns = authorizedConcerns.size();
        long pendingConcerns = authorizedConcerns.stream()
                .filter(c -> FeeConcern.STATUS_PENDING.equalsIgnoreCase(c.status()))
                .count();
        long resolvedConcerns = authorizedConcerns.stream()
                .filter(c -> FeeConcern.STATUS_RESOLVED.equalsIgnoreCase(c.status()))
                .count();

        return new TeacherFeeConcernsResponse(
                new FeeConcernSummaryDto(totalConcerns, pendingConcerns, resolvedConcerns),
                authorizedConcerns
        );
    }

    @Transactional(readOnly = true)
    public FeeConcernDto getTeacherFeeConcernById(Authentication authentication, Long concernId) {
        AccessScope scope = resolveTeacherOrAdminScope(authentication);
        ConcernWithStudent target = loadAuthorizedConcern(scope, concernId);
        return toDto(target.concern(), target.student());
    }

    @Transactional
    public FeeConcernDto updateTeacherFeeConcern(
            Authentication authentication,
            Long concernId,
            UpdateFeeConcernRequest request) {
        AccessScope scope = resolveTeacherOrAdminScope(authentication);
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Update details are required.");
        }

        ConcernWithStudent target = loadAuthorizedConcern(scope, concernId);
        FeeConcern concern = target.concern();

        String rawStatus = trimToNull(request.status());
        String rawResponse = request.teacherResponse();
        if (rawStatus == null && rawResponse == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please provide a status or response update.");
        }

        if (rawStatus != null) {
            concern.setStatus(validateStatus(rawStatus));
        }

        if (rawResponse != null) {
            concern.setTeacherResponse(trimToNull(rawResponse));
        }

        concern.setRespondedBy(scope.username());
        concern.setRespondedAt(LocalDateTime.now());

        FeeConcern saved = feeConcernRepository.saveAndFlush(concern);
        return toDto(saved, target.student());
    }

    private ConcernWithStudent loadAuthorizedConcern(AccessScope scope, Long concernId) {
        if (concernId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Concern ID is required.");
        }
        ensureFeeConcernsTable();
        FeeConcern concern = feeConcernRepository.findById(concernId)
                .orElseThrow(() -> new ResourceNotFoundException("Fee concern not found: " + concernId));

        Student student = studentRepository.findById(concern.getStudentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student record not found for concern: " + concernId));

        if (!scope.isAdmin() && !AdditionalFeeService.matchesAssignedClass(student.getStudentClass(), scope.assignedClass())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You do not have permission to access Fee Concerns outside your assigned class (" + scope.assignedClass() + ")."
            );
        }
        return new ConcernWithStudent(concern, student);
    }

    private Student resolveAuthenticatedStudent(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || trimToNull(authentication.getName()) == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        if (!hasRole(authentication, "ROLE_STUDENT")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only authenticated students can access this endpoint.");
        }

        String identifier = authentication.getName().trim();
        return studentRepository.findByIdCardNumber(identifier)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Student record not found for ID: " + identifier
                ));
    }

    private AccessScope resolveTeacherOrAdminScope(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || trimToNull(authentication.getName()) == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }

        String username = authentication.getName().trim();
        if (hasRole(authentication, "ROLE_ADMIN") || hasRole(authentication, "ROLE_SUPER_ADMIN")) {
            return AccessScope.admin(username);
        }

        if (!hasRole(authentication, "ROLE_TEACHER")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied.");
        }

        Teacher teacher = teacherService.getTeacherByEmployeeCode(username);
        if (teacher == null || teacher.getClassTeacherFor() == null || teacher.getClassTeacherFor().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only assigned class teachers or administrators can access Fee Concerns."
            );
        }

        return AccessScope.classTeacher(username, teacher.getClassTeacherFor().trim());
    }

    private String validateCategory(String rawCategory) {
        String trimmed = trimToNull(rawCategory);
        if (trimmed == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Concern Category is required.");
        }
        for (String allowed : ALLOWED_CATEGORIES) {
            if (allowed.equalsIgnoreCase(trimmed)) {
                return allowed;
            }
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Concern Category: " + trimmed);
    }

    private String validateStatus(String rawStatus) {
        String trimmed = trimToNull(rawStatus);
        if (trimmed == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status is required.");
        }
        for (String allowed : ALLOWED_STATUSES) {
            if (allowed.equalsIgnoreCase(trimmed)) {
                return allowed;
            }
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Status: " + trimmed);
    }

    private String validateMessage(String rawMessage) {
        String trimmed = trimToNull(rawMessage);
        if (trimmed == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Concern Message is required.");
        }
        if (trimmed.length() > 2000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Concern Message must not exceed 2000 characters.");
        }
        return trimmed;
    }

    private FeeConcernDto toDto(FeeConcern concern, Student student) {
        String fullName = ((student.getFirstName() != null ? student.getFirstName().trim() : "")
                + " "
                + (student.getLastName() != null ? student.getLastName().trim() : "")).trim();

        return new FeeConcernDto(
                concern.getId(),
                student.getId(),
                student.getIdCardNumber(),
                fullName,
                student.getStudentClass() != null ? student.getStudentClass() : "",
                concern.getConcernCategory(),
                concern.getConcernMessage(),
                concern.getCreatedAt(),
                concern.getStatus(),
                concern.getTeacherResponse(),
                concern.getRespondedBy(),
                concern.getRespondedAt(),
                concern.getUpdatedAt()
        );
    }

    private boolean hasRole(Authentication authentication, String role) {
        return authentication.getAuthorities().stream()
                .anyMatch(a -> role.equalsIgnoreCase(a.getAuthority()));
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private record AccessScope(String username, boolean isAdmin, String assignedClass) {
        static AccessScope admin(String username) {
            return new AccessScope(username, true, null);
        }

        static AccessScope classTeacher(String username, String assignedClass) {
            return new AccessScope(username, false, assignedClass);
        }
    }

    private record ConcernWithStudent(FeeConcern concern, Student student) {}
}
