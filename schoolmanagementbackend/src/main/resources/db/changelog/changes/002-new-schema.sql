--liquibase formatted sql

--changeset school-admin:new-001-create-users
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL CHECK (role IN ('ADMIN', 'TEACHER', 'STUDENT')),
    full_name VARCHAR(150),
    email VARCHAR(150),
    phone VARCHAR(30),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--rollback DROP TABLE IF EXISTS users;

--changeset school-admin:new-002-create-teachers
CREATE TABLE IF NOT EXISTS teachers (
    id BIGSERIAL PRIMARY KEY,
    employee_code VARCHAR(50) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    phone VARCHAR(30),
    qualification VARCHAR(150),
    subjects TEXT,
    class_teacher_for VARCHAR(50),
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--rollback DROP TABLE IF EXISTS teachers;

--changeset school-admin:new-003-create-admissions
CREATE TABLE IF NOT EXISTS admissions (
    id BIGSERIAL PRIMARY KEY,
    application_number VARCHAR(50) NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    father_name VARCHAR(150) NOT NULL,
    mother_name VARCHAR(150) NOT NULL,
    date_of_birth DATE NOT NULL,
    gender VARCHAR(20) NOT NULL,
    id_card_number VARCHAR(50) NOT NULL UNIQUE,
    phone_number VARCHAR(30) NOT NULL,
    address TEXT NOT NULL,
    status VARCHAR(40) NOT NULL DEFAULT 'Pending',
    applied_date DATE NOT NULL DEFAULT CURRENT_DATE
);
--rollback DROP TABLE IF EXISTS admissions;

--changeset school-admin:new-004-create-students
CREATE TABLE IF NOT EXISTS students (
    id BIGSERIAL PRIMARY KEY,
    admission_number VARCHAR(50) NOT NULL UNIQUE,
    roll_number VARCHAR(30),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    date_of_birth DATE,
    gender VARCHAR(20),
    email VARCHAR(150),
    phone VARCHAR(30),
    address TEXT,
    father_name VARCHAR(150),
    mother_name VARCHAR(150),
    parent_phone VARCHAR(30),
    previous_school VARCHAR(200),
    previous_class VARCHAR(50),
    percentage_or_grade VARCHAR(30),
    class_grade VARCHAR(30),
    section VARCHAR(20),
    admission_year VARCHAR(20),
    application_number VARCHAR(50),
    application_status VARCHAR(40),
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    admission_id BIGINT REFERENCES admissions(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--rollback DROP TABLE IF EXISTS students;

--changeset school-admin:new-005-create-notices
CREATE TABLE IF NOT EXISTS notices (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(40) NOT NULL,
    venue VARCHAR(255),
    is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
    published_date VARCHAR(50) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--rollback DROP TABLE IF EXISTS notices;

--changeset school-admin:new-006-create-notice-attachments
CREATE TABLE IF NOT EXISTS notice_attachments (
    id BIGSERIAL PRIMARY KEY,
    notice_id BIGINT NOT NULL REFERENCES notices(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_url TEXT NOT NULL,
    file_size VARCHAR(50)
);
--rollback DROP TABLE IF EXISTS notice_attachments;

--changeset school-admin:new-007-create-attendance
CREATE TABLE IF NOT EXISTS attendance (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    attendance_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('PRESENT', 'ABSENT', 'NOT_MARKED')),
    marked_by BIGINT REFERENCES teachers(id) ON DELETE SET NULL,
    CONSTRAINT uq_attendance_student_date UNIQUE (student_id, attendance_date)
);
--rollback DROP TABLE IF EXISTS attendance;

--changeset school-admin:new-008-create-exams
CREATE TABLE IF NOT EXISTS exams (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    class_name VARCHAR(30) NOT NULL,
    section VARCHAR(20) NOT NULL,
    subject VARCHAR(100) NOT NULL,
    exam_date DATE NOT NULL,
    total_marks INTEGER NOT NULL,
    duration INTEGER NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'UPCOMING' CHECK (status IN ('UPCOMING', 'ONGOING', 'COMPLETED'))
);
--rollback DROP TABLE IF EXISTS exams;

--changeset school-admin:new-009-create-exam-marks
CREATE TABLE IF NOT EXISTS exam_marks (
    id BIGSERIAL PRIMARY KEY,
    exam_id BIGINT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    subject_id BIGINT NOT NULL,
    marks_obtained NUMERIC(6, 2) NOT NULL DEFAULT 0,
    total_marks INTEGER NOT NULL,
    percentage NUMERIC(5, 2),
    grade VARCHAR(10),
    remarks TEXT,
    CONSTRAINT uq_exam_marks_exam_student_subject UNIQUE (exam_id, student_id, subject_id)
);
--rollback DROP TABLE IF EXISTS exam_marks;

--changeset school-admin:new-010-create-student-results
CREATE TABLE IF NOT EXISTS student_results (
    id BIGSERIAL PRIMARY KEY,
    exam_id BIGINT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    total_marks_obtained NUMERIC(8, 2) NOT NULL DEFAULT 0,
    total_max_marks INTEGER NOT NULL,
    percentage NUMERIC(5, 2) NOT NULL DEFAULT 0,
    overall_grade VARCHAR(10),
    result_status VARCHAR(20) NOT NULL CHECK (result_status IN ('PASS', 'FAIL', 'ABSENT')),
    rank INTEGER,
    remarks TEXT,
    CONSTRAINT uq_student_results_exam_student UNIQUE (exam_id, student_id)
);
--rollback DROP TABLE IF EXISTS student_results;

--changeset school-admin:new-011-create-fees
CREATE TABLE IF NOT EXISTS fees (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    academic_year VARCHAR(20) NOT NULL,
    tuition_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
    transport_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
    term_1_paid NUMERIC(12, 2) NOT NULL DEFAULT 0,
    term_2_paid NUMERIC(12, 2) NOT NULL DEFAULT 0,
    term_3_paid NUMERIC(12, 2) NOT NULL DEFAULT 0,
    term_4_paid NUMERIC(12, 2) NOT NULL DEFAULT 0
);
--rollback DROP TABLE IF EXISTS fees;

--changeset school-admin:new-012-create-fee-payments
CREATE TABLE IF NOT EXISTS fee_payments (
    id BIGSERIAL PRIMARY KEY,
    fee_id BIGINT NOT NULL REFERENCES fees(id) ON DELETE CASCADE,
    term_number INTEGER NOT NULL CHECK (term_number BETWEEN 1 AND 4),
    amount NUMERIC(12, 2) NOT NULL,
    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_method VARCHAR(50) NOT NULL
);
--rollback DROP TABLE IF EXISTS fee_payments;

--changeset school-admin:new-013-create-timetable-slots
CREATE TABLE IF NOT EXISTS timetable_slots (
    id BIGSERIAL PRIMARY KEY,
    class_name VARCHAR(30) NOT NULL,
    day_of_week VARCHAR(20) NOT NULL,
    period_number INTEGER NOT NULL,
    subject VARCHAR(100) NOT NULL,
    teacher_name VARCHAR(150),
    substitute_teacher_name VARCHAR(150),
    CONSTRAINT uq_timetable_class_day_period UNIQUE (class_name, day_of_week, period_number)
);
--rollback DROP TABLE IF EXISTS timetable_slots;

--changeset school-admin:new-014-add-target-audience-to-notices
ALTER TABLE notices
ADD COLUMN IF NOT EXISTS target_audience VARCHAR(30) NOT NULL DEFAULT 'BOTH';
--rollback ALTER TABLE notices DROP COLUMN IF EXISTS target_audience;

--changeset school-admin:new-015-add-expiry-date-to-notices
ALTER TABLE notices
ADD COLUMN IF NOT EXISTS expiry_date VARCHAR(50);
--rollback ALTER TABLE notices DROP COLUMN IF EXISTS expiry_date;
