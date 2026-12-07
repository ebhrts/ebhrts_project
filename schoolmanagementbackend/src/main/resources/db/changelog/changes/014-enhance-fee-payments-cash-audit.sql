--liquibase formatted sql

--changeset school-admin:014-enhance-fee-payments-cash-audit
ALTER TABLE fee_payments
    ADD COLUMN IF NOT EXISTS recorded_by VARCHAR(120),
    ADD COLUMN IF NOT EXISTS request_id VARCHAR(100),
    ADD COLUMN IF NOT EXISTS payment_status VARCHAR(30) DEFAULT 'Success';
--rollback ALTER TABLE fee_payments DROP COLUMN IF EXISTS payment_status, DROP COLUMN IF EXISTS request_id, DROP COLUMN IF EXISTS recorded_by;

--changeset school-admin:014-fee-payments-request-idx
CREATE INDEX IF NOT EXISTS idx_fee_payments_request_id
    ON fee_payments (request_id);
--rollback DROP INDEX IF EXISTS idx_fee_payments_request_id;
