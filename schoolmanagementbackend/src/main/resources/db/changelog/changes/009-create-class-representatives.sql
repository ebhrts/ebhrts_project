--liquibase formatted sql

--changeset school-admin:009-create-class-representatives
CREATE TABLE IF NOT EXISTS class_representatives (
    id BIGSERIAL PRIMARY KEY,
    class_name VARCHAR(50) NOT NULL,
    role_type VARCHAR(50) NOT NULL CHECK (
        role_type IN (
            'CLASS_MONITOR',
            'ENVIRONMENTAL_CLEANING_MANAGER',
            'SOCIAL_ACTIVITIES_MANAGER'
        )
    ),
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    assigned_by_teacher_id BIGINT REFERENCES teachers(id) ON DELETE SET NULL,
    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_class_rep_class_role UNIQUE (class_name, role_type),
    CONSTRAINT uq_class_rep_class_student UNIQUE (class_name, student_id)
);
--rollback DROP TABLE IF EXISTS class_representatives;
