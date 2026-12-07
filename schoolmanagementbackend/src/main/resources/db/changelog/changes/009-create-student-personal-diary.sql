--liquibase formatted sql

--changeset school-admin:009-create-student-personal-diary
CREATE TABLE IF NOT EXISTS student_personal_diary (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    diary_date DATE NOT NULL,
    day_name VARCHAR(20) NOT NULL,
    diary_content TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_student_diary_student_date UNIQUE (student_id, diary_date)
);

CREATE INDEX IF NOT EXISTS idx_student_diary_student_date
    ON student_personal_diary (student_id, diary_date);

CREATE INDEX IF NOT EXISTS idx_student_diary_date
    ON student_personal_diary (diary_date);
--rollback DROP TABLE IF EXISTS student_personal_diary;
