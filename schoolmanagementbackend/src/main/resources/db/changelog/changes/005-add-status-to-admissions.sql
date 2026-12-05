--liquibase formatted sql

--changeset school-admin:005-add-status-to-admissions
ALTER TABLE admissions
    ADD COLUMN IF NOT EXISTS status VARCHAR(40) NOT NULL DEFAULT 'Pending';
