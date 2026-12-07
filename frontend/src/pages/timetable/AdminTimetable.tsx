import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createTimetableSlot,
  deleteTimetablePeriod,
  deleteTimetableSlot,
  editTimetableSlot,
  getAllClassTimetables,
  getClassTimetable,
  getTeacherSchedule,
  getTimetableMetadata,
  resetClassTimetable,
  type ClassTimetableResponse,
  type SubjectTeacherMapping,
  type TeacherScheduleResponse,
  type TimetableMetadataResponse,
  type TimetablePeriod,
} from "../../services/timetableApi";
import DownloadTimetableButton from "./DownloadTimetableButton";
import {
  downloadClassTimetablePdf,
  downloadTeacherTimetablePdf,
} from "./timetableDownload";
import "./timetable.css";
import "./StudentTimetable.css";

const ALLOWED_CLASSES = ["6th", "7th", "8th", "9th", "10th"];

const DEFAULT_PERIOD_TIMES: Record<number, { start: string; end: string }> = {
  1: { start: "09:00", end: "09:45" },
  2: { start: "09:45", end: "10:30" },
  3: { start: "10:30", end: "11:15" },
  4: { start: "11:30", end: "12:15" },
  5: { start: "12:15", end: "13:00" },
  6: { start: "13:45", end: "14:30" },
  7: { start: "14:30", end: "15:15" },
};

function parseMinutes(hhmm: string): number {
  const parts = hhmm.split(":");
  if (parts.length < 2) return Number.NaN;
  return Number(parts[0]) * 60 + Number(parts[1]);
}

function formatTime12(hhmm: string | undefined): string {
  if (!hhmm || !hhmm.includes(":")) return hhmm || "—";
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export default function AdminTimetable() {
  const [metadata, setMetadata] = useState<TimetableMetadataResponse | null>(null);
  const [selectedClass, setSelectedClass] = useState("6th");
  const [allTimetables, setAllTimetables] = useState<ClassTimetableResponse[]>([]);
  const [classTimetable, setClassTimetable] = useState<ClassTimetableResponse | null>(null);

  const [viewMode, setViewMode] = useState<"weekly" | "daily">("weekly");
  const [selectedViewDay, setSelectedViewDay] = useState("Monday");

  // Create / Edit Form state
  const [editingSlotId, setEditingSlotId] = useState<number | null>(null);
  const [formDay, setFormDay] = useState("Monday");
  const [formPeriod, setFormPeriod] = useState(1);
  const [formStartTime, setFormStartTime] = useState("09:00");
  const [formEndTime, setFormEndTime] = useState("09:45");
  const [formSubject, setFormSubject] = useState("");
  const [formTeacherName, setFormTeacherName] = useState("");

  // Optional Teacher Schedule Inspector (Read-only)
  const [activeTab, setActiveTab] = useState<"manage" | "teachers">("manage");
  const [inspectTeacher, setInspectTeacher] = useState("");
  const [teacherSchedule, setTeacherSchedule] = useState<TeacherScheduleResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const getPeriodDefaultTimes = useCallback(
    (periodNumber: number, meta?: TimetableMetadataResponse | null) => {
      const fromMeta = meta?.periodTimings?.find((pt) => pt.periodNumber === periodNumber);
      if (fromMeta) {
        return { start: fromMeta.startTime, end: fromMeta.endTime };
      }
      return DEFAULT_PERIOD_TIMES[periodNumber] || { start: "09:00", end: "09:45" };
    },
    []
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      getTimetableMetadata(),
      getAllClassTimetables(),
      getClassTimetable(selectedClass),
    ])
      .then(([meta, allClasses, currentClass]) => {
        if (!active) return;
        setError("");
        setMetadata(meta);
        setAllTimetables(Array.isArray(allClasses) ? allClasses : []);
        setClassTimetable(currentClass);

        const classList = (meta.classes || []).filter((c) => ALLOWED_CLASSES.includes(c));
        if (classList.length > 0 && !classList.includes(selectedClass)) {
          setSelectedClass(classList[0]);
        }

        const validSubjects = meta.subjectsByClass[selectedClass] || [];
        setFormSubject((prev) =>
          prev && validSubjects.includes(prev) ? prev : validSubjects[0] || ""
        );

        if (meta.days.length > 0) {
          setFormDay((prev) => (prev && meta.days.includes(prev) ? prev : meta.days[0]));
          setSelectedViewDay((prev) =>
            prev && meta.days.includes(prev) ? prev : meta.days[0]
          );
        }

        if (meta.teachers.length > 0) {
          setInspectTeacher((prev) =>
            prev && meta.teachers.includes(prev) ? prev : meta.teachers[0]
          );
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load timetable data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedClass]);

  useEffect(() => {
    if (activeTab !== "teachers" || !inspectTeacher) return;
    let active = true;
    getTeacherSchedule(inspectTeacher)
      .then((data) => {
        if (active) setTeacherSchedule(data);
      })
      .catch(() => {
        if (active) setTeacherSchedule(null);
      });
    return () => {
      active = false;
    };
  }, [activeTab, inspectTeacher, allTimetables]);

  const classes = useMemo(() => {
    const backendClasses = (metadata?.classes || []).filter((c) => ALLOWED_CLASSES.includes(c));
    return backendClasses.length > 0 ? backendClasses : ALLOWED_CLASSES;
  }, [metadata]);

  const days = metadata?.days || ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const periodTimings = useMemo(() => {
    if (metadata?.periodTimings && metadata.periodTimings.length > 0) {
      return metadata.periodTimings;
    }
    return [1, 2, 3, 4, 5, 6, 7].map((num) => ({
      periodNumber: num,
      startTime: DEFAULT_PERIOD_TIMES[num].start,
      endTime: DEFAULT_PERIOD_TIMES[num].end,
      timing: `${formatTime12(DEFAULT_PERIOD_TIMES[num].start)} - ${formatTime12(DEFAULT_PERIOD_TIMES[num].end)}`,
    }));
  }, [metadata]);

  const classSubjects = useMemo(
    () => (selectedClass && metadata?.subjectsByClass[selectedClass]) || [],
    [metadata, selectedClass]
  );

  const isFreePeriodSelected = formSubject === "Free Period";
  const isLibrarySelected = formSubject === "Library";

  // Automatic subject -> teacher resolution (Read-only, strictly from backend metadata)
  // Library resolves to the selected class's Class Teacher; Free Period has no teacher.
  const resolvedMapping: SubjectTeacherMapping | null = useMemo(() => {
    if (!formSubject || !metadata || formSubject === "Free Period") return null;
    const byClass = metadata.subjectMappingsByClass?.[selectedClass]?.[formSubject];
    if (byClass) {
      return byClass;
    }
    if (metadata.subjectTeacherMap && metadata.subjectTeacherMap[formSubject]) {
      return metadata.subjectTeacherMap[formSubject];
    }
    return (
      metadata.subjectMappings?.find(
        (m) => m.subject.toLowerCase() === formSubject.trim().toLowerCase()
      ) || null
    );
  }, [formSubject, metadata, selectedClass]);

  const matchingTeacherOptions = useMemo(() => {
    if (!metadata || !formSubject || isFreePeriodSelected) return [];
    const names =
      resolvedMapping?.matchingTeachers && resolvedMapping.matchingTeachers.length > 0
        ? resolvedMapping.matchingTeachers
        : resolvedMapping?.assigned && resolvedMapping.teacherName
          ? [resolvedMapping.teacherName]
          : [];

    const detailsByName = new Map(
      (metadata.teacherDetails || []).map((t) => [t.fullName.trim().toLowerCase(), t])
    );

    return names.map((name, idx) => {
      const detail = detailsByName.get(name.trim().toLowerCase());
      if (detail) return detail;
      return {
        id: idx === 0 && resolvedMapping?.teacherId != null ? resolvedMapping.teacherId : -(idx + 1),
        employeeCode: "",
        fullName: name,
        subjects: [],
        classTeacherFor: "",
      };
    });
  }, [isFreePeriodSelected, metadata, formSubject, resolvedMapping]);

  const getTeacherBusyClass = useCallback(
    (teacherId: number | null, teacherName: string): string => {
      const startMins = parseMinutes(formStartTime);
      const endMins = parseMinutes(formEndTime);
      for (const clsTable of allTimetables) {
        const dayRow = clsTable.days.find((d) => d.day.toLowerCase() === formDay.toLowerCase());
        if (!dayRow) continue;
        for (const slot of dayRow.periods) {
          if (!slot.subject) continue;
          if (editingSlotId !== null && slot.id === editingSlotId) continue;
          const slotTimes = getPeriodDefaultTimes(slot.periodNumber, metadata);
          const sStart = parseMinutes(slot.startTime || slotTimes.start);
          const sEnd = parseMinutes(slot.endTime || slotTimes.end);
          const overlaps =
            !Number.isNaN(startMins) &&
            !Number.isNaN(endMins) &&
            startMins < sEnd &&
            sStart < endMins;
          const samePeriod = slot.periodNumber === formPeriod;
          const matchesTeacher =
            (teacherId != null && teacherId > 0 && slot.teacherId != null && slot.teacherId === teacherId) ||
            (slot.effectiveTeacherName &&
              slot.effectiveTeacherName.trim().toLowerCase() === teacherName.trim().toLowerCase());
          if (matchesTeacher && (samePeriod || overlaps)) {
            return clsTable.className;
          }
        }
      }
      return "";
    },
    [allTimetables, editingSlotId, formDay, formEndTime, formPeriod, formStartTime, getPeriodDefaultTimes, metadata]
  );

  const selectedTeacherOption = useMemo(() => {
    if (isFreePeriodSelected || matchingTeacherOptions.length === 0) return null;
    const explicitMatch = matchingTeacherOptions.find(
      (t) => t.fullName.trim().toLowerCase() === formTeacherName.trim().toLowerCase()
    );
    if (explicitMatch) {
      return explicitMatch;
    }
    return (
      matchingTeacherOptions.find(
        (t) => !getTeacherBusyClass(t.id, t.fullName)
      ) || matchingTeacherOptions[0]
    );
  }, [formTeacherName, getTeacherBusyClass, isFreePeriodSelected, matchingTeacherOptions]);

  const assignedTeacherName = isFreePeriodSelected
    ? ""
    : selectedTeacherOption?.fullName || (resolvedMapping?.assigned ? resolvedMapping.teacherName : "");
  const assignedTeacherId = isFreePeriodSelected
    ? null
    : selectedTeacherOption && selectedTeacherOption.id > 0
      ? selectedTeacherOption.id
      : resolvedMapping?.assigned
        ? resolvedMapping.teacherId
        : null;

  const formatTeacherOptionLabel = useCallback(
    (teacher: (typeof matchingTeacherOptions)[number]) => {
      const busyClass = getTeacherBusyClass(teacher.id, teacher.fullName);
      let detail = "";
      if (isLibrarySelected) {
        detail = "Class Teacher";
      } else if (formSubject === "Science") {
        const scienceSubs = teacher.subjects.filter((s) =>
          ["science", "general science", "physics", "chemistry", "biology"].includes(s.toLowerCase())
        );
        detail = scienceSubs.join(", ");
      } else if (formSubject === "Social Studies") {
        const socialSubs = teacher.subjects.filter((s) =>
          ["social studies", "social", "history", "geography", "economics"].includes(s.toLowerCase())
        );
        detail = socialSubs.join(", ");
      }
      const base = detail ? `${teacher.fullName} (${detail})` : teacher.fullName;
      return busyClass ? `${base} — Busy in ${busyClass}` : base;
    },
    [formSubject, getTeacherBusyClass, isLibrarySelected]
  );

  // Client-side pre-validation before submission (Teacher, Class, and Time Overlap)
  const preSubmitValidationError = useMemo(() => {
    if (!formSubject) return "Please select a subject.";
    if (!isFreePeriodSelected && (!resolvedMapping || !resolvedMapping.assigned || !assignedTeacherName)) {
      if (isLibrarySelected) {
        return `No Class Teacher is assigned to Class ${selectedClass} in the database. Assign a Class Teacher in Teachers before scheduling Library.`;
      }
      return `No teacher is assigned to "${formSubject}" in the database. Assign a teacher to this subject in Teachers before scheduling.`;
    }

    const startMins = parseMinutes(formStartTime);
    const endMins = parseMinutes(formEndTime);
    if (Number.isNaN(startMins) || Number.isNaN(endMins) || endMins <= startMins) {
      return "End time must be strictly after Start time.";
    }

    for (const clsTable of allTimetables) {
      const dayRow = clsTable.days.find((d) => d.day.toLowerCase() === formDay.toLowerCase());
      if (!dayRow) continue;

      for (const slot of dayRow.periods) {
        if (!slot.subject) continue;
        if (editingSlotId !== null && slot.id === editingSlotId) continue;

        const slotTimes = getPeriodDefaultTimes(slot.periodNumber, metadata);
        const sStart = parseMinutes(slot.startTime || slotTimes.start);
        const sEnd = parseMinutes(slot.endTime || slotTimes.end);
        const overlaps = startMins < sEnd && sStart < endMins;
        const samePeriod = slot.periodNumber === formPeriod;

        if (clsTable.className.toLowerCase() === selectedClass.toLowerCase()) {
          if (samePeriod || overlaps) {
            return `Class conflict: Class ${selectedClass} already has "${slot.subject}" on ${formDay} Period ${slot.periodNumber} (${formatTime12(slot.startTime || slotTimes.start)} - ${formatTime12(slot.endTime || slotTimes.end)}). Click Edit on that cell to modify it.`;
          }
        }

        if (!isFreePeriodSelected) {
          const slotTeacherMatches =
            (assignedTeacherId != null && slot.teacherId != null && slot.teacherId === assignedTeacherId) ||
            (slot.effectiveTeacherName &&
              slot.effectiveTeacherName.trim().toLowerCase() === assignedTeacherName.trim().toLowerCase());

          if (slotTeacherMatches && (samePeriod || overlaps)) {
            return `Teacher conflict: ${assignedTeacherName} is already teaching Class ${clsTable.className} (${slot.subject}) on ${formDay} Period ${slot.periodNumber} (${formatTime12(slot.startTime || slotTimes.start)} - ${formatTime12(slot.endTime || slotTimes.end)}).`;
          }
        }
      }
    }

    return "";
  }, [
    allTimetables,
    assignedTeacherId,
    assignedTeacherName,
    editingSlotId,
    formDay,
    formEndTime,
    formPeriod,
    formStartTime,
    formSubject,
    getPeriodDefaultTimes,
    isFreePeriodSelected,
    isLibrarySelected,
    metadata,
    resolvedMapping,
    selectedClass,
  ]);

  const handleClassChange = (nextClass: string) => {
    setLoading(true);
    setEditingSlotId(null);
    setStatusMsg("");
    setError("");
    setSelectedClass(nextClass);
  };

  const handlePeriodChange = (periodNum: number) => {
    setFormPeriod(periodNum);
    const defaults = getPeriodDefaultTimes(periodNum, metadata);
    setFormStartTime(defaults.start);
    setFormEndTime(defaults.end);
  };

  const handleStartEditSlot = (period: TimetablePeriod) => {
    if (!period.id) return;
    const defaults = getPeriodDefaultTimes(period.periodNumber, metadata);
    setEditingSlotId(period.id);
    setFormDay(period.dayOfWeek);
    setFormPeriod(period.periodNumber);
    setFormStartTime(period.startTime || defaults.start);
    setFormEndTime(period.endTime || defaults.end);
    setFormSubject(period.subject);
    setFormTeacherName(period.teacherName || period.effectiveTeacherName || "");
    setError("");
    setStatusMsg(`Editing ${selectedClass} • ${period.dayOfWeek} Period ${period.periodNumber}.`);
  };

  const handlePickEmptySlot = (dayName: string, periodNumber: number) => {
    const defaults = getPeriodDefaultTimes(periodNumber, metadata);
    setEditingSlotId(null);
    setFormDay(dayName);
    setFormPeriod(periodNumber);
    setFormStartTime(defaults.start);
    setFormEndTime(defaults.end);
    setError("");
    setStatusMsg(`Selected ${selectedClass} • ${dayName} Period ${periodNumber} for assignment.`);
  };

  const handleCancelEdit = () => {
    setEditingSlotId(null);
    const defaults = getPeriodDefaultTimes(1, metadata);
    setFormPeriod(1);
    setFormStartTime(defaults.start);
    setFormEndTime(defaults.end);
    setStatusMsg("");
    setError("");
  };

  const handleSaveSlot = async () => {
    if (saving) return;
    if (preSubmitValidationError) {
      setError(preSubmitValidationError);
      return;
    }

    setSaving(true);
    setError("");
    setStatusMsg("");
    try {
      const payload = {
        className: selectedClass,
        dayOfWeek: formDay,
        periodNumber: formPeriod,
        startTime: formStartTime,
        endTime: formEndTime,
        subject: formSubject,
        teacherId: isFreePeriodSelected ? null : assignedTeacherId,
        teacherName: isFreePeriodSelected ? "" : assignedTeacherName,
      };

      const updatedClass =
        editingSlotId !== null
          ? await editTimetableSlot(editingSlotId, payload)
          : await createTimetableSlot(payload);

      setClassTimetable(updatedClass);
      const refreshedAll = await getAllClassTimetables();
      setAllTimetables(refreshedAll);

      const teacherSuffix = isFreePeriodSelected ? "No Teacher" : assignedTeacherName;
      setStatusMsg(
        editingSlotId !== null
          ? `Updated ${selectedClass} • ${formDay} Period ${formPeriod} (${formSubject} - ${teacherSuffix}).`
          : `Saved ${selectedClass} • ${formDay} Period ${formPeriod} (${formSubject} - ${teacherSuffix}).`
      );
      setEditingSlotId(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save timetable entry.";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSlot = async (period: TimetablePeriod) => {
    if (saving) return;
    if (!window.confirm(`Remove ${period.subject} on ${period.dayOfWeek} Period ${period.periodNumber} for Class ${selectedClass}?`)) {
      return;
    }

    setSaving(true);
    setError("");
    setStatusMsg("");
    try {
      const updated = period.id
        ? await deleteTimetableSlot(period.id)
        : await deleteTimetablePeriod(selectedClass, period.dayOfWeek, period.periodNumber);
      setClassTimetable(updated);
      const refreshedAll = await getAllClassTimetables();
      setAllTimetables(refreshedAll);
      if (editingSlotId === period.id) {
        setEditingSlotId(null);
      }
      setStatusMsg(`Deleted ${selectedClass} • ${period.dayOfWeek} Period ${period.periodNumber}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete period.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetClass = async () => {
    if (saving) return;
    if (!window.confirm(`Clear all scheduled periods for Class ${selectedClass}?`)) return;
    setSaving(true);
    setError("");
    setStatusMsg("");
    try {
      const cleared = await resetClassTimetable(selectedClass);
      setClassTimetable(cleared);
      const refreshedAll = await getAllClassTimetables();
      setAllTimetables(refreshedAll);
      setEditingSlotId(null);
      setStatusMsg(`Cleared all periods for Class ${selectedClass}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to clear timetable.");
    } finally {
      setSaving(false);
    }
  };

  const selectedDayPeriods = useMemo(() => {
    if (!classTimetable) return [];
    return (
      classTimetable.days.find((d) => d.day.toLowerCase() === selectedViewDay.toLowerCase())?.periods || []
    );
  }, [classTimetable, selectedViewDay]);

  return (
    <div className="student-timetable timetable-container">
      {/* Header */}
      <div className="timetable-heading">
        <div>
          <h2>Timetable Management</h2>
          <p>
            Classes 6th–10th (No Sections) • Academic Year{" "}
            {classTimetable?.academicYear || metadata?.academicYear || "—"}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <div style={{ display: "inline-flex", background: "#f1f5f9", padding: "4px", borderRadius: "8px", gap: "4px" }}>
            <button
              type="button"
              onClick={() => setActiveTab("manage")}
              style={{
                padding: "7px 14px",
                borderRadius: "6px",
                border: "none",
                background: activeTab === "manage" ? "#312e81" : "transparent",
                color: activeTab === "manage" ? "#ffffff" : "#475569",
                fontWeight: 600,
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              Class Timetables
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("teachers")}
              style={{
                padding: "7px 14px",
                borderRadius: "6px",
                border: "none",
                background: activeTab === "teachers" ? "#312e81" : "transparent",
                color: activeTab === "teachers" ? "#ffffff" : "#475569",
                fontWeight: 600,
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              Teacher Schedules
            </button>
          </div>

          {activeTab === "manage" && (
            <div className="class-selector">
              <label htmlFor="admin-class-select" style={{ fontSize: "12px", fontWeight: 600, color: "#334155" }}>
                Select Class
              </label>
              <select
                id="admin-class-select"
                value={selectedClass}
                onChange={(e) => handleClassChange(e.target.value)}
              >
                {classes.map((c) => (
                  <option key={c} value={c}>
                    Class {c}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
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
          role="status"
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

      {activeTab === "manage" ? (
        <>
          {/* Class Metadata Summary */}
          <div className="timetable-info">
            <div>
              <span>Selected Class</span>
              <strong>Class {selectedClass}</strong>
            </div>
            <div>
              <span>Short Break</span>
              <strong>{classTimetable?.shortBreak || metadata?.shortBreak || "—"}</strong>
            </div>
            <div>
              <span>Lunch Break</span>
              <strong>{classTimetable?.lunchBreak || metadata?.lunchBreak || "—"}</strong>
            </div>
          </div>

          {/* Assign / Edit Period Card */}
          <div className="admin-panel" style={{ marginTop: 0, marginBottom: "22px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "12px" }}>
              <h3 style={{ margin: 0 }}>
                {editingSlotId !== null
                  ? `Edit Period Entry — Class ${selectedClass}`
                  : `Assign Period Entry — Class ${selectedClass}`}
              </h3>
              {editingSlotId !== null && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#334155",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                gap: "14px",
                marginBottom: "14px",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label htmlFor="form-day" style={{ fontSize: "12px", fontWeight: 600, color: "#334155" }}>
                  Day
                </label>
                <select
                  id="form-day"
                  value={formDay}
                  onChange={(e) => setFormDay(e.target.value)}
                  style={{ padding: "9px 10px", border: "1px solid #cbd5e1", borderRadius: "8px", background: "#fff" }}
                >
                  {days.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label htmlFor="form-period" style={{ fontSize: "12px", fontWeight: 600, color: "#334155" }}>
                  Period
                </label>
                <select
                  id="form-period"
                  value={formPeriod}
                  onChange={(e) => handlePeriodChange(Number(e.target.value))}
                  style={{ padding: "9px 10px", border: "1px solid #cbd5e1", borderRadius: "8px", background: "#fff" }}
                >
                  {periodTimings.map((pt) => (
                    <option key={pt.periodNumber} value={pt.periodNumber}>
                      Period {pt.periodNumber} ({pt.timing})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label htmlFor="form-start-time" style={{ fontSize: "12px", fontWeight: 600, color: "#334155" }}>
                  Start Time
                </label>
                <input
                  id="form-start-time"
                  type="time"
                  value={formStartTime}
                  onChange={(e) => setFormStartTime(e.target.value)}
                  style={{ padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: "8px", background: "#fff" }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label htmlFor="form-end-time" style={{ fontSize: "12px", fontWeight: 600, color: "#334155" }}>
                  End Time
                </label>
                <input
                  id="form-end-time"
                  type="time"
                  value={formEndTime}
                  onChange={(e) => setFormEndTime(e.target.value)}
                  style={{ padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: "8px", background: "#fff" }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label htmlFor="form-subject" style={{ fontSize: "12px", fontWeight: 600, color: "#334155" }}>
                  Subject
                </label>
                <select
                  id="form-subject"
                  value={formSubject}
                  onChange={(e) => {
                    setFormSubject(e.target.value);
                    setFormTeacherName("");
                  }}
                  style={{ padding: "9px 10px", border: "1px solid #cbd5e1", borderRadius: "8px", background: "#fff" }}
                >
                  {classSubjects.map((subj) => {
                    const m =
                      metadata?.subjectMappingsByClass?.[selectedClass]?.[subj] ||
                      metadata?.subjectTeacherMap?.[subj];
                    const matchCount = m?.matchingTeachers?.length ?? (m?.assigned ? 1 : 0);
                    const optionSuffix =
                      subj === "Free Period"
                        ? "(No Teacher)"
                        : subj === "Library"
                          ? m?.assigned
                            ? matchCount > 1
                              ? `(${matchCount} Class Teachers)`
                              : `(${m.teacherName} - Class Teacher)`
                            : "(No Class Teacher)"
                          : m?.assigned
                            ? matchCount > 1
                              ? `(${matchCount} teachers)`
                              : `(${m.teacherName})`
                            : "(No Teacher)";
                    return (
                      <option key={subj} value={subj}>
                        {subj} {optionSuffix}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label
                  htmlFor={matchingTeacherOptions.length > 1 ? "form-teacher-select" : "form-teacher-readonly"}
                  style={{ fontSize: "12px", fontWeight: 600, color: "#334155" }}
                >
                  {isLibrarySelected
                    ? matchingTeacherOptions.length > 1
                      ? "Class Teacher"
                      : "Class Teacher (Auto)"
                    : matchingTeacherOptions.length > 1
                      ? "Assigned Teacher"
                      : "Assigned Teacher (Auto)"}
                </label>
                {!isFreePeriodSelected && matchingTeacherOptions.length > 1 ? (
                  <select
                    id="form-teacher-select"
                    value={assignedTeacherName}
                    onChange={(e) => setFormTeacherName(e.target.value)}
                    style={{
                      padding: "9px 10px",
                      border: "1px solid #cbd5e1",
                      borderRadius: "8px",
                      background: "#ffffff",
                      color: "#0f172a",
                      fontWeight: 600,
                    }}
                  >
                    {matchingTeacherOptions.map((teacher) => (
                      <option key={`${teacher.id}-${teacher.fullName}`} value={teacher.fullName}>
                        {formatTeacherOptionLabel(teacher)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="form-teacher-readonly"
                    type="text"
                    readOnly
                    value={
                      isFreePeriodSelected
                        ? "No Teacher (Free Period)"
                        : assignedTeacherName
                          ? isLibrarySelected
                            ? `${assignedTeacherName} (Class Teacher)`
                            : assignedTeacherName
                          : isLibrarySelected
                            ? `No Class Teacher for Class ${selectedClass}`
                            : formSubject
                              ? "No assigned teacher in database"
                              : "Select a subject"
                    }
                    style={{
                      padding: "9px 10px",
                      border: isFreePeriodSelected || assignedTeacherName ? "1px solid #cbd5e1" : "1px solid #fda4af",
                      borderRadius: "8px",
                      background: isFreePeriodSelected || assignedTeacherName ? "#f1f5f9" : "#fff1f2",
                      color: isFreePeriodSelected || assignedTeacherName ? "#0f172a" : "#be123c",
                      fontWeight: 600,
                      cursor: "not-allowed",
                    }}
                  />
                )}
              </div>
            </div>

            {preSubmitValidationError && (
              <div
                style={{
                  marginBottom: "14px",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  background: "#fffbeb",
                  border: "1px solid #fde68a",
                  color: "#92400e",
                  fontSize: "13px",
                  fontWeight: 600,
                }}
              >
                {preSubmitValidationError}
              </div>
            )}

            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
              <button
                type="button"
                disabled={saving || Boolean(preSubmitValidationError)}
                onClick={() => void handleSaveSlot()}
                style={{
                  padding: "10px 18px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#4f46e5",
                  color: "#ffffff",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: saving || Boolean(preSubmitValidationError) ? "not-allowed" : "pointer",
                  opacity: saving || Boolean(preSubmitValidationError) ? 0.55 : 1,
                }}
              >
                {saving
                  ? "Saving..."
                  : editingSlotId !== null
                    ? "Save Changes"
                    : "Save Period Assignment"}
              </button>

              <button
                type="button"
                className="reset-button"
                disabled={saving}
                onClick={() => void handleResetClass()}
                style={{ fontSize: "13px", padding: "10px 16px" }}
              >
                Clear Class {selectedClass} Timetable
              </button>
            </div>
          </div>

          {/* Weekly vs Daily View Controls */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "14px" }}>
            <h3 style={{ margin: 0, color: "#0f172a" }}>
              Class {selectedClass} — {viewMode === "weekly" ? "Weekly Timetable" : `${selectedViewDay} Schedule`}
            </h3>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              {viewMode === "daily" && (
                <select
                  value={selectedViewDay}
                  onChange={(e) => setSelectedViewDay(e.target.value)}
                  style={{ padding: "7px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", background: "#fff" }}
                >
                  {days.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              )}
              <div style={{ display: "inline-flex", background: "#f1f5f9", padding: "4px", borderRadius: "8px", gap: "4px" }}>
                <button
                  type="button"
                  onClick={() => setViewMode("weekly")}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "6px",
                    border: "none",
                    background: viewMode === "weekly" ? "#4f46e5" : "transparent",
                    color: viewMode === "weekly" ? "#fff" : "#475569",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Weekly View
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("daily")}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "6px",
                    border: "none",
                    background: viewMode === "daily" ? "#4f46e5" : "transparent",
                    color: viewMode === "daily" ? "#fff" : "#475569",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Daily View
                </button>
              </div>
              <DownloadTimetableButton
                disabled={loading || !classTimetable}
                onClick={() => {
                  if (classTimetable) {
                    downloadClassTimetablePdf(classTimetable, {
                      viewMode,
                      selectedDay: selectedViewDay,
                      periodTimings,
                    });
                  }
                }}
              />
            </div>
          </div>

          {loading ? (
            <div style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>
              Loading timetable...
            </div>
          ) : viewMode === "weekly" && classTimetable ? (
            <div className="timetable-table-container">
              <table className="timetable-table">
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>Day</th>
                    {periodTimings.map((pt) => (
                      <th key={pt.periodNumber}>
                        <div>Period {pt.periodNumber}</div>
                        <small>{pt.timing}</small>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {classTimetable.days.map((row) => (
                    <tr key={row.day}>
                      <th className="day-cell">{row.day}</th>
                      {row.periods.map((period) => (
                        <td key={period.periodNumber} style={{ verticalAlign: "top" }}>
                          {period.subject ? (
                            <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "center" }}>
                              <div className="subject-name">{period.subject}</div>
                              <div className="teacher-name">
                                {period.subject === "Free Period"
                                  ? "No Teacher"
                                  : period.effectiveTeacherName || "Unassigned"}
                              </div>
                              {(period.startTime || period.endTime) && (
                                <div style={{ fontSize: "11px", color: "#475569" }}>
                                  {formatTime12(period.startTime)} – {formatTime12(period.endTime)}
                                </div>
                              )}
                              <div style={{ display: "flex", gap: "6px", marginTop: "4px" }}>
                                <button
                                  type="button"
                                  onClick={() => handleStartEditSlot(period)}
                                  style={{
                                    padding: "3px 8px",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                    borderRadius: "5px",
                                    border: "1px solid #c7d2fe",
                                    background: "#eef2ff",
                                    color: "#3730a3",
                                    cursor: "pointer",
                                  }}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteSlot(period)}
                                  style={{
                                    padding: "3px 8px",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                    borderRadius: "5px",
                                    border: "1px solid #fecdd3",
                                    background: "#fff1f2",
                                    color: "#be123c",
                                    cursor: "pointer",
                                  }}
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handlePickEmptySlot(row.day, period.periodNumber)}
                              style={{
                                padding: "6px 10px",
                                fontSize: "11px",
                                borderRadius: "6px",
                                border: "1px dashed #cbd5e1",
                                background: "transparent",
                                color: "#64748b",
                                cursor: "pointer",
                              }}
                            >
                              + Assign
                            </button>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="timetable-table-container">
              <table className="timetable-table">
                <thead>
                  <tr>
                    <th>Period</th>
                    <th>Start Time</th>
                    <th>End Time</th>
                    <th>Subject</th>
                    <th>Teacher</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedDayPeriods.map((period) => (
                    <tr key={period.periodNumber}>
                      <td>Period {period.periodNumber}</td>
                      <td>{formatTime12(period.startTime)}</td>
                      <td>{formatTime12(period.endTime)}</td>
                      <td>
                        <strong>{period.subject || "— Free Period —"}</strong>
                      </td>
                      <td>
                        {period.subject === "Free Period"
                          ? "No Teacher"
                          : period.effectiveTeacherName || "—"}
                      </td>
                      <td>
                        {period.subject ? (
                          <div style={{ display: "flex", gap: "8px", justifyContent: "center" }}>
                            <button
                              type="button"
                              onClick={() => handleStartEditSlot(period)}
                              style={{
                                padding: "4px 10px",
                                borderRadius: "6px",
                                border: "1px solid #c7d2fe",
                                background: "#eef2ff",
                                color: "#3730a3",
                                fontSize: "12px",
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteSlot(period)}
                              style={{
                                padding: "4px 10px",
                                borderRadius: "6px",
                                border: "1px solid #fecdd3",
                                background: "#fff1f2",
                                color: "#be123c",
                                fontSize: "12px",
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handlePickEmptySlot(selectedViewDay, period.periodNumber)}
                            style={{
                              padding: "4px 10px",
                              borderRadius: "6px",
                              border: "1px dashed #cbd5e1",
                              background: "transparent",
                              color: "#475569",
                              fontSize: "12px",
                              cursor: "pointer",
                            }}
                          >
                            + Assign
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        /* Read-Only Teacher Schedule Inspector for Admin */
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
            <h3 style={{ margin: 0, color: "#0f172a" }}>
              Teacher Schedule Overview {inspectTeacher ? `— ${inspectTeacher}` : ""}
            </h3>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <label htmlFor="inspect-teacher-select" style={{ fontSize: "13px", fontWeight: 600 }}>
                Teacher:
              </label>
              <select
                id="inspect-teacher-select"
                value={inspectTeacher}
                onChange={(e) => setInspectTeacher(e.target.value)}
                style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", background: "#fff" }}
              >
                {(metadata?.teachers || []).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <DownloadTimetableButton
                disabled={!teacherSchedule || teacherSchedule.periods.length === 0}
                onClick={() => {
                  if (teacherSchedule) {
                    downloadTeacherTimetablePdf(teacherSchedule, { viewMode: "list" });
                  }
                }}
              />
            </div>
          </div>

          {!teacherSchedule || teacherSchedule.periods.length === 0 ? (
            <div
              style={{
                padding: "28px",
                textAlign: "center",
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                color: "#64748b",
              }}
            >
              No timetable periods assigned to {inspectTeacher || "this teacher"} yet.
            </div>
          ) : (
            <div className="timetable-table-container">
              <table className="timetable-table">
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Period</th>
                    <th>Start Time</th>
                    <th>End Time</th>
                    <th>Class</th>
                    <th>Subject</th>
                  </tr>
                </thead>
                <tbody>
                  {teacherSchedule.periods.map((item, idx) => (
                    <tr key={`${item.dayOfWeek}-${item.periodNumber}-${item.className}-${idx}`}>
                      <th className="day-cell">{item.dayOfWeek}</th>
                      <td>Period {item.periodNumber}</td>
                      <td>{formatTime12(item.startTime) || item.timing}</td>
                      <td>{formatTime12(item.endTime) || "—"}</td>
                      <td><strong>{item.className}</strong></td>
                      <td>{item.subject}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
