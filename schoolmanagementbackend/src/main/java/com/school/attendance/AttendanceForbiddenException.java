package com.school.attendance;

public class AttendanceForbiddenException extends RuntimeException {
    public AttendanceForbiddenException(String message) {
        super(message);
    }
}
