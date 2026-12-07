--liquibase formatted sql

--changeset school-admin:011-create-additional-fees
CREATE TABLE IF NOT EXISTS additional_fees (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    fee_category VARCHAR(60) NOT NULL CHECK (
        fee_category IN (
            'Sports Fee',
            'Computer Fee',
            'Event Fee',
            'Examination Fee',
            'Laboratory Fee',
            'Other Fee'
        )
    ),
    fee_name VARCHAR(150) NOT NULL,
    total_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
    paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    due_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    payment_status VARCHAR(30) NOT NULL DEFAULT 'Not Paid' CHECK (
        payment_status IN ('Fully Paid', 'Not Paid')
    ),
    due_date DATE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--rollback DROP TABLE IF EXISTS additional_fees;

--changeset school-admin:011-create-additional-fees-unique-index
CREATE UNIQUE INDEX IF NOT EXISTS uq_additional_fees_student_cat_name
    ON additional_fees (student_id, LOWER(TRIM(fee_category)), LOWER(TRIM(fee_name)));
--rollback DROP INDEX IF EXISTS uq_additional_fees_student_cat_name;

--changeset school-admin:011-create-additional-fee-payments
CREATE TABLE IF NOT EXISTS additional_fee_payments (
    id BIGSERIAL PRIMARY KEY,
    additional_fee_id BIGINT NOT NULL REFERENCES additional_fees(id) ON DELETE CASCADE,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    payment_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    payment_mode VARCHAR(50) NOT NULL DEFAULT 'Recorded',
    transaction_reference VARCHAR(100) NOT NULL,
    recorded_by VARCHAR(120)
);
--rollback DROP TABLE IF EXISTS additional_fee_payments;
