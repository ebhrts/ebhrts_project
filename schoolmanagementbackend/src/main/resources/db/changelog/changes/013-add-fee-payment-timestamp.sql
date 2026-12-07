--liquibase formatted sql

--changeset school-admin:013-add-fee-payment-timestamp
ALTER TABLE fee_payments
    ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP;
--rollback ALTER TABLE fee_payments DROP COLUMN IF EXISTS paid_at;
