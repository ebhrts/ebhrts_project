package com.school.teacher;

import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Normalizes and matches class and section strings across PostgreSQL tables
 * ({@code teachers.class_teacher_for}, {@code students."class"}, {@code admissions."class"}).
 */
public final class ClassAssignmentMatcher {

    private static final Pattern NUMERIC_CLASS_PATTERN = Pattern.compile(
            "^(?:class\\s*)?(\\d+)(?:st|nd|rd|th)?(?:\\s+class)?(?:\\s*-?\\s*(?:section\\s+)?([a-z]))?$",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern NAMED_CLASS_PATTERN = Pattern.compile(
            "^(nursery|lkg|ukg)(?:\\s+class)?(?:\\s*-?\\s*(?:section\\s+)?([a-z]))?$",
            Pattern.CASE_INSENSITIVE
    );

    private ClassAssignmentMatcher() {
    }

    public record ParsedClass(
            String classKey,
            String className,
            String section,
            int sortOrder
    ) {
        public String displayLabel() {
            if (section != null && !section.isBlank()) {
                return className + " - Section " + section;
            }
            return className;
        }
    }

    public static ParsedClass parse(String rawClass) {
        if (rawClass == null || rawClass.isBlank()) {
            return null;
        }
        String normalized = rawClass.trim().replaceAll("\\s+", " ");

        Matcher numericMatcher = NUMERIC_CLASS_PATTERN.matcher(normalized);
        if (numericMatcher.matches()) {
            int gradeNumber = Integer.parseInt(numericMatcher.group(1));
            String section = normalizeSection(numericMatcher.group(2));
            String className = formatOrdinal(gradeNumber) + " Class";
            return new ParsedClass(String.valueOf(gradeNumber), className, section, gradeNumber);
        }

        Matcher namedMatcher = NAMED_CLASS_PATTERN.matcher(normalized);
        if (namedMatcher.matches()) {
            String rawStage = namedMatcher.group(1);
            String upperStage = rawStage.toUpperCase(Locale.ROOT);
            String displayName = "NURSERY".equals(upperStage) ? "Nursery" : upperStage;
            int sortOrder = switch (upperStage) {
                case "NURSERY" -> -3;
                case "LKG" -> -2;
                case "UKG" -> -1;
                default -> 999;
            };
            String section = normalizeSection(namedMatcher.group(2));
            return new ParsedClass(upperStage, displayName, section, sortOrder);
        }

        return new ParsedClass(normalized.toLowerCase(Locale.ROOT), normalized, null, 1000);
    }

    /**
     * Checks whether a student's class/section value belongs to the teacher's assigned class/section.
     * Supports formats such as "6th", "6th A", "6th Class", "6th Class - A", and "6th Section B"
     * without cross-matching differing explicit sections (e.g. "6th A" vs "6th B").
     */
    public static boolean matchesAssignedClass(String studentClass, String assignedClass) {
        ParsedClass studentParsed = parse(studentClass);
        ParsedClass assignedParsed = parse(assignedClass);
        if (studentParsed == null || assignedParsed == null) {
            return false;
        }
        if (!studentParsed.classKey().equalsIgnoreCase(assignedParsed.classKey())) {
            return false;
        }
        if (studentParsed.section() != null && assignedParsed.section() != null) {
            return studentParsed.section().equalsIgnoreCase(assignedParsed.section());
        }
        return true;
    }

    private static String normalizeSection(String rawSection) {
        if (rawSection == null || rawSection.isBlank()) {
            return null;
        }
        return rawSection.trim().toUpperCase(Locale.ROOT);
    }

    private static String formatOrdinal(int number) {
        int mod100 = number % 100;
        if (mod100 >= 11 && mod100 <= 13) {
            return number + "th";
        }
        return switch (number % 10) {
            case 1 -> number + "st";
            case 2 -> number + "nd";
            case 3 -> number + "rd";
            default -> number + "th";
        };
    }
}
