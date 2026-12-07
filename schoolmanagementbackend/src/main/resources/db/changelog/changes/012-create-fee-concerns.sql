--liquibase formatted sql

--changeset school-admin:012-create-fee-concerns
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
);
--rollback DROP TABLE IF EXISTS fee_concerns;

--changeset school-admin:012-create-fee-concerns-student-idx
CREATE INDEX IF NOT EXISTS idx_fee_concerns_student_created
    ON fee_concerns (student_id, created_at DESC);
--rollback DROP INDEX IF EXISTS idx_fee_concerns_student_created;
