
import { useEffect, useRef, useState } from "react";
import type {
  Attendance,
  AttendanceFilter,
  AttendanceStatus,
  SchoolClass,
} from "../../types/attendance";
import {
  getClassAttendanceApi,
  getMonthlyAttendanceReportApi,
  saveAttendanceApi,
  type MonthlyReportData,
} from "../../services/attendanceService";
import "./attendance.css";

const classes: SchoolClass[] = [6, 7, 8, 9, 10];

function AttendanceManagement() {
  const [students, setStudents] = useState<Attendance[]>([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );

  const [absentRollNumbers, setAbsentRollNumbers] = useState("");
  const absentRollNumbersRef = useRef(absentRollNumbers);
  useEffect(() => {
    absentRollNumbersRef.current = absentRollNumbers;
  }, [absentRollNumbers]);
  const [attendanceFilter, setAttendanceFilter] =
    useState<AttendanceFilter>("ALL");

  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [invalidRollNumbers, setInvalidRollNumbers] = useState<string[]>([]);

  const [reportMonth, setReportMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );

  const [reportClass, setReportClass] = useState("");
  const [monthlyReport, setMonthlyReport] =
    useState<MonthlyReportData | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");

  const fetchMonthlyReport = async (
    targetClass: string,
    targetMonth: string
  ) => {
    if (!targetClass) {
      alert("Please select a class.");
      return;
    }

    if (!targetMonth) {
      alert("Please select a month.");
      return;
    }

    try {
      setReportLoading(true);
      setReportError("");
      const data = await getMonthlyAttendanceReportApi(
        targetClass,
        targetMonth
      );
      setMonthlyReport(data);
    } catch (error: unknown) {
      setMonthlyReport(null);
      setReportError(
        error instanceof Error
          ? error.message
          : "Unable to load monthly attendance report."
      );
    } finally {
      setReportLoading(false);
    }
  };

  // SUMMARY COUNTS
  const presentCount = students.filter(
    (student) => student.status === "PRESENT"
  ).length;

  const absentCount = students.filter(
    (student) => student.status === "ABSENT"
  ).length;

  const lowAttendanceStudents = students.filter(
    (student) =>
      (student.totalWorkingDays ?? 0) > 0 && student.attendancePercentage < 75
  );

  const applyAbsentListToStudents = (
    studentList: Attendance[],
    rawInput: string
  ) => {
    const tokens = rawInput
      .split(",")
      .map((num) => num.trim())
      .filter(Boolean);

    const validRollSet = new Set(
      studentList.map((s) => s.rollNo.trim().toLowerCase())
    );
    const invalid = tokens.filter(
      (token) => !validRollSet.has(token.toLowerCase())
    );
    const absentSet = new Set(tokens.map((token) => token.toLowerCase()));

    const updated = studentList.map((student) => ({
      ...student,
      status: (absentSet.has(student.rollNo.trim().toLowerCase())
        ? "ABSENT"
        : "PRESENT") as AttendanceStatus,
    }));

    return { updated, invalid };
  };

  // LOAD STUDENTS WHEN CLASS OR DATE CHANGES
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;

      if (!selectedClass || !selectedDate) {
        setStudents([]);
        setInvalidRollNumbers([]);
        setLoading(false);
        setLoadError("");
        return;
      }

      setLoading(true);
      setLoadError("");

      getClassAttendanceApi(selectedClass, selectedDate)
        .then((data) => {
          if (active) {
            const currentAbsent = absentRollNumbersRef.current;
            if (currentAbsent.trim()) {
              const { updated, invalid } = applyAbsentListToStudents(
                data,
                currentAbsent
              );
              setStudents(updated);
              setInvalidRollNumbers(invalid);
            } else {
              setStudents(data);
              setInvalidRollNumbers([]);
            }
          }
        })
        .catch((error: unknown) => {
          if (active) {
            setStudents([]);
            setLoadError(
              error instanceof Error
                ? error.message
                : "Failed to load students for the selected class."
            );
          }
        })
        .finally(() => {
          if (active) {
            setLoading(false);
          }
        });
    });

    return () => {
      active = false;
    };
  }, [selectedClass, selectedDate]);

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
    setInvalidRollNumbers([]);
    setAttendanceFilter("ALL");
    setSaved(false);
    setLoadError("");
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

    const { updated, invalid } = applyAbsentListToStudents(students, value);
    setStudents(updated);
    setInvalidRollNumbers(invalid);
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
    setInvalidRollNumbers([]);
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

    let updatedStudents = students;
    if (absentRollNumbers.trim()) {
      const { updated, invalid } = applyAbsentListToStudents(
        students,
        absentRollNumbers
      );
      setInvalidRollNumbers(invalid);
      if (invalid.length > 0) {
        alert(
          `Invalid roll number(s) for ${selectedClass}: ${invalid.join(", ")}`
        );
        return;
      }
      updatedStudents = updated;
    }

    try {
      setSaving(true);

      const request = {
        attendanceDate: selectedDate,
        markedBy: null,
        records: updatedStudents.map((student) => ({
          studentId: student.studentId,
          status: student.status,
        })),
      };

      await saveAttendanceApi(request);

      const refreshedStudents = await getClassAttendanceApi(
        selectedClass,
        selectedDate
      );
      setStudents(refreshedStudents);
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
              Enter absent roll numbers. All other students in the selected class will automatically be marked Present.
            </p>
            {invalidRollNumbers.length > 0 && (
              <p style={{ color: "#dc2626", fontWeight: 600, marginTop: "6px" }}>
                Invalid roll number(s) not found in {selectedClass}: {invalidRollNumbers.join(", ")}
              </p>
            )}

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

              {loading ? (
                <tr>
                  <td colSpan={5}>
                    <div className="teacher-empty-state">
                      <h3>Loading students...</h3>
                      <p>Fetching students for {selectedClass}.</p>
                    </div>
                  </td>
                </tr>
              ) : loadError ? (
                <tr>
                  <td colSpan={5}>
                    <div className="teacher-empty-state">
                      <h3>Unable to load students</h3>
                      <p>{loadError}</p>
                    </div>
                  </td>
                </tr>
              ) : students.length === 0 ? (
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
                          ? `No students found for ${selectedClass}.`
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

                    <td>{student.className || selectedClass}</td>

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
                  {student.rollNo} · {student.className || selectedClass}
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
              onChange={(e) => {
                const nextMonth = e.target.value;
                setReportMonth(nextMonth);
                if (reportClass && nextMonth) {
                  void fetchMonthlyReport(reportClass, nextMonth);
                } else {
                  setMonthlyReport(null);
                  setReportError("");
                }
              }}
            />
          </div>

          <div className="teacher-filter-group">
            <label htmlFor="report-class">
              Class
            </label>

            <select
              id="report-class"
              value={reportClass}
              onChange={(e) => {
                const nextClass = e.target.value;
                setReportClass(nextClass);
                if (nextClass && reportMonth) {
                  void fetchMonthlyReport(nextClass, reportMonth);
                } else {
                  setMonthlyReport(null);
                  setReportError("");
                }
              }}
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
            disabled={reportLoading}
            onClick={() => void fetchMonthlyReport(reportClass, reportMonth)}
          >
            {reportLoading ? "Loading..." : "View Report"}
          </button>

        </div>

        <div className="teacher-monthly-report-summary">

          {[
            {
              label: "Total School Days",
              value: monthlyReport ? String(monthlyReport.totalSchoolDays) : "—",
            },
            {
              label: "Average Attendance",
              value: monthlyReport ? `${monthlyReport.averageAttendance}%` : "—",
            },
            {
              label: "Present Records",
              value: monthlyReport ? String(monthlyReport.presentRecords) : "—",
            },
            {
              label: "Absent Records",
              value: monthlyReport ? String(monthlyReport.absentRecords) : "—",
            },
          ].map((item) => (
            <div
              className="teacher-report-summary-card"
              key={item.label}
            >
              <span>{item.label}</span>
              <h3>{item.value}</h3>
            </div>
          ))}

        </div>

        {reportLoading ? (
          <div className="teacher-monthly-report-empty">
            <div className="teacher-report-icon">▤</div>
            <h3>Monthly Report</h3>
            <p>
              Loading monthly attendance report for {reportClass} ({reportMonth})...
            </p>
          </div>
        ) : reportError ? (
          <div className="teacher-monthly-report-empty">
            <div className="teacher-report-icon">▤</div>
            <h3>Unable to Load Report</h3>
            <p>{reportError}</p>
          </div>
        ) : !monthlyReport ? (
          <div className="teacher-monthly-report-empty">
            <div className="teacher-report-icon">▤</div>
            <h3>Monthly Report</h3>
            <p>
              Select a month and class, then click View Report to view attendance statistics.
            </p>
          </div>
        ) : monthlyReport.students.length === 0 ? (
          <div className="teacher-monthly-report-empty">
            <div className="teacher-report-icon">▤</div>
            <h3>No Students Found</h3>
            <p>
              No students found for {monthlyReport.className} in {monthlyReport.month}.
            </p>
          </div>
        ) : (
          <div className="teacher-attendance-table-wrapper">
            <table className="teacher-attendance-table">
              <thead>
                <tr>
                  <th>Roll Number</th>
                  <th>Student Name</th>
                  <th>Class</th>
                  <th>Total Working Days</th>
                  <th>Present Days</th>
                  <th>Absent Days</th>
                  <th>Attendance Percentage</th>
                </tr>
              </thead>
              <tbody>
                {monthlyReport.students.map((student) => (
                  <tr key={student.studentId}>
                    <td>{student.rollNo}</td>
                    <td>{student.studentName}</td>
                    <td>{student.className || monthlyReport.className}</td>
                    <td>{student.totalWorkingDays}</td>
                    <td>{student.presentDays}</td>
                    <td>{student.absentDays}</td>
                    <td>
                      <span
                        className={
                          student.totalWorkingDays > 0 &&
                          student.attendancePercentage < 75
                            ? "percentage-low"
                            : "percentage-normal"
                        }
                      >
                        {student.attendancePercentage}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </section>

    </div>
  );
}

export default AttendanceManagement;