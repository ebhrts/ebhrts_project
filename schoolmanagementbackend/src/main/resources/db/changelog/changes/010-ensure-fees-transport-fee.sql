--liquibase formatted sql

--changeset school-admin:010-ensure-fees-transport-fee
ALTER TABLE fees
    ADD COLUMN IF NOT EXISTS transport_fee NUMERIC(12, 2) NOT NULL DEFAULT 0;

UPDATE fees
SET transport_fee = 0
WHERE transport_fee IS NULL;
--rollback SELECT 1;
