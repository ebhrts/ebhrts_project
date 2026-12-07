--liquibase formatted sql

--changeset school-admin:009-attendance-concerns-and-audit splitStatements:false
CREATE TABLE IF NOT EXISTS attendance_concerns (
    id BIGSERIAL PRIMARY KEY,
    concern_ref VARCHAR(40) NOT NULL UNIQUE,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    teacher_id BIGINT REFERENCES teachers(id) ON DELETE SET NULL,
    attendance_id BIGINT NOT NULL REFERENCES attendance(id) ON DELETE CASCADE,
    attendance_date DATE NOT NULL,
    recorded_status VARCHAR(20) NOT NULL,
    description TEXT NOT NULL,
    concern_status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
        CHECK (concern_status IN ('PENDING', 'UNDER_REVIEW', 'RESOLVED', 'REJECTED')),
    teacher_response TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_attendance_concerns_student ON attendance_concerns(student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_concerns_teacher ON attendance_concerns(teacher_id);
CREATE INDEX IF NOT EXISTS idx_attendance_concerns_status ON attendance_concerns(concern_status);
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_attendance_concern
    ON attendance_concerns(student_id, attendance_id)
    WHERE concern_status IN ('PENDING', 'UNDER_REVIEW');

CREATE TABLE IF NOT EXISTS attendance_correction_audit (
    id BIGSERIAL PRIMARY KEY,
    attendance_id BIGINT NOT NULL REFERENCES attendance(id) ON DELETE CASCADE,
    concern_id BIGINT REFERENCES attendance_concerns(id) ON DELETE SET NULL,
    previous_status VARCHAR(20) NOT NULL,
    updated_status VARCHAR(20) NOT NULL,
    updated_by_teacher_id BIGINT NOT NULL REFERENCES teachers(id) ON DELETE RESTRICT,
    correction_reason TEXT NOT NULL,
    corrected_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_attendance_correction_audit_attendance
    ON attendance_correction_audit(attendance_id);
--rollback DROP TABLE IF EXISTS attendance_correction_audit; DROP TABLE IF EXISTS attendance_concerns;
