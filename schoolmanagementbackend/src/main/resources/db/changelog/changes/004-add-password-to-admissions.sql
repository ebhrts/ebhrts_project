--liquibase formatted sql

--changeset school-admin:004-add-password-to-admissions
ALTER TABLE admissions
    ADD COLUMN IF NOT EXISTS password VARCHAR(255);
