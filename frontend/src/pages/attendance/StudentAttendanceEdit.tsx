
import { useState } from "react";
import type {
  Attendance,
  AttendanceFilter,
  AttendanceStatus,
  SchoolClass,
} from "../../types/attendance";
import { saveAttendanceApi } from "../../services/attendanceService";
import "./attendance.css";

const classes: SchoolClass[] = [6, 7, 8, 9, 10];

function AttendanceManagement() {
  const [students, setStudents] = useState<Attendance[]>([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );

  const [absentRollNumbers, setAbsentRollNumbers] = useState("");
  const [attendanceFilter, setAttendanceFilter] =
    useState<AttendanceFilter>("ALL");

  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const [reportMonth, setReportMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );

  const [reportClass, setReportClass] = useState("");

  // SUMMARY COUNTS
  const presentCount = students.filter(
    (student) => student.status === "PRESENT"
  ).length;

  const absentCount = students.filter(
    (student) => student.status === "ABSENT"
  ).length;

  const lowAttendanceStudents = students.filter(
    (student) => student.attendancePercentage < 75
  );

  // FILTER STUDENTS
  const filteredStudents = students.filter((student) => {
    if (attendanceFilter === "ALL") return true;
    return student.status === attendanceFilter;
  });

  // CHANGE CLASS
  const handleClassChange = (value: string) => {
    setSelectedClass(value);
    setStudents([]);
    setAbsentRollNumbers("");
    setAttendanceFilter("ALL");
    setSaved(false);
  };

  // UPDATE INDIVIDUAL STATUS
  const updateStatus = (id: number, status: AttendanceStatus) => {
    setStudents((previous) =>
      previous.map((student) =>
        student.id === id ? { ...student, status } : student
      )
    );

    setSaved(false);
  };

  // APPLY ABSENT ROLL NUMBERS
  const applyAbsentRollNumbers = (value: string) => {
    setAbsentRollNumbers(value);

    const absentNumbers = value
      .split(",")
      .map((number) => number.trim())
      .filter(Boolean);

    setStudents((previous) =>
      previous.map((student) => {
        if (absentNumbers.includes(student.rollNo)) {
          return { ...student, status: "ABSENT" };
        }

        if (student.status === "ABSENT") {
          return { ...student, status: "NOT_MARKED" };
        }

        return student;
      })
    );

    setSaved(false);
  };

  // MARK ALL PRESENT
  const markAllPresent = () => {
    setStudents((previous) =>
      previous.map((student) => ({
        ...student,
        status: "PRESENT",
      }))
    );

    setAbsentRollNumbers("");
    setSaved(false);
  };

  // SAVE ATTENDANCE TO SPRING BOOT
  const saveAttendance = async () => {
    if (!selectedClass) {
      alert("Please select a class.");
      return;
    }

    if (!selectedDate) {
      alert("Please select an attendance date.");
      return;
    }

    if (students.length === 0) {
      alert("No students available for the selected class.");
      return;
    }

    if (saving) return;

    const absentNumbers = absentRollNumbers
      .split(",")
      .map((number) => number.trim())
      .filter(Boolean);

    const updatedStudents = students.map((student) => {
      if (absentNumbers.includes(student.rollNo)) {
        return {
          ...student,
          status: "ABSENT" as AttendanceStatus,
        };
      }

      if (student.status === "NOT_MARKED") {
        return {
          ...student,
          status: "PRESENT" as AttendanceStatus,
        };
      }

      return student;
    });

    try {
      setSaving(true);

      const request = {
        attendanceDate: selectedDate,
        markedBy: null,
        records: updatedStudents.map((student) => ({
          studentId: student.studentId,
          status:
            student.status === "ABSENT"
              ? ("ABSENT" as const)
              : ("PRESENT" as const),
        })),
      };

      await saveAttendanceApi(request);

      setStudents(updatedStudents);
      setSaved(true);

      alert("Attendance saved successfully!");
    } catch (error) {
      console.error("Attendance save error:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Unable to save attendance. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="teacher-attendance-page">

      {/* PAGE HEADER */}
      <header className="teacher-attendance-header">
        <div>
          <h1>Attendance Management</h1>
          <p>Track, manage and monitor student attendance.</p>
        </div>

        <div className="teacher-attendance-date">
          {new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </div>
      </header>

      {/* SUMMARY CARDS */}
      <section className="teacher-attendance-summary">

        <div className="teacher-summary-card">
          <div className="teacher-summary-icon blue-icon">♙</div>
          <div>
            <span>Total Students</span>
            <h2>{students.length}</h2>
          </div>
        </div>

        <div className="teacher-summary-card">
          <div className="teacher-summary-icon green-icon">✓</div>
          <div>
            <span>Present</span>
            <h2>{presentCount}</h2>
          </div>
        </div>

        <div className="teacher-summary-card">
          <div className="teacher-summary-icon red-icon">✕</div>
          <div>
            <span>Absent</span>
            <h2>{absentCount}</h2>
          </div>
        </div>

        <div className="teacher-summary-card">
          <div className="teacher-summary-icon orange-icon">!</div>
          <div>
            <span>Low Attendance</span>
            <h2>{lowAttendanceStudents.length}</h2>
          </div>
        </div>

      </section>

      {/* DAILY ATTENDANCE */}
      <section className="teacher-attendance-panel">

        <div className="teacher-panel-heading">
          <h2>Daily Attendance</h2>
          <p>Select class and date to manage attendance.</p>
        </div>

        {/* DATE AND CLASS FILTERS */}
        <div className="teacher-attendance-filters">

          <div className="teacher-filter-group">
            <label htmlFor="attendance-date">
              Attendance Date
            </label>

            <input
              id="attendance-date"
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setSaved(false);
              }}
            />
          </div>

          <div className="teacher-filter-group">
            <label htmlFor="attendance-class">
              Class
            </label>

            <select
              id="attendance-class"
              value={selectedClass}
              onChange={(e) => handleClassChange(e.target.value)}
            >
              <option value="">Select Class</option>

              {classes.map((cls) => (
                <option key={cls} value={`Class ${cls}`}>
                  Class {cls}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="teacher-mark-all-btn"
            onClick={markAllPresent}
            disabled={!selectedClass || students.length === 0}
          >
            ✓ Mark All Present
          </button>

        </div>

        {/* ABSENT ROLL NUMBERS */}
        {selectedClass && (
          <div className="teacher-absent-input-panel">

            <label htmlFor="absent-roll-numbers">
              Absent Roll Numbers
            </label>

            <input
              id="absent-roll-numbers"
              type="text"
              value={absentRollNumbers}
              onChange={(e) =>
                applyAbsentRollNumbers(e.target.value)
              }
              placeholder="Enter roll numbers separated by commas (e.g. 12, 15, 20)"
            />

            <p>
              Enter absent roll numbers. Unmarked students will
              automatically be marked Present when you save.
            </p>

          </div>
        )}

        {/* STATUS FILTERS */}
        <div className="teacher-attendance-filter-buttons">

          {(["ALL", "PRESENT", "ABSENT"] as AttendanceFilter[]).map(
            (filter) => (
              <button
                type="button"
                key={filter}
                className={
                  attendanceFilter === filter ? "active-filter" : ""
                }
                onClick={() => setAttendanceFilter(filter)}
              >
                {filter === "ALL"
                  ? "All"
                  : filter === "PRESENT"
                    ? "Present"
                    : "Absent"}
              </button>
            )
          )}

        </div>

        {/* STUDENT ATTENDANCE TABLE */}
        <div className="teacher-attendance-table-wrapper">

          <table className="teacher-attendance-table">

            <thead>
              <tr>
                <th>Roll No.</th>
                <th>Student Name</th>
                <th>Class</th>
                <th>Attendance %</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>

              {students.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="teacher-empty-state">
                      <div className="teacher-empty-icon">♙</div>

                      <h3>
                        {selectedClass
                          ? "No students available"
                          : "Select Class"}
                      </h3>

                      <p>
                        {selectedClass
                          ? "Student records will appear here after connecting the student list API."
                          : "Select a class from 6 to 10 to view students."}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="teacher-empty-state">
                      <h3>No matching students</h3>
                      <p>
                        No students found for this attendance filter.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr key={student.id}>

                    <td>{student.rollNo}</td>

                    <td>{student.studentName}</td>

                    <td>Class {student.className}</td>

                    <td>
                      <span
                        className={
                          student.attendancePercentage < 75
                            ? "percentage-low"
                            : "percentage-normal"
                        }
                      >
                        {student.attendancePercentage}%
                      </span>
                    </td>

                    <td>
                      <select
                        value={student.status}
                        onChange={(e) =>
                          updateStatus(
                            student.id,
                            e.target.value as AttendanceStatus
                          )
                        }
                        className={`teacher-status-select ${student.status.toLowerCase()}`}
                      >
                        <option value="NOT_MARKED">
                          Not Marked
                        </option>

                        <option value="PRESENT">
                          Present
                        </option>

                        <option value="ABSENT">
                          Absent
                        </option>
                      </select>
                    </td>

                  </tr>
                ))
              )}

            </tbody>

          </table>

        </div>

        {/* SAVE ATTENDANCE */}
        {students.length > 0 && (
          <div className="teacher-attendance-footer">

            <span>
              Present: {presentCount} | Absent: {absentCount}
            </span>

            {saved && (
              <span className="teacher-saved-message">
                Attendance saved successfully!
              </span>
            )}

            <button
              type="button"
              className="teacher-save-btn"
              onClick={saveAttendance}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Attendance"}
            </button>

          </div>
        )}

      </section>

      {/* LOW ATTENDANCE ALERTS */}
      <section className="teacher-warning-panel">

        <div className="teacher-warning-heading">
          <div className="teacher-warning-symbol">!</div>

          <div>
            <h2>Low Attendance Alerts</h2>
            <p>Students with attendance below 75%.</p>
          </div>
        </div>

        {lowAttendanceStudents.length === 0 ? (
          <div className="teacher-warning-empty">
            No low-attendance student records available.
          </div>
        ) : (
          lowAttendanceStudents.map((student) => (
            <div
              className="teacher-warning-student"
              key={student.id}
            >
              <div>
                <strong>{student.studentName}</strong>

                <span>
                  {student.rollNo} · Class {student.className}
                </span>
              </div>

              <span className="teacher-warning-percentage">
                {student.attendancePercentage}%
              </span>
            </div>
          ))
        )}

      </section>

      {/* MONTHLY ATTENDANCE REPORT */}
      <section className="teacher-report-panel">

        <div className="teacher-monthly-report-heading">
          <h2>Monthly Attendance Report</h2>
          <p>View monthly attendance summary by class.</p>
        </div>

        <div className="teacher-monthly-report-filters">

          <div className="teacher-filter-group">
            <label htmlFor="report-month">
              Select Month
            </label>

            <input
              id="report-month"
              type="month"
              value={reportMonth}
              onChange={(e) => setReportMonth(e.target.value)}
            />
          </div>

          <div className="teacher-filter-group">
            <label htmlFor="report-class">
              Class
            </label>

            <select
              id="report-class"
              value={reportClass}
              onChange={(e) => setReportClass(e.target.value)}
            >
              <option value="">Select Class</option>

              {classes.map((cls) => (
                <option key={cls} value={`Class ${cls}`}>
                  Class {cls}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="teacher-report-view-btn"
            onClick={() => {
              if (!reportClass) {
                alert("Please select a class.");
                return;
              }

              alert(
                `Monthly report API is not connected yet for ${reportClass}, ${reportMonth}.`
              );
            }}
          >
            View Report
          </button>

        </div>

        <div className="teacher-monthly-report-summary">

          {[
            "Total School Days",
            "Average Attendance",
            "Present Records",
            "Absent Records",
          ].map((label) => (
            <div
              className="teacher-report-summary-card"
              key={label}
            >
              <span>{label}</span>
              <h3>—</h3>
            </div>
          ))}

        </div>

        <div className="teacher-monthly-report-empty">
          <div className="teacher-report-icon">▤</div>

          <h3>Monthly Report</h3>

          <p>
            Monthly attendance statistics and reports will be
            displayed here after database integration.
          </p>
        </div>

      </section>

    </div>
  );
}

export default AttendanceManagement;
