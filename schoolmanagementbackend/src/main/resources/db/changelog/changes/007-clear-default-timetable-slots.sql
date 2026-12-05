--liquibase formatted sql

--changeset school-admin:006-clear-default-timetable-slots
DELETE FROM timetable_slots
WHERE teacher_name IN ('Priya', 'Ramesh', 'Kumar', 'Ravi', 'Suresh', 'Lakshmi', 'Sports Teacher')
  AND teacher_name NOT IN (SELECT full_name FROM teachers);
--rollback SELECT 1;

