package com.school.student;

import com.school.admission.Admission;
import com.school.admission.AdmissionRepository;
import com.school.auth.User;
import com.school.auth.UserRepository;
import com.school.common.exception.ResourceNotFoundException;
import com.school.student.dto.ChangePasswordRequest;
import com.school.student.dto.StudentProfileDto;
import com.school.student.dto.UpdateStudentProfileRequest;
import com.school.teacher.ClassRepresentative;
import com.school.teacher.ClassRepresentativeRepository;
import com.school.teacher.RepresentativeRole;
import com.school.teacher.Teacher;
import com.school.teacher.TeacherRepository;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StudentService {

    private static final ZoneId INDIA_ZONE = ZoneId.of("Asia/Kolkata");
    private static final Pattern CLASS_PATTERN =
            Pattern.compile("^(?:class\\s*)?(\\d+)(?:st|nd|rd|th)?(?:\\s*-?\\s*([a-z]))?$", Pattern.CASE_INSENSITIVE);
    private static final Pattern PHONE_PATTERN = Pattern.compile("^[+]?[0-9\\s-]{10,20}$");

    private final StudentRepository studentRepository;
    private final AdmissionRepository admissionRepository;
    private final UserRepository userRepository;
    private final TeacherRepository teacherRepository;
    private final ClassRepresentativeRepository classRepresentativeRepository;
    private final PasswordEncoder passwordEncoder;

    public StudentService(
            StudentRepository studentRepository,
            AdmissionRepository admissionRepository,
            UserRepository userRepository,
            TeacherRepository teacherRepository,
            ClassRepresentativeRepository classRepresentativeRepository,
            PasswordEncoder passwordEncoder) {
        this.studentRepository = studentRepository;
        this.admissionRepository = admissionRepository;
        this.userRepository = userRepository;
        this.teacherRepository = teacherRepository;
        this.classRepresentativeRepository = classRepresentativeRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public StudentProfileDto getCurrentStudentProfile(String username) {
        if (username == null || username.isBlank()) {
            throw new ResourceNotFoundException("Authenticated student username not found");
        }

        String identifier = username.trim();
        Student student = studentRepository.findByIdCardNumber(identifier)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Student record not found for ID: " + identifier + ". Please ensure the admission is approved."
                ));

        return fromStudent(student);
    }

    @Transactional
    public StudentProfileDto updateCurrentStudentProfile(String username, UpdateStudentProfileRequest request) {
        if (username == null || username.isBlank()) {
            throw new ResourceNotFoundException("Authenticated student username not found");
        }
        if (request == null) {
            throw new IllegalArgumentException("Profile update request body is required.");
        }
        if (request.getExtraFields() != null && !request.getExtraFields().isEmpty()) {
            throw new IllegalArgumentException(
                    "Restricted or unsupported fields cannot be modified: " + String.join(", ", request.getExtraFields())
            );
        }

        String identifier = username.trim();
        Student student = studentRepository.findByIdCardNumber(identifier)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Student record not found for ID: " + identifier + ". Please ensure the admission is approved."
                ));

        String firstName = requireNonBlank(request.getFirstName(), "First name is required.");
        String lastName = requireNonBlank(request.getLastName(), "Last name is required.");
        String phone = validatePhone(request.getPhone());
        String father = requireNonBlank(request.getFather(), "Father's name is required.");
        String mother = requireNonBlank(request.getMother(), "Mother's name is required.");
        LocalDate dob = validateDob(request.getDob());
        String gender = validateGender(request.getGender());
        String address = requireNonBlank(request.getAddress(), "Address is required.");

        student.setFirstName(firstName);
        student.setLastName(lastName);
        student.setPhoneNumber(phone);
        student.setFatherName(father);
        student.setMotherName(mother);
        student.setDateOfBirth(dob);
        student.setGender(gender);
        student.setAddress(address);

        Student savedStudent = studentRepository.save(student);

        userRepository.findByUsername(identifier).ifPresent(user -> {
            if ("STUDENT".equalsIgnoreCase(user.getRole())) {
                user.setFullName((firstName + " " + lastName).trim());
                user.setPhone(phone);
                userRepository.save(user);
            }
        });

        return fromStudent(savedStudent);
    }

    @Transactional
    public void changePassword(String username, ChangePasswordRequest request) {
        if (username == null || username.isBlank()) {
            throw new ResourceNotFoundException("Authenticated student username not found");
        }

        if (request == null
                || request.getCurrentPassword() == null || request.getCurrentPassword().isBlank()
                || request.getNewPassword() == null || request.getNewPassword().isBlank()
                || request.getConfirmPassword() == null || request.getConfirmPassword().isBlank()) {
            throw new IllegalArgumentException("All password fields are required.");
        }

        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new IllegalArgumentException("New password and re-entered password do not match.");
        }

        String identifier = username.trim();
        Optional<User> userOpt = userRepository.findByUsername(identifier);
        if (userOpt.isPresent() && !"STUDENT".equalsIgnoreCase(userOpt.get().getRole())) {
            throw new ResourceNotFoundException("Student account not found for: " + identifier);
        }

        Optional<Student> studentOpt = studentRepository.findByIdCardNumber(identifier);
        Optional<Admission> admissionOpt = studentOpt
                .map(Student::getAdmission)
                .or(() -> findAdmissionByIdCardNumber(identifier));

        if (userOpt.isEmpty() && studentOpt.isEmpty() && admissionOpt.isEmpty()) {
            throw new ResourceNotFoundException("Student record not found for: " + identifier);
        }

        boolean currentPasswordMatches;
        if (userOpt.isPresent()) {
            currentPasswordMatches = passwordEncoder.matches(
                    request.getCurrentPassword(),
                    userOpt.get().getPasswordHash()
            );
        } else if (studentOpt.isPresent()) {
            currentPasswordMatches = Objects.equals(
                    request.getCurrentPassword(),
                    studentOpt.get().getPassword()
            );
        } else {
            currentPasswordMatches = Objects.equals(
                    request.getCurrentPassword(),
                    admissionOpt.get().getPassword()
            );
        }

        if (!currentPasswordMatches) {
            throw new IllegalArgumentException("Current password is incorrect.");
        }

        if (studentOpt.isPresent()) {
            Student student = studentOpt.get();
            student.setPassword(request.getNewPassword());
            studentRepository.save(student);
        }

        if (admissionOpt.isPresent()) {
            Admission admission = admissionOpt.get();
            admission.setPassword(request.getNewPassword());
            admissionRepository.save(admission);
        }

        if (userOpt.isPresent()) {
            User user = userOpt.get();
            user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
            userRepository.save(user);
        }
    }

    private Optional<Admission> findAdmissionByIdCardNumber(String identifier) {
        return admissionRepository.findAll().stream()
                .filter(admission -> admission.getIdCardNumber() != null
                        && admission.getIdCardNumber().trim().equals(identifier))
                .findFirst();
    }

    private StudentProfileDto fromStudent(Student student) {
        StudentProfileDto dto = new StudentProfileDto();
        dto.setId(student.getId());
        dto.setAdmissionId(student.getAdmission() != null ? student.getAdmission().getId() : null);
        dto.setFirstName(nullSafe(student.getFirstName()));
        dto.setLastName(nullSafe(student.getLastName()));
        dto.setDob(student.getDateOfBirth() != null ? student.getDateOfBirth().toString() : "");
        dto.setGender(nullSafe(student.getGender()));
        dto.setFather(nullSafe(student.getFatherName()));
        dto.setMother(nullSafe(student.getMotherName()));
        dto.setPhone(nullSafe(student.getPhoneNumber()));
        dto.setAddress(nullSafe(student.getAddress()));
        dto.setIdNumber(nullSafe(student.getIdCardNumber()));
        dto.setStudentClass(nullSafe(student.getStudentClass()));
        dto.setClassTeacherName(resolveClassTeacherName(student.getStudentClass()));
        dto.setRepresentativeRole(resolveRepresentativeRole(student));
        return dto;
    }

    private String resolveRepresentativeRole(Student student) {
        if (student.getId() == null) {
            return "";
        }
        List<ClassRepresentative> rows = classRepresentativeRepository.findByStudentIdOrderByIdDesc(student.getId());
        if (rows == null || rows.isEmpty()) {
            return "";
        }
        ClassRepresentative matched = rows.stream()
                .filter(row -> row.getRoleType() != null && !row.getRoleType().isBlank())
                .filter(row -> student.getStudentClass() != null
                        && row.getClassName() != null
                        && matchesAssignedClass(student.getStudentClass(), row.getClassName()))
                .findFirst()
                .orElseGet(() -> rows.stream()
                        .filter(row -> row.getRoleType() != null && !row.getRoleType().isBlank())
                        .findFirst()
                        .orElse(null));

        if (matched == null) {
            return "";
        }
        return formatRepresentativeRole(matched.getRoleType());
    }

    private static String formatRepresentativeRole(String rawRole) {
        if (rawRole == null || rawRole.isBlank()) {
            return "";
        }
        String trimmed = rawRole.trim();
        try {
            return RepresentativeRole.fromValue(trimmed).getLabel();
        } catch (IllegalArgumentException ignored) {
            if ("CR".equalsIgnoreCase(trimmed)
                    || "CLASS_REPRESENTATIVE".equalsIgnoreCase(trimmed)
                    || "CLASS REPRESENTATIVE".equalsIgnoreCase(trimmed)) {
                return "Class Representative";
            }
            if (trimmed.contains("_")) {
                String[] parts = trimmed.split("[_\\s]+");
                StringBuilder formatted = new StringBuilder();
                for (String part : parts) {
                    if (part.isBlank()) continue;
                    if (formatted.length() > 0) formatted.append(' ');
                    if ("CR".equalsIgnoreCase(part)) {
                        formatted.append("CR");
                    } else {
                        formatted.append(Character.toUpperCase(part.charAt(0)))
                                .append(part.substring(1).toLowerCase());
                    }
                }
                return formatted.toString();
            }
            return trimmed;
        }
    }

    private String resolveClassTeacherName(String studentClass) {
        if (studentClass == null || studentClass.isBlank()) {
            return "Not Assigned";
        }
        List<Teacher> activeTeachers = teacherRepository.findByActiveTrueOrderByIdAsc();
        if (activeTeachers == null || activeTeachers.isEmpty()) {
            return "Not Assigned";
        }
        return activeTeachers.stream()
                .filter(teacher -> teacher.getClassTeacherFor() != null
                        && matchesAssignedClass(studentClass, teacher.getClassTeacherFor())
                        && teacher.getFullName() != null
                        && !teacher.getFullName().isBlank())
                .map(teacher -> teacher.getFullName().trim())
                .findFirst()
                .orElse("Not Assigned");
    }

    private boolean matchesAssignedClass(String studentClass, String assignedClass) {
        if (studentClass == null || studentClass.isBlank() || assignedClass == null || assignedClass.isBlank()) {
            return false;
        }
        String normStudent = studentClass.trim().replaceAll("\\s+", " ");
        String normAssigned = assignedClass.trim().replaceAll("\\s+", " ");

        Matcher studentMatcher = CLASS_PATTERN.matcher(normStudent);
        Matcher assignedMatcher = CLASS_PATTERN.matcher(normAssigned);
        if (studentMatcher.matches() && assignedMatcher.matches()) {
            String studentGrade = studentMatcher.group(1);
            String assignedGrade = assignedMatcher.group(1);
            if (!studentGrade.equals(assignedGrade)) {
                return false;
            }
            String studentSection = studentMatcher.group(2);
            String assignedSection = assignedMatcher.group(2);
            if (studentSection != null && assignedSection != null) {
                return studentSection.equalsIgnoreCase(assignedSection);
            }
            return true;
        }

        return normStudent.equalsIgnoreCase(normAssigned);
    }

    private static String requireNonBlank(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(message);
        }
        return value.trim();
    }

    private static String validatePhone(String rawPhone) {
        String phone = requireNonBlank(rawPhone, "Phone number is required.");
        if (!PHONE_PATTERN.matcher(phone).matches()) {
            throw new IllegalArgumentException("Please enter a valid phone number (10 to 15 digits).");
        }
        int digitCount = phone.replaceAll("\\D", "").length();
        if (digitCount < 10 || digitCount > 15) {
            throw new IllegalArgumentException("Phone number must contain between 10 and 15 digits.");
        }
        return phone;
    }

    private static LocalDate validateDob(String rawDob) {
        String dobText = requireNonBlank(rawDob, "Date of birth is required.");
        LocalDate parsed;
        try {
            parsed = LocalDate.parse(dobText);
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("Date of birth must be a valid date in YYYY-MM-DD format.");
        }
        if (parsed.isAfter(LocalDate.now(INDIA_ZONE))) {
            throw new IllegalArgumentException("Date of birth cannot be in the future.");
        }
        if (parsed.isBefore(LocalDate.of(1950, 1, 1))) {
            throw new IllegalArgumentException("Date of birth must be after 1950-01-01.");
        }
        return parsed;
    }

    private static String validateGender(String rawGender) {
        String gender = requireNonBlank(rawGender, "Gender is required.");
        if ("male".equalsIgnoreCase(gender)) {
            return "Male";
        }
        if ("female".equalsIgnoreCase(gender)) {
            return "Female";
        }
        if ("other".equalsIgnoreCase(gender)) {
            return "Other";
        }
        throw new IllegalArgumentException("Gender must be Male, Female, or Other.");
    }

    private static String nullSafe(String value) {
        return value != null ? value : "";
    }
}
