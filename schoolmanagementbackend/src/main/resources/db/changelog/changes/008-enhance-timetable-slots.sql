--liquibase formatted sql

--changeset school-admin:008-enhance-timetable-slots splitStatements:false
ALTER TABLE timetable_slots
    ADD COLUMN IF NOT EXISTS start_time TIME,
    ADD COLUMN IF NOT EXISTS end_time TIME,
    ADD COLUMN IF NOT EXISTS teacher_id BIGINT REFERENCES teachers(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS academic_year VARCHAR(20) NOT NULL DEFAULT '2026-2027';

UPDATE timetable_slots
SET start_time = CASE period_number
        WHEN 1 THEN TIME '09:00:00'
        WHEN 2 THEN TIME '09:45:00'
        WHEN 3 THEN TIME '10:30:00'
        WHEN 4 THEN TIME '11:30:00'
        WHEN 5 THEN TIME '12:15:00'
        WHEN 6 THEN TIME '13:45:00'
        WHEN 7 THEN TIME '14:30:00'
    END,
    end_time = CASE period_number
        WHEN 1 THEN TIME '09:45:00'
        WHEN 2 THEN TIME '10:30:00'
        WHEN 3 THEN TIME '11:15:00'
        WHEN 4 THEN TIME '12:15:00'
        WHEN 5 THEN TIME '13:00:00'
        WHEN 6 THEN TIME '14:30:00'
        WHEN 7 THEN TIME '15:15:00'
    END
WHERE start_time IS NULL OR end_time IS NULL;

UPDATE timetable_slots ts
SET teacher_id = t.id
FROM teachers t
WHERE ts.teacher_id IS NULL
  AND ts.teacher_name IS NOT NULL
  AND LOWER(TRIM(t.full_name)) = LOWER(TRIM(ts.teacher_name))
  AND t.active = TRUE;
--rollback ALTER TABLE timetable_slots DROP COLUMN IF EXISTS academic_year, DROP COLUMN IF EXISTS teacher_id, DROP COLUMN IF EXISTS end_time, DROP COLUMN IF EXISTS start_time;
