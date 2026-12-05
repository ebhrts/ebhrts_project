import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { getCurrentTeacher } from "../../services/teacher";
import {
  allocateTeacherForAbsent,
  deleteTimetablePeriod,
  getTeacherSchedule,
  getTimetableMetadata,
  updateTimetablePeriod,
  type TeacherScheduleResponse,
  type TimetableMetadataResponse,
} from "../../services/timetableApi";
import "./timetable.css";

export default function TeacherTimetable() {
  const location = useLocation();

  const role = (localStorage.getItem("userRole") || "student").toLowerCase();
  const isTeacherRoute = location.pathname.startsWith("/teacher");
  const isAdmin = role === "admin" && !isTeacherRoute;
  const isTeacher = role === "teacher" || isTeacherRoute;

  const [metadata, setMetadata] = useState<TimetableMetadataResponse | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState("");
  const [loginTeacher, setLoginTeacher] = useState("");

  // Admin: Edit selected teacher's timetable
  const [editClass, setEditClass] = useState("");
  const [editDay, setEditDay] = useState("");
  const [editPeriod, setEditPeriod] = useState("1");
  const [editSubject, setEditSubject] = useState("");

  // Admin: Replace absent teacher with same subject
  const [absentTeacher, setAbsentTeacher] = useState("");
  const [replacementTeacher, setReplacementTeacher] = useState("");

  const [schedule, setSchedule] = useState<TeacherScheduleResponse | null>(null);

  const [loading, setLoading] = useState(isAdmin || isTeacher);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [refresh, setRefresh] = useState(0);

  const teacher = isAdmin ? selectedTeacher : loginTeacher;

  useEffect(() => {
    if (!isAdmin && !isTeacher) {
      return;
    }

    let active = true;

    async function init() {
      try {
        const meta = await getTimetableMetadata();
        if (!active) return;
        setMetadata(meta);

        const defaultClass = meta.classes[0] || "";
        const defaultDay = meta.days[0] || "";
        const defaultTeacher = meta.teachers[0] || "";
        const scheduledList =
          meta.scheduledTeachers && meta.scheduledTeachers.length > 0
            ? meta.scheduledTeachers
            : meta.teachers;
        const defaultLeftTeacher = scheduledList[0] || "";
        const defaultSubject = (defaultClass && meta.subjectsByClass[defaultClass]?.[0]) || "";

        setEditClass((prev) => prev || defaultClass);
        setEditDay((prev) => prev || defaultDay);
        setEditSubject((prev) => prev || defaultSubject);

        if (isAdmin) {
          setSelectedTeacher((prev) =>
            prev && scheduledList.includes(prev) ? prev : defaultTeacher || defaultLeftTeacher
          );
          setAbsentTeacher((prev) =>
            prev && scheduledList.includes(prev) ? prev : defaultLeftTeacher
          );
          if (!defaultTeacher && !defaultLeftTeacher) {
            setLoading(false);
          }
        } else {
          const currentTeacher = await getCurrentTeacher().catch(() => null);
          if (!active) return;
          const resolvedName =
            currentTeacher && typeof currentTeacher.fullName === "string" && currentTeacher.fullName.trim()
              ? currentTeacher.fullName.trim()
              : defaultTeacher;
          setLoginTeacher(resolvedName);
          if (!resolvedName) {
            setLoading(false);
          }
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load timetable metadata from backend.");
        setLoading(false);
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [isAdmin, isTeacher, refresh]);

  useEffect(() => {
    if (!teacher) return;
    let active = true;

    getTeacherSchedule(teacher)
      .then((data) => {
        if (!active) return;
        setSchedule(data);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load teacher timetable from backend.");
        setSchedule(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [teacher, refresh]);

  useEffect(() => {
    const handleSync = () => setRefresh((v) => v + 1);
    window.addEventListener("timetable-updated", handleSync);
    return () => window.removeEventListener("timetable-updated", handleSync);
  }, []);

  async function handleSaveTeacherPeriod() {
    if (!teacher || !editClass || !editDay || !editSubject || saving) return;
    setSaving(true);
    setError("");
    setStatusMsg("");
    try {
      await updateTimetablePeriod({
        className: editClass,
        dayOfWeek: editDay,
        periodNumber: Number(editPeriod),
        subject: editSubject,
        teacherName: teacher,
      });
      setStatusMsg(`Assigned ${teacher} to ${editClass} (${editSubject}) on ${editDay} Period ${editPeriod}.`);
      setRefresh((v) => v + 1);
      window.dispatchEvent(new Event("timetable-updated"));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update teacher period.";
      setError(message);
      alert(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRemoveTeacherPeriod() {
    if (!editClass || !editDay || saving) return;
    setSaving(true);
    setError("");
    setStatusMsg("");
    try {
      await deleteTimetablePeriod(editClass, editDay, Number(editPeriod));
      setStatusMsg(`Removed ${editClass} period on ${editDay} Period ${editPeriod}.`);
      setRefresh((v) => v + 1);
      window.dispatchEvent(new Event("timetable-updated"));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to remove period.";
      setError(message);
      alert(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleReplaceTeacher() {
    if (!absentTeacher || !replacementTeacher || saving) {
      alert("Please select both the absent teacher and the replacement teacher.");
      return;
    }

    setSaving(true);
    setError("");
    setStatusMsg("");
    try {
      const result = await allocateTeacherForAbsent({
        absentTeacherName: absentTeacher,
        replacementTeacherName: replacementTeacher,
        dayOfWeek: "ALL",
        permanent: true,
      });
      setStatusMsg(
        `Replaced ${absentTeacher} with ${replacementTeacher} across ${result.coveredPeriods} period(s) keeping the same subject(s).`
      );
      setSelectedTeacher(replacementTeacher);
      setAbsentTeacher(replacementTeacher);
      setReplacementTeacher("");
      setRefresh((v) => v + 1);
      window.dispatchEvent(new Event("timetable-updated"));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to replace absent teacher.";
      setError(message);
      alert(message);
    } finally {
      setSaving(false);
    }
  }

  if (!isAdmin && !isTeacher) {
    return (
      <div className="timetable-container">
        <h2>Access Denied</h2>
      </div>
    );
  }

  const classes = metadata?.classes || [];
  const days = metadata?.days || [];
  const timings = schedule?.timings || metadata?.timings || [];
  const teacherNames = metadata?.teachers || [];
  const scheduledTeacherNames =
    metadata?.scheduledTeachers && metadata.scheduledTeachers.length > 0
      ? metadata.scheduledTeachers
      : teacherNames;
  const editClassSubjects = (editClass && metadata?.subjectsByClass[editClass]) || [];

  const getPeriods = (dayName: string, periodNum: number) =>
    (schedule?.periods || []).filter(
      (item) => item.dayOfWeek === dayName && item.periodNumber === periodNum
    );

  const selectStyle = {
    padding: "8px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    fontSize: "14px",
    background: "#ffffff",
  };

  const labelStyle = {
    fontSize: "13px",
    fontWeight: 600,
    color: "#334155",
  };

  const cardStyle = {
    padding: "16px 18px",
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "10px",
  };

  return (
    <div
      className="timetable-container"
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
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "16px",
          marginBottom: "20px",
        }}
      >
        <div>
          <h2 style={{ margin: "0 0 4px", fontSize: "22px", fontWeight: 700, color: "#0f172a" }}>
            Teacher Timetable
          </h2>
          <p style={{ margin: 0, fontSize: "14px", color: "#64748b" }}>
            Weekly Teaching Schedule • Monday to Saturday | Academic Year{" "}
            {schedule?.academicYear || metadata?.academicYear || "—"}
          </p>
        </div>

        {isAdmin && (
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <label style={labelStyle}>Select Teacher:</label>
            <select
              value={selectedTeacher}
              onChange={(e) => setSelectedTeacher(e.target.value)}
              style={selectStyle}
            >
              {scheduledTeacherNames.length === 0 ? (
                <option value="">No teachers in backend</option>
              ) : (
                scheduledTeacherNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))
              )}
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

      {!loading && teacherNames.length === 0 && !teacher && (
        <div
          style={{
            marginBottom: "16px",
            padding: "14px 16px",
            borderRadius: "8px",
            background: "#fffbeb",
            border: "1px solid #fde68a",
            color: "#92400e",
            fontSize: "13px",
            fontWeight: 600,
          }}
        >
          No teachers found in backend. Add teachers in Admin → Teachers first.
        </div>
      )}

      {/* Information */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "18px",
          padding: "12px 16px",
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: "10px",
          fontSize: "13px",
          color: "#475569",
        }}
      >
        <span>
          <strong style={{ color: "#0f172a" }}>Teacher:</strong> {teacher || "—"}
        </span>
        <span>•</span>
        <span>
          <strong style={{ color: "#0f172a" }}>Short Break:</strong>{" "}
          {schedule?.shortBreak || metadata?.shortBreak || "—"}
        </span>
        <span>•</span>
        <span>
          <strong style={{ color: "#0f172a" }}>Lunch Break:</strong>{" "}
          {schedule?.lunchBreak || metadata?.lunchBreak || "—"}
        </span>
      </div>

      {/* Summary Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "14px",
          marginBottom: "20px",
        }}
      >
        <div style={cardStyle}>
          <h3 style={{ margin: "0 0 4px", fontSize: "20px", color: "#4f46e5" }}>
            {schedule?.workingDays ?? 0} Days
          </h3>
          <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>Working Days</p>
        </div>

        <div style={cardStyle}>
          <h3 style={{ margin: "0 0 4px", fontSize: "20px", color: "#4f46e5" }}>
            {schedule?.totalPeriods ?? 0}
          </h3>
          <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>Scheduled Periods</p>
        </div>

        <div style={cardStyle}>
          <h3 style={{ margin: "0 0 4px", fontSize: "20px", color: "#4f46e5" }}>
            {schedule?.assignedClassCount ?? 0} Classes
          </h3>
          <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>Assigned Classes</p>
        </div>
      </div>

      {/* Weekly Schedule */}
      <h3 style={{ margin: "0 0 12px", fontSize: "16px", fontWeight: 700, color: "#0f172a" }}>
        Weekly Schedule
      </h3>

      {loading ? (
        <div style={{ padding: "32px", textAlign: "center", color: "#64748b", fontSize: "14px" }}>
          Loading teacher schedule from backend...
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table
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
                  Period / Timing
                </th>

                {days.map((d) => (
                  <th
                    key={d}
                    style={{ padding: "12px", border: "1px solid #3730a3", textAlign: "center" }}
                  >
                    {d}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {timings.map((time, periodIndex) => (
                <tr key={periodIndex}>
                  <th
                    style={{
                      padding: "10px",
                      background: "#eef2ff",
                      color: "#312e81",
                      border: "1px solid #e2e8f0",
                      textAlign: "left",
                      fontWeight: 600,
                    }}
                  >
                    <div>Period {periodIndex + 1}</div>
                    <div style={{ fontSize: "11px", fontWeight: 400 }}>{time}</div>
                  </th>

                  {days.map((dayName) => {
                    const periods = getPeriods(dayName, periodIndex + 1);

                    return (
                      <td
                        key={dayName}
                        style={{
                          padding: "10px",
                          border: "1px solid #e2e8f0",
                          textAlign: "center",
                          background: "#ffffff",
                        }}
                      >
                        {periods.length ? (
                          periods.map((item) => (
                            <div
                              key={`${item.className}-${item.periodNumber}`}
                              style={{
                                background: "#eef2ff",
                                padding: "8px",
                                margin: "3px",
                                borderRadius: "6px",
                                color: "#312e81",
                              }}
                            >
                              <b>{item.subject}</b>
                              <br />
                              {item.className} Class
                            </div>
                          ))
                        ) : (
                          <span style={{ color: "#64748b" }}>Free Period</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Admin Controls */}
      {isAdmin && metadata && (
        <>
          {/* 1. Edit Teacher Timetable */}
          <div
            style={{
              marginTop: "24px",
              padding: "20px",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
            }}
          >
            <h3 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 700, color: "#0f172a" }}>
              Edit Teacher Timetable ({teacher || "Select a Teacher"})
            </h3>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "14px",
                marginBottom: "16px",
              }}
            >
              <div>
                <label style={labelStyle}>Class (6th–10th)</label>
                <select
                  value={editClass}
                  onChange={(e) => {
                    const nextCls = e.target.value;
                    setEditClass(nextCls);
                    const nextSubs = metadata.subjectsByClass[nextCls] || [];
                    if (nextSubs.length > 0 && !nextSubs.includes(editSubject)) {
                      setEditSubject(nextSubs[0]);
                    }
                  }}
                  style={{ ...selectStyle, width: "100%", marginTop: "6px" }}
                >
                  {classes.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>Day</label>
                <select
                  value={editDay}
                  onChange={(e) => setEditDay(e.target.value)}
                  style={{ ...selectStyle, width: "100%", marginTop: "6px" }}
                >
                  {days.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>Period</label>
                <select
                  value={editPeriod}
                  onChange={(e) => setEditPeriod(e.target.value)}
                  style={{ ...selectStyle, width: "100%", marginTop: "6px" }}
                >
                  {timings.map((time, i) => (
                    <option key={i} value={i + 1}>
                      Period {i + 1} - {time}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>Subject</label>
                <select
                  value={editSubject}
                  onChange={(e) => setEditSubject(e.target.value)}
                  style={{ ...selectStyle, width: "100%", marginTop: "6px" }}
                >
                  {editClassSubjects.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
              <button
                type="button"
                disabled={saving || !teacher}
                onClick={handleSaveTeacherPeriod}
                style={{
                  padding: "9px 16px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#4f46e5",
                  color: "#ffffff",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: saving || !teacher ? "not-allowed" : "pointer",
                  opacity: saving || !teacher ? 0.6 : 1,
                }}
              >
                Assign / Update Period
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleRemoveTeacherPeriod}
                style={{
                  padding: "9px 16px",
                  borderRadius: "8px",
                  border: "1px solid #fecdd3",
                  background: "#fff1f2",
                  color: "#e11d48",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: saving ? "not-allowed" : "pointer",
                }}
              >
                Remove Period
              </button>
            </div>
          </div>

          {/* 2. Replace Left / Absent Teacher With Same Subject */}
          <div
            style={{
              marginTop: "20px",
              padding: "20px",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
            }}
          >
            <h3 style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: 700, color: "#0f172a" }}>
              Replace Left / Absent Teacher (Same Subject)
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: "13px", color: "#64748b" }}>
              If a teacher permanently leaves school, select the left teacher and assign a new teacher added by Admin to take over all their periods with the same subject(s).
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "14px",
                marginBottom: "16px",
              }}
            >
              <div>
                <label style={labelStyle}>Left / Absent Teacher</label>
                <select
                  value={absentTeacher}
                  onChange={(e) => {
                    setAbsentTeacher(e.target.value);
                    if (replacementTeacher === e.target.value) {
                      setReplacementTeacher("");
                    }
                  }}
                  style={{ ...selectStyle, width: "100%", marginTop: "6px" }}
                >
                  {scheduledTeacherNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>New Replacement Teacher (Admin Added)</label>
                <select
                  value={replacementTeacher}
                  onChange={(e) => setReplacementTeacher(e.target.value)}
                  style={{ ...selectStyle, width: "100%", marginTop: "6px" }}
                >
                  <option value="">Select Replacement Teacher</option>
                  {teacherNames
                    .filter((name) => name !== absentTeacher)
                    .map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              disabled={saving || !absentTeacher || !replacementTeacher}
              onClick={handleReplaceTeacher}
              style={{
                padding: "9px 16px",
                borderRadius: "8px",
                border: "none",
                background: "#0f766e",
                color: "#ffffff",
                fontSize: "13px",
                fontWeight: 600,
                cursor: saving || !absentTeacher || !replacementTeacher ? "not-allowed" : "pointer",
                opacity: saving || !absentTeacher || !replacementTeacher ? 0.6 : 1,
              }}
            >
              Replace Left Teacher (Same Subject)
            </button>
          </div>
        </>
      )}
    </div>
  );
}
