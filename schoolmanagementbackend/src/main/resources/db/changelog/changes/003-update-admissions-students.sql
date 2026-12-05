--liquibase formatted sql

--changeset school-admin:003-update-admissions-match-form
ALTER TABLE admissions
    DROP COLUMN IF EXISTS application_number,
    DROP COLUMN IF EXISTS status,
    DROP COLUMN IF EXISTS applied_date;

--changeset school-admin:003-update-students-match-admission-form
ALTER TABLE students
    ADD COLUMN IF NOT EXISTS id_card_number VARCHAR(50);

ALTER TABLE students
    DROP COLUMN IF EXISTS roll_number,
    DROP COLUMN IF EXISTS email,
    DROP COLUMN IF EXISTS parent_phone,
    DROP COLUMN IF EXISTS previous_school,
    DROP COLUMN IF EXISTS previous_class,
    DROP COLUMN IF EXISTS percentage_or_grade,
    DROP COLUMN IF EXISTS class_grade,
    DROP COLUMN IF EXISTS section,
    DROP COLUMN IF EXISTS admission_year,
    DROP COLUMN IF EXISTS application_number,
    DROP COLUMN IF EXISTS application_status;
