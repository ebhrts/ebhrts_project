--liquibase formatted sql

--changeset school-admin:006-add-active-to-teachers
ALTER TABLE teachers
    ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT TRUE;
--rollback ALTER TABLE teachers DROP COLUMN IF EXISTS active;
