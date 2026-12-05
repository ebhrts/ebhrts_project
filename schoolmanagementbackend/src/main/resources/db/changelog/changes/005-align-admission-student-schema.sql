--liquibase formatted sql

--changeset school-admin:005-add-class-and-status-to-admissions
ALTER TABLE admissions
    ADD COLUMN IF NOT EXISTS "class" VARCHAR(50),
    ADD COLUMN IF NOT EXISTS status VARCHAR(40) NOT NULL DEFAULT 'Pending';
--rollback ALTER TABLE admissions DROP COLUMN IF EXISTS status, DROP COLUMN IF EXISTS "class";

--changeset school-admin:005-align-students-with-admissions splitStatements:false
ALTER TABLE students
    DROP COLUMN IF EXISTS admission_number,
    DROP COLUMN IF EXISTS phone,
    DROP COLUMN IF EXISTS user_id,
    DROP COLUMN IF EXISTS created_at;

ALTER TABLE students
    ADD COLUMN IF NOT EXISTS phone_number VARCHAR(30),
    ADD COLUMN IF NOT EXISTS password VARCHAR(255),
    ADD COLUMN IF NOT EXISTS "class" VARCHAR(50);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'uq_students_admission_id'
          AND conrelid = 'students'::regclass
    ) THEN
        ALTER TABLE students
            ADD CONSTRAINT uq_students_admission_id UNIQUE (admission_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'uq_students_id_card_number'
          AND conrelid = 'students'::regclass
    ) THEN
        ALTER TABLE students
            ADD CONSTRAINT uq_students_id_card_number UNIQUE (id_card_number);
    END IF;
END $$;
--rollback ALTER TABLE students DROP CONSTRAINT IF EXISTS uq_students_id_card_number, DROP CONSTRAINT IF EXISTS uq_students_admission_id, DROP COLUMN IF EXISTS "class", DROP COLUMN IF EXISTS password, DROP COLUMN IF EXISTS phone_number, ADD COLUMN IF NOT EXISTS admission_number VARCHAR(50), ADD COLUMN IF NOT EXISTS phone VARCHAR(30), ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id) ON DELETE SET NULL, ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;
