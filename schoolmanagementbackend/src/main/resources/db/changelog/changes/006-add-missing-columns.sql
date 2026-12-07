--liquibase formatted sql

--changeset school-admin:006-add-missing-columns
ALTER TABLE admissions
    ADD COLUMN IF NOT EXISTS student_class VARCHAR(50);

ALTER TABLE teachers
    ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT true;
