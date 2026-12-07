package com.school.teacher;

import java.util.Arrays;

/**
 * Class-level student representative roles assigned by a class teacher.
 */
public enum RepresentativeRole {
    CLASS_MONITOR("Class Monitor"),
    ENVIRONMENTAL_CLEANING_MANAGER("Environmental Cleaning Manager"),
    SOCIAL_ACTIVITIES_MANAGER("Social Activities Manager");

    private final String label;

    RepresentativeRole(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }

    public static RepresentativeRole fromValue(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Representative role is required");
        }
        String normalized = raw.trim();
        return Arrays.stream(values())
                .filter(role -> role.name().equalsIgnoreCase(normalized)
                        || role.label.equalsIgnoreCase(normalized))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException(
                        "Invalid representative role: " + raw));
    }
}
