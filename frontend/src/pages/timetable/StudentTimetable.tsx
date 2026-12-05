import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  deleteTimetablePeriod,
  getClassTimetable,
  getCurrentStudentClass,
  getTimetableMetadata,
  resetClassTimetable,
  swapTimetablePeriods,
  updateTimetablePeriod,
  type ClassTimetableResponse,
  type TimetableMetadataResponse,
} from "../../services/timetableApi";
import "./timetable.css";
import "./StudentTimetable.css";

export default function StudentTimetable() {
  const location = useLocation();
  const role = (localStorage.getItem("userRole") || "student").toLowerCase();

  const isAdmin =
    (role === "admin" && !location.pathname.startsWith("/student")) ||
    location.pathname.startsWith("/admin");

  const [metadata, setMetadata] = useState<TimetableMetadataResponse | null>(null);
  const [cls, setCls] = useState("");
  const [timetable, setTimetable] = useState<ClassTimetableResponse | null>(null);

  const [day, setDay] = useState("");
  const [p1, setP1] = useState("1");
  const [p2, setP2] = useState("2");
  const [subject, setSubject] = useState("");
  const [teacherName, setTeacherName] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const meta = await getTimetableMetadata();
        if (!active) return;
        setMetadata(meta);

        let initialClass = meta.classes[0] || "";
        if (!isAdmin && role === "student") {
          const profileClass = await getCurrentStudentClass().catch(() => null);
          if (!active) return;
          if (profileClass && meta.classes.includes(profileClass)) {
            initialClass = profileClass;
          }
        }

        setCls(initialClass);
        if (meta.days.length > 0) {
          setDay(meta.days[0]);
        }
        const initialSubjects = (initialClass && meta.subjectsByClass[initialClass]) || [];
        if (initialSubjects.length > 0) {
          setSubject(initialSubjects[0]);
        }
        if (meta.teachers.length > 0) {
          setTeacherName(meta.teachers[0]);
        }
        if (!initialClass) {
          setLoading(false);
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load timetable from backend.");
        setLoading(false);
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [isAdmin, role, refresh]);

  useEffect(() => {
    if (!cls) return;
    let active = true;

    getClassTimetable(cls)
      .then((data) => {
        if (!active) return;
        setTimetable(data);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load class timetable from backend.");
        setTimetable(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [cls, refresh]);

  useEffect(() => {
    const handleSync = () => setRefresh((v) => v + 1);
    window.addEventListener("timetable-updated", handleSync);
    return () => window.removeEventListener("timetable-updated", handleSync);
  }, []);

  function changeClass(value: string) {
    setLoading(true);
    setError("");
    setStatusMsg("");
    setCls(value);
    const availableSubjects = metadata?.subjectsByClass[value] || [];
    if (availableSubjects.length > 0 && !availableSubjects.includes(subject)) {
      setSubject(availableSubjects[0]);
    }
  }

  async function updatePeriod() {
    if (!cls || !day || !subject || saving) return;
    const isCommonSubject = (metadata?.commonSubjects || []).includes(subject);
    if (!teacherName && !isCommonSubject) {
      alert("Please select a teacher from the backend teachers list!");
      return;
    }

    setSaving(true);
    setError("");
    setStatusMsg("");
    try {
      const updated = await updateTimetablePeriod({
        className: cls,
        dayOfWeek: day,
        periodNumber: Number(p1),
        subject,
        teacherName: isCommonSubject && !teacherName ? "" : teacherName,
      });
      setTimetable(updated);
      setStatusMsg(`Updated ${cls} • ${day} Period ${p1}.`);
      window.dispatchEvent(new Event("timetable-updated"));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update timetable.";
      setError(message);
      alert(message);
    } finally {
      setSaving(false);
    }
  }

  async function removePeriod() {
    if (!cls || !day || saving) return;
    setSaving(true);
    setError("");
    setStatusMsg("");
    try {
      const updated = await deleteTimetablePeriod(cls, day, Number(p1));
      setTimetable(updated);
      setStatusMsg(`Removed ${cls} • ${day} Period ${p1}.`);
      window.dispatchEvent(new Event("timetable-updated"));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to remove period.";
      setError(message);
      alert(message);
    } finally {
      setSaving(false);
    }
  }

  async function swapPeriods() {
    if (!cls || !day || saving) return;
    if (p1 === p2) {
      alert("Select two different periods!");
      return;
    }

    setSaving(true);
    setError("");
    setStatusMsg("");
    try {
      const updated = await swapTimetablePeriods({
        className: cls,
        dayOfWeek: day,
        period1: Number(p1),
        period2: Number(p2),
      });
      setTimetable(updated);
      setStatusMsg(`Swapped Period ${p1} and Period ${p2} on ${day} for ${cls}.`);
      window.dispatchEvent(new Event("timetable-updated"));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to swap periods.";
      setError(message);
      alert(message);
    } finally {
      setSaving(false);
    }
  }

  async function resetTable() {
    if (!cls || saving) return;
    if (!window.confirm(`Clear all scheduled periods for ${cls}?`)) {
      return;
    }

    setSaving(true);
    setError("");
    setStatusMsg("");
    try {
      const reset = await resetClassTimetable(cls);
      setTimetable(reset);
      setStatusMsg(`Cleared timetable for ${cls}.`);
      window.dispatchEvent(new Event("timetable-updated"));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to clear timetable.";
      setError(message);
      alert(message);
    } finally {
      setSaving(false);
    }
  }

  const classes = metadata?.classes || [];
  const days = metadata?.days || [];
  const timings = timetable?.timings || metadata?.timings || [];
  const classSubjects = (cls && metadata?.subjectsByClass[cls]) || [];
  const teachers = metadata?.teachers || [];
  const commonSubjects = metadata?.commonSubjects || [];
  const isCommonSubjectSelected = commonSubjects.includes(subject);

  return (
    <div
      className="student-timetable timetable-container"
      style={{
        maxWidth: "1100px",
        margin: "0 auto",
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "12px",
        padding: "24px",
        boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
      }}
    >
      <div className="timetable-heading">
        <div>
          <h2>Student Timetable</h2>
          <p>
            Classes 6th–10th • Monday to Saturday | Academic Year{" "}
            {timetable?.academicYear || metadata?.academicYear || "—"}
          </p>
        </div>

        {isAdmin && classes.length > 0 && (
          <div className="class-selector">
            <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>
              Select Class:
            </label>
            <select
              value={cls}
              onChange={(e) => changeClass(e.target.value)}
              style={{
                padding: "8px 12px",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                fontSize: "14px",
                background: "#ffffff",
              }}
            >
              {classes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {error && (
        <div
          style={{
            marginBottom: "16px",
            padding: "12px 16px",
            borderRadius: "8px",
            background: "#fff1f2",
            border: "1px solid #fecdd3",
            color: "#be123c",
            fontSize: "13px",
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {statusMsg && (
        <div
          style={{
            marginBottom: "16px",
            padding: "12px 16px",
            borderRadius: "8px",
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            color: "#15803d",
            fontSize: "13px",
            fontWeight: 600,
          }}
        >
          {statusMsg}
        </div>
      )}

      <div className="timetable-info">
        <span>
          <strong style={{ color: "#0f172a" }}>Class:</strong> {cls || "—"}
        </span>
        <span>•</span>
        <span>
          <strong style={{ color: "#0f172a" }}>Short Break:</strong>{" "}
          {timetable?.shortBreak || metadata?.shortBreak || "—"}
        </span>
        <span>•</span>
        <span>
          <strong style={{ color: "#0f172a" }}>Lunch Break:</strong>{" "}
          {timetable?.lunchBreak || metadata?.lunchBreak || "—"}
        </span>
      </div>

      {loading ? (
        <div style={{ padding: "32px", textAlign: "center", color: "#64748b", fontSize: "14px" }}>
          Loading timetable from backend...
        </div>
      ) : timetable ? (
        <div className="timetable-table-container">
          <table
            className="timetable-table"
            style={{
              width: "100%",
              borderCollapse: "collapse",
              border: "1px solid #e2e8f0",
              fontSize: "13px",
            }}
          >
            <thead>
              <tr style={{ background: "#312e81", color: "#ffffff" }}>
                <th style={{ padding: "12px", border: "1px solid #3730a3", textAlign: "left" }}>
                  Day
                </th>

                {timings.map((time, i) => (
                  <th
                    key={i}
                    style={{ padding: "10px 12px", border: "1px solid #3730a3", textAlign: "center" }}
                  >
                    <div>Period {i + 1}</div>
                    <div style={{ fontSize: "11px", fontWeight: 400, opacity: 0.85 }}>{time}</div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {timetable.days.map((row) => (
                <tr key={row.day}>
                  <th className="day-cell">{row.day}</th>

                  {row.periods.map((period) => (
                    <td
                      key={period.periodNumber}
                      style={{
                        padding: "10px",
                        border: "1px solid #e2e8f0",
                        textAlign: "center",
                        background: "#ffffff",
                      }}
                    >
                      {period.subject ? (
                        <>
                          <div className="subject-name">{period.subject}</div>
                          <div className="teacher-name">
                            {period.effectiveTeacherName || "Common Period"}
                          </div>
                          {period.substituteTeacherName && (
                            <div style={{ fontSize: "11px", color: "#4f46e5", fontWeight: 600 }}>
                              (Substitute)
                            </div>
                          )}
                        </>
                      ) : (
                        <span style={{ color: "#94a3b8", fontSize: "12px" }}>—</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {isAdmin && timetable && (
          <div className="admin-panel" style={{ marginTop: "20px" }}>
            <h3>Edit Class Timetable ({cls})</h3>

            <div className="admin-control">
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>Day</label>
                <select
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                  style={{
                    padding: "9px 12px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    background: "#ffffff",
                    fontSize: "14px",
                  }}
                >
                  {days.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>Period</label>
                <select
                  value={p1}
                  onChange={(e) => setP1(e.target.value)}
                  style={{
                    padding: "9px 12px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    background: "#ffffff",
                    fontSize: "14px",
                  }}
                >
                  {timings.map((_, i) => (
                    <option key={i} value={i + 1}>
                      Period {i + 1}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>Subject</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  style={{
                    padding: "9px 12px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    background: "#ffffff",
                    fontSize: "14px",
                  }}
                >
                  {classSubjects.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>Teacher</label>
                <select
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  style={{
                    padding: "9px 12px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    background: "#ffffff",
                    fontSize: "14px",
                  }}
                >
                  {isCommonSubjectSelected && <option value="">Common Period (No Teacher)</option>}
                  {teachers.length === 0 ? (
                    <option value="">No teachers in backend</option>
                  ) : (
                    teachers.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>
                  Swap With Period
                </label>
                <select
                  value={p2}
                  onChange={(e) => setP2(e.target.value)}
                  style={{
                    padding: "9px 12px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    background: "#ffffff",
                    fontSize: "14px",
                  }}
                >
                  {timings.map((_, i) => (
                    <option key={i} value={i + 1}>
                      Period {i + 1}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
              <button
                type="button"
                disabled={saving}
                onClick={updatePeriod}
                style={{
                  padding: "9px 16px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#4f46e5",
                  color: "#ffffff",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: saving ? "not-allowed" : "pointer",
                  opacity: saving ? 0.7 : 1,
                }}
              >
                Update Period
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={swapPeriods}
                style={{
                  padding: "9px 16px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#0f172a",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: saving ? "not-allowed" : "pointer",
                  opacity: saving ? 0.7 : 1,
                }}
              >
                Swap Periods
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={removePeriod}
                style={{
                  padding: "9px 16px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#b91c1c",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: saving ? "not-allowed" : "pointer",
                  opacity: saving ? 0.7 : 1,
                }}
              >
                Remove Period
              </button>
              <button
                className="reset-button"
                type="button"
                disabled={saving}
                onClick={resetTable}
                style={{
                  padding: "9px 16px",
                  borderRadius: "8px",
                  border: "1px solid #fecdd3",
                  background: "#fff1f2",
                  color: "#e11d48",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: saving ? "not-allowed" : "pointer",
                  opacity: saving ? 0.7 : 1,
                }}
              >
                Clear Class Timetable
              </button>
            </div>
          </div>
      )}
    </div>
  );
}
