import { useEffect, useMemo, useState } from "react";
import {
  createAttendanceConcernApi,
  getMyAttendanceConcernsApi,
  getStudentAssignedTeacherApi,
  getStudentAttendanceHistory,
  type AttendanceRecord,
} from "../../services/attendanceService";
import { getAuthHeaders } from "../../services/authService";
import type {
  AttendanceConcern,
  ConcernStatus,
  StudentAssignedTeacher,
} from "../../types/attendance";
import "./attendance.css";

const monthNames = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December",
];

interface StudentAttendanceProps {
  studentId?: number;
  studentName?: string;
  className?: string;
}

function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatConcernStatusLabel(status: ConcernStatus): string {
  switch (status) {
    case "PENDING":
      return "Pending";
    case "UNDER_REVIEW":
      return "Under Review";
    case "RESOLVED":
      return "Resolved";
    case "REJECTED":
      return "Rejected";
    default:
      return status;
  }
}

function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function StudentAttendance({
  studentId,
  studentName,
  className,
}: StudentAttendanceProps) {
  const hasPropStudent = Boolean(studentId && studentId > 0);
  const [fetchedStudentId, setFetchedStudentId] = useState<number | undefined>(
    undefined
  );
  const [fetchedRollNo, setFetchedRollNo] = useState<string>("");
  const [fetchedStudentName, setFetchedStudentName] = useState<string>("");
  const [fetchedClassName, setFetchedClassName] = useState<string>("");
  const [fetchedProfileLoading, setFetchedProfileLoading] = useState<boolean>(
    !hasPropStudent
  );
  const resolvedStudentId = hasPropStudent ? studentId : fetchedStudentId;
  const resolvedStudentName = hasPropStudent
    ? studentName || ""
    : fetchedStudentName;
  const resolvedClassName = hasPropStudent
    ? className || ""
    : fetchedClassName;
  const profileLoading = hasPropStudent ? false : fetchedProfileLoading;

  const [currentMonth, setCurrentMonth] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );
  const [fetchedRecords, setFetchedRecords] = useState<AttendanceRecord[]>([]);
  const records = useMemo(
    () => (resolvedStudentId && resolvedStudentId > 0 ? fetchedRecords : []),
    [resolvedStudentId, fetchedRecords]
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Concern state
  const [assignedTeacher, setAssignedTeacher] =
    useState<StudentAssignedTeacher | null>(null);
  const [concerns, setConcerns] = useState<AttendanceConcern[]>([]);
  const [concernsLoading, setConcernsLoading] = useState(false);
  const [concernsError, setConcernsError] = useState("");

  // Modal / Form state
  const [concernModalRecord, setConcernModalRecord] =
    useState<AttendanceRecord | null>(null);
  const [concernDescription, setConcernDescription] = useState("");
  const [submittingConcern, setSubmittingConcern] = useState(false);
  const [concernFormError, setConcernFormError] = useState("");
  const [concernSuccessMessage, setConcernSuccessMessage] = useState("");

  const year = currentMonth.getFullYear();

  const month = currentMonth.getMonth();

  useEffect(() => {
    if (hasPropStudent) {
      return;
    }

    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setFetchedProfileLoading(true);
      setError("");

      fetch("http://localhost:8080/api/students/me", {
        headers: getAuthHeaders(),
      })
        .then(async (res) => {
          if (!res.ok) {
            const errBody = await res.json().catch(() => null);
            throw new Error(
              errBody?.message || `Failed to load student profile (${res.status})`
            );
          }
          return res.json();
        })
        .then((data) => {
          if (!active) return;
          const id = Number(data?.id);
          if (Number.isFinite(id) && id > 0) {
            setFetchedStudentId(id);
            setFetchedRollNo(
              data?.idCardNumber ? String(data.idCardNumber) : String(id)
            );
            const fullName = `${data?.firstName ?? ""} ${data?.lastName ?? ""}`.trim();
            setFetchedStudentName(fullName);
            setFetchedClassName(data?.studentClass || "");
          } else {
            setFetchedStudentId(undefined);
          }
        })
        .catch((err: unknown) => {
          if (active) {
            setFetchedStudentId(undefined);
            setError(
              err instanceof Error
                ? err.message
                : "Unable to load student profile."
            );
          }
        })
        .finally(() => {
          if (active) {
            setFetchedProfileLoading(false);
          }
        });
    });

    return () => {
      active = false;
    };
  }, [hasPropStudent]);

  useEffect(() => {
    if (profileLoading || !resolvedStudentId || resolvedStudentId <= 0) {
      return;
    }

    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setLoading(true);
      setError("");
      setConcernsLoading(true);
      setConcernsError("");

      getStudentAttendanceHistory(resolvedStudentId)
        .then((data) => {
          if (active) {
            setFetchedRecords(data);
            setSelectedDate(null);
          }
        })
        .catch((err: unknown) => {
          if (active) {
            setError(
              err instanceof Error
                ? err.message
                : "Unable to load attendance."
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });

      getStudentAssignedTeacherApi()
        .then((teacherInfo) => {
          if (active) {
            setAssignedTeacher(teacherInfo);
          }
        })
        .catch(() => {
          // Non-fatal; fallback handled in UI
        });

      getMyAttendanceConcernsApi()
        .then((concernList) => {
          if (active) {
            setConcerns(concernList);
          }
        })
        .catch((err: unknown) => {
          if (active) {
            setConcernsError(
              err instanceof Error
                ? err.message
                : "Unable to load attendance concerns."
            );
          }
        })
        .finally(() => {
          if (active) setConcernsLoading(false);
        });
    });

    return () => {
      active = false;
    };
  }, [resolvedStudentId, profileLoading]);

  const monthlyRecords = useMemo(
    () =>
      records.filter((record) => {
        const date = record.attendanceDate;
        return date.startsWith(
          `${year}-${String(month + 1).padStart(2, "0")}`
        );
      }),
    [records, year, month]
  );

  const concernByAttendanceId = useMemo(() => {
    const map = new Map<number, AttendanceConcern>();
    for (const c of concerns) {
      if (!map.has(c.attendanceId)) {
        map.set(c.attendanceId, c);
      }
    }
    return map;
  }, [concerns]);

  const presentDays = monthlyRecords.filter(
    (record) => record.status === "PRESENT"
  ).length;

  const absentDays = monthlyRecords.filter(
    (record) => record.status === "ABSENT"
  ).length;

  const workingDays = presentDays + absentDays;

  const percentage =
    workingDays === 0
      ? 0
      : Number(((presentDays / workingDays) * 100).toFixed(2));

  const goToPreviousMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
    setSelectedDate(null);
  };

  const goToNextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
    setSelectedDate(null);
  };

  const getStatusForDate = (dateKey: string) =>
    monthlyRecords.find(
      (record) => record.attendanceDate === dateKey
    )?.status;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarCells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const selectedRecord = selectedDate
    ? monthlyRecords.find(
      (record) => record.attendanceDate === selectedDate
    )
    : null;

  const openRaiseConcernModal = (record: AttendanceRecord) => {
    if (!record.id) return;
    setConcernModalRecord(record);
    setConcernDescription("");
    setConcernFormError("");
  };

  const closeRaiseConcernModal = () => {
    if (submittingConcern) return;
    setConcernModalRecord(null);
    setConcernDescription("");
    setConcernFormError("");
  };

  const handleSubmitConcern = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!concernModalRecord?.id) {
      setConcernFormError("Invalid attendance record selected.");
      return;
    }
    if (!concernDescription.trim()) {
      setConcernFormError("Please enter a description explaining your concern.");
      return;
    }

    try {
      setSubmittingConcern(true);
      setConcernFormError("");
      const created = await createAttendanceConcernApi(
        concernModalRecord.id,
        concernDescription.trim()
      );
      setConcerns((prev) => [created, ...prev]);
      setConcernSuccessMessage(
        `Concern submitted successfully! Reference ID: ${created.concernRef}`
      );
      setConcernModalRecord(null);
      setConcernDescription("");
    } catch (err: unknown) {
      setConcernFormError(
        err instanceof Error
          ? err.message
          : "Unable to submit concern. Please try again."
      );
    } finally {
      setSubmittingConcern(false);
    }
  };

  if (profileLoading) {
    return (
      <div className="student-attendance-page">
        <h1>Attendance</h1>
        <div className="attendance-loading">Loading attendance...</div>
      </div>
    );
  }

  if (!resolvedStudentId || resolvedStudentId <= 0) {
    return (
      <div className="student-attendance-page">
        <h1>Attendance</h1>
        <div className="attendance-loading">
          {error ||
            "Student ID is not available. Please connect the logged-in student's ID to this page."}
        </div>
      </div>
    );
  }

  const displayRollNo =
    assignedTeacher?.rollNo || fetchedRollNo || String(resolvedStudentId);
  const displayTeacherName = assignedTeacher?.teacherName || "Class Teacher";

  return (
    <div className="student-attendance-page">
      <div className="student-attendance-header">
        <div>
          <h1>Attendance</h1>
          <p>Track your attendance and daily school records.</p>
        </div>

        <div className="student-attendance-profile">
          <div className="student-attendance-avatar">
            {resolvedStudentName?.charAt(0).toUpperCase() || "S"}
          </div>
          <div>
            <h3>{resolvedStudentName || "Student"}</h3>
            <span>{resolvedClassName || "—"}</span>
          </div>
        </div>
      </div>

      {concernSuccessMessage && (
        <div className="attendance-success-banner" role="status">
          <span>{concernSuccessMessage}</span>
          <button
            type="button"
            className="attendance-banner-close"
            onClick={() => setConcernSuccessMessage("")}
            aria-label="Dismiss message"
          >
            ✕
          </button>
        </div>
      )}

      {loading ? (
        <div className="attendance-loading">
          Loading attendance...
        </div>
      ) : error ? (
        <div className="attendance-loading">{error}</div>
      ) : (
        <>
          <div className="student-attendance-cards">
            <div className="student-attendance-card percentage-card">
              <div className="attendance-card-icon">📊</div>
              <span>Attendance Percentage</span>
              <h2>{percentage}%</h2>
              <p>{percentage >= 75 ? "Good attendance!" : "Attendance is low"}</p>
            </div>

            <div className="student-attendance-card present-card">
              <div className="attendance-card-icon">✅</div>
              <span>Present Days</span>
              <h2>{presentDays}</h2>
              <p>Days attended</p>
            </div>

            <div className="student-attendance-card absent-card">
              <div className="attendance-card-icon">❌</div>
              <span>Absent Days</span>
              <h2>{absentDays}</h2>
              <p>Days missed</p>
            </div>

            <div className="student-attendance-card total-card">
              <div className="attendance-card-icon">📅</div>
              <span>Working Days</span>
              <h2>{workingDays}</h2>
              <p>Recorded school days</p>
            </div>
          </div>

          <div className="student-attendance-progress-panel">
            <div className="attendance-progress-header">
              <div>
                <h3>Attendance Progress</h3>
                <p>Attendance summary for this month</p>
              </div>
              <span
                className={`attendance-percentage-badge ${percentage < 75 ? "low-attendance-badge" : ""
                  }`}
              >
                {percentage}%
              </span>
            </div>

            <div className="attendance-progress-bar">
              <div
                className={`attendance-progress-fill ${percentage < 75 ? "low-attendance-fill" : ""
                  }`}
                style={{ width: `${percentage}%` }}
              />
            </div>

            <div className="attendance-progress-labels">
              <span>0%</span>
              <span>100%</span>
            </div>
          </div>

          <div className="student-attendance-calendar-card">
            <div className="attendance-calendar-header">
              <div>
                <h3>Attendance Calendar</h3>
                <p>Select a date to view its attendance or raise a concern</p>
              </div>

              <div className="attendance-calendar-navigation">
                <button onClick={goToPreviousMonth} aria-label="Previous month">
                  ‹
                </button>
                <span>{monthNames[month]} {year}</span>
                <button onClick={goToNextMonth} aria-label="Next month">
                  ›
                </button>
              </div>
            </div>

            <div className="attendance-calendar-grid">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                (day) => (
                  <div className="attendance-calendar-weekday" key={day}>
                    {day}
                  </div>
                )
              )}

              {calendarCells.map((day, index) => {
                if (day === null) {
                  return (
                    <div
                      className="attendance-calendar-empty"
                      key={`empty-${index}`}
                    />
                  );
                }

                const dateKey = formatDateKey(
                  new Date(year, month, day)
                );
                const status = getStatusForDate(dateKey);
                const isSunday = new Date(year, month, day).getDay() === 0;
                const isSelected = selectedDate === dateKey;

                let dayClass = "attendance-calendar-day";

                if (status === "PRESENT") {
                  dayClass += " calendar-present";
                } else if (status === "ABSENT") {
                  dayClass += " calendar-absent";
                } else if (isSunday) {
                  dayClass += " calendar-sunday";
                } else {
                  dayClass += " calendar-unmarked";
                }

                if (isSelected) dayClass += " calendar-selected";

                return (
                  <button
                    type="button"
                    key={dateKey}
                    className={dayClass}
                    onClick={() => setSelectedDate(dateKey)}
                  >
                    <span className="calendar-day-number">{day}</span>
                    {status && (
                      <span className="calendar-day-status">
                        {status === "PRESENT" ? "Present" : "Absent"}
                      </span>
                    )}
                    {!status && isSunday && (
                      <span className="calendar-day-status">Sunday</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="attendance-calendar-legend">
              <div><span className="legend-dot legend-present" />Present</div>
              <div><span className="legend-dot legend-absent" />Absent</div>
              <div><span className="legend-dot legend-unmarked" />Not Marked</div>
              <div><span className="legend-dot legend-sunday" />Sunday</div>
            </div>

            {selectedDate ? (
              <div className="attendance-selected-date-panel">
                <div className="selected-date-row">
                  <div>
                    <h4>Selected Date Details</h4>
                    <p>
                      {new Date(`${selectedDate}T00:00:00`).toLocaleDateString(
                        "en-IN",
                        {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        }
                      )}
                    </p>
                  </div>

                  <div className="selected-date-actions">
                    {selectedRecord ? (
                      <span
                        className={`attendance-status ${selectedRecord.status === "PRESENT"
                            ? "status-present"
                            : "status-absent"
                          }`}
                      >
                        {selectedRecord.status}
                      </span>
                    ) : (
                      <span className="attendance-status status-unmarked">
                        Not Marked
                      </span>
                    )}

                    {selectedRecord?.status === "ABSENT" &&
                      selectedRecord.id &&
                      !concernByAttendanceId.has(selectedRecord.id) && (
                        <button
                          type="button"
                          className="raise-concern-btn"
                          onClick={() => openRaiseConcernModal(selectedRecord)}
                        >
                          Raise Concern
                        </button>
                      )}
                  </div>
                </div>

                {selectedRecord?.status === "ABSENT" &&
                  selectedRecord.id &&
                  concernByAttendanceId.has(selectedRecord.id) && (() => {
                    const existing = concernByAttendanceId.get(selectedRecord.id)!;
                    return (
                      <div className="selected-date-concern-summary">
                        <div className="selected-date-concern-header">
                          <span>
                            <strong>Concern {existing.concernRef}</strong>
                          </span>
                          <span
                            className={`concern-status-pill concern-pill-${existing.concernStatus.toLowerCase()}`}
                          >
                            {formatConcernStatusLabel(existing.concernStatus)}
                          </span>
                        </div>
                        <p className="selected-date-concern-desc">
                          {existing.description}
                        </p>
                        <p className="selected-date-concern-response">
                          <strong>Teacher Response:</strong>{" "}
                          {existing.teacherResponse || "Awaiting teacher review"}
                        </p>
                      </div>
                    );
                  })()}
              </div>
            ) : (
              <div className="attendance-selected-date-panel">
                <p className="selected-date-placeholder">
                  Select a date to view attendance details.
                </p>
              </div>
            )}
          </div>

          {/* ATTENDANCE CONCERNS / REPORT ATTENDANCE ISSUE */}
          <div className="student-concern-panel">
            <div className="concern-panel-header">
              <div>
                <h3>Attendance Concerns / Report Attendance Issue</h3>
                <p>
                  Track the status and teacher responses for your submitted
                  attendance concerns.
                </p>
              </div>
            </div>

            {concernsLoading ? (
              <div className="attendance-loading">Loading concerns...</div>
            ) : concernsError ? (
              <div className="attendance-error-box">{concernsError}</div>
            ) : concerns.length === 0 ? (
              <div className="concern-empty-state">
                No attendance concerns submitted yet. Select an Absent date in
                the calendar above to raise a concern.
              </div>
            ) : (
              <div className="teacher-attendance-table-wrapper">
                <table className="teacher-attendance-table">
                  <thead>
                    <tr>
                      <th>Concern ID</th>
                      <th>Attendance Date</th>
                      <th>Description</th>
                      <th>Assigned Teacher</th>
                      <th>Status</th>
                      <th>Teacher Response</th>
                      <th>Submitted Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {concerns.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <strong>{c.concernRef}</strong>
                        </td>
                        <td>{c.attendanceDate}</td>
                        <td className="concern-text-cell">{c.description}</td>
                        <td>{c.assignedTeacherName}</td>
                        <td>
                          <span
                            className={`concern-status-pill concern-pill-${c.concernStatus.toLowerCase()}`}
                          >
                            {formatConcernStatusLabel(c.concernStatus)}
                          </span>
                        </td>
                        <td className="concern-text-cell">
                          {c.teacherResponse || "Awaiting teacher review"}
                        </td>
                        <td>{formatDateTime(c.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* RAISE CONCERN MODAL */}
      {concernModalRecord && (
        <div
          className="attendance-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="raise-concern-title"
        >
          <div className="attendance-modal">
            <div className="attendance-modal-header">
              <h3 id="raise-concern-title">Raise Attendance Concern</h3>
              <button
                type="button"
                className="attendance-modal-close"
                onClick={closeRaiseConcernModal}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitConcern} className="attendance-concern-form">
              <div className="concern-form-grid">
                <div className="concern-form-field">
                  <label>Attendance Date</label>
                  <input
                    type="text"
                    value={concernModalRecord.attendanceDate}
                    readOnly
                  />
                </div>

                <div className="concern-form-field">
                  <label>Student ID</label>
                  <input type="text" value={displayRollNo} readOnly />
                </div>

                <div className="concern-form-field">
                  <label>Student Name</label>
                  <input
                    type="text"
                    value={resolvedStudentName || "Student"}
                    readOnly
                  />
                </div>

                <div className="concern-form-field">
                  <label>Class</label>
                  <input
                    type="text"
                    value={resolvedClassName || "—"}
                    readOnly
                  />
                </div>

                <div className="concern-form-field">
                  <label>Recorded Attendance Status</label>
                  <input
                    type="text"
                    value={concernModalRecord.status}
                    readOnly
                  />
                </div>

                <div className="concern-form-field">
                  <label>Assigned Teacher</label>
                  <input type="text" value={displayTeacherName} readOnly />
                </div>
              </div>

              <div className="concern-form-field">
                <label htmlFor="concern-description">
                  Concern Description <span className="required-star">*</span>
                </label>
                <textarea
                  id="concern-description"
                  rows={4}
                  placeholder="Explain why you believe this Absent record is incorrect (e.g., I was present in class on this date)..."
                  value={concernDescription}
                  onChange={(e) => setConcernDescription(e.target.value)}
                  maxLength={2000}
                  required
                />
              </div>

              {concernFormError && (
                <div className="attendance-error-box">{concernFormError}</div>
              )}

              <div className="attendance-modal-actions">
                <button
                  type="button"
                  className="concern-cancel-btn"
                  onClick={closeRaiseConcernModal}
                  disabled={submittingConcern}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="teacher-save-btn"
                  disabled={submittingConcern}
                >
                  {submittingConcern ? "Submitting..." : "Submit Concern"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="student-attendance-footer">
        <p>Attendance records are displayed for the selected month.</p>
      </div>
    </div>
  );
}
