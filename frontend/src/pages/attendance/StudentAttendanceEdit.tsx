import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  MessageSquare,
  RotateCcw,
  Save,
  Search,
  Users,
  X,
  XCircle,
} from "lucide-react";
import type {
  Attendance,
  AttendanceConcern,
  AttendanceCorrectionAudit,
  AttendanceFilter,
  AttendanceStatus,
  ConcernStatus,
} from "../../types/attendance";
import {
  correctAttendanceFromConcernApi,
  getClassAttendanceApi,
  getConcernAuditHistoryApi,
  getMonthlyAttendanceReportApi,
  getStudentAttendanceHistory,
  getTeacherAssignedClassApi,
  getTeacherAttendanceConcernsApi,
  saveAttendanceApi,
  updateAttendanceConcernApi,
  type AttendanceRecord,
  type MonthlyReportData,
  type MonthlyStudentReportItem,
} from "../../services/attendanceService";
import "./attendance.css";

const MONTH_OPTIONS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

type SortOptionKey =
  | "name_asc"
  | "name_desc"
  | "id_asc"
  | "id_desc"
  | "percentage_desc"
  | "percentage_asc"
  | "present_desc"
  | "present_asc"
  | "absent_desc"
  | "absent_asc";

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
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

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function compareRollOrId(a: MonthlyStudentReportItem, b: MonthlyStudentReportItem): number {
  const cmp = a.rollNo.localeCompare(b.rollNo, undefined, {
    numeric: true,
    sensitivity: "base",
  });
  return cmp !== 0 ? cmp : a.studentId - b.studentId;
}

function AttendanceManagement() {
  const now = useMemo(() => new Date(), []);
  const currentYear = now.getFullYear();
  const currentMonthNum = now.getMonth() + 1;

  const yearOptions = useMemo(() => {
    const years: number[] = [];
    for (let y = currentYear - 3; y <= currentYear + 1; y++) {
      years.push(y);
    }
    return years;
  }, [currentYear]);

  // Teacher assigned class state
  const [assignedClass, setAssignedClass] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [classAssignLoading, setClassAssignLoading] = useState(true);
  const [classAssignError, setClassAssignError] = useState("");

  // Daily attendance state
  const [students, setStudents] = useState<Attendance[]>([]);
  const [selectedDate, setSelectedDate] = useState(formatLocalDate(new Date()));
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

  // Main 4-tab navigation & Daily Attendance search/sort/checkbox/pagination
  const [activeMainTab, setActiveMainTab] = useState<
    "DAILY" | "ALERTS" | "CONCERNS" | "REPORT"
  >("DAILY");
  const [dailySearch, setDailySearch] = useState("");
  const [dailySort, setDailySort] = useState<
    "roll_asc" | "roll_desc" | "name_asc" | "name_desc" | "pct_desc" | "pct_asc"
  >("roll_asc");
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;

  // Monthly report state
  const [reportMonthNum, setReportMonthNum] = useState<number>(currentMonthNum);
  const [reportYear, setReportYear] = useState<number>(currentYear);
  const [monthlyReport, setMonthlyReport] = useState<MonthlyReportData | null>(
    null
  );
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportSearch, setReportSearch] = useState("");
  const [reportSort, setReportSort] = useState<SortOptionKey>("id_asc");

  // Teacher concern management state
  const [concerns, setConcerns] = useState<AttendanceConcern[]>([]);
  const [concernsLoading, setConcernsLoading] = useState(false);
  const [concernsError, setConcernsError] = useState("");
  const [concernStatusFilter, setConcernStatusFilter] = useState<
    "ALL" | ConcernStatus
  >("ALL");
  const [activeConcern, setActiveConcern] = useState<AttendanceConcern | null>(
    null
  );
  const [teacherResponseText, setTeacherResponseText] = useState("");
  const [concernActionLoading, setConcernActionLoading] = useState(false);
  const [concernActionError, setConcernActionError] = useState("");
  const [concernActionSuccess, setConcernActionSuccess] = useState("");
  const [showCorrectConfirm, setShowCorrectConfirm] = useState(false);
  const [correctionReason, setCorrectionReason] = useState("");
  const [auditHistory, setAuditHistory] = useState<AttendanceCorrectionAudit[]>(
    []
  );

  // Student calendar modal state
  const [calendarStudent, setCalendarStudent] = useState<Attendance | null>(
    null
  );
  const [calendarMonth, setCalendarMonth] = useState<Date>(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );
  const [calendarTab, setCalendarTab] = useState<
    "MONTHLY" | "HISTORY" | "CONCERNS"
  >("MONTHLY");
  const [calendarHistory, setCalendarHistory] = useState<AttendanceRecord[]>(
    []
  );
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarError, setCalendarError] = useState("");
  const [calendarSelectedDate, setCalendarSelectedDate] = useState<
    string | null
  >(null);

  const openStudentCalendarModal = (student: Attendance) => {
    setCalendarStudent(student);
    setCalendarMonth(
      new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    );
    setCalendarTab("MONTHLY");
    setCalendarSelectedDate(formatLocalDate(new Date()));
    setCalendarLoading(true);
    setCalendarError("");

    getStudentAttendanceHistory(student.studentId)
      .then((records) => {
        setCalendarHistory(records);
      })
      .catch((err: unknown) => {
        setCalendarHistory([]);
        setCalendarError(
          err instanceof Error
            ? err.message
            : "Unable to load student attendance history."
        );
      })
      .finally(() => {
        setCalendarLoading(false);
      });
  };

  const closeStudentCalendarModal = () => {
    setCalendarStudent(null);
    setCalendarHistory([]);
    setCalendarError("");
    setCalendarSelectedDate(null);
  };

  // Load assigned class on mount
  useEffect(() => {
    let active = true;
    setClassAssignLoading(true);
    setClassAssignError("");

    getTeacherAssignedClassApi()
      .then((info) => {
        if (!active) return;
        setTeacherName(info.teacherName || "");
        if (info.hasAssignedClass && info.assignedClass) {
          setAssignedClass(info.assignedClass);
        } else {
          setAssignedClass("");
          setClassAssignError(
            info.message ||
              "No class has been assigned to your account. Please contact the administrator."
          );
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setAssignedClass("");
        setClassAssignError(
          err instanceof Error
            ? err.message
            : "No class has been assigned to your account. Please contact the administrator."
        );
      })
      .finally(() => {
        if (active) setClassAssignLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const fetchMonthlyReport = useCallback(
    async (targetClass: string, monthNum: number, yearNum: number) => {
      if (!targetClass) return;

      const formattedMonth = `${yearNum}-${String(monthNum).padStart(2, "0")}`;
      try {
        setReportLoading(true);
        setReportError("");
        const data = await getMonthlyAttendanceReportApi(
          targetClass,
          formattedMonth,
          yearNum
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
    },
    []
  );

  const loadTeacherConcerns = useCallback(async () => {
    if (!assignedClass) return;
    try {
      setConcernsLoading(true);
      setConcernsError("");
      const data = await getTeacherAttendanceConcernsApi();
      setConcerns(data);
    } catch (err: unknown) {
      setConcernsError(
        err instanceof Error
          ? err.message
          : "Unable to load student attendance concerns."
      );
    } finally {
      setConcernsLoading(false);
    }
  }, [assignedClass]);

  // Auto-load monthly report & concerns when assignedClass or month/year changes
  useEffect(() => {
    if (!assignedClass) return;
    void fetchMonthlyReport(assignedClass, reportMonthNum, reportYear);
  }, [assignedClass, reportMonthNum, reportYear, fetchMonthlyReport]);

  useEffect(() => {
    if (!assignedClass) return;
    void loadTeacherConcerns();
  }, [assignedClass, loadTeacherConcerns]);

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

  // LOAD STUDENTS WHEN ASSIGNED CLASS OR DATE CHANGES
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;

      if (!assignedClass || !selectedDate) {
        setStudents([]);
        setInvalidRollNumbers([]);
        setLoading(false);
        setLoadError("");
        return;
      }

      setLoading(true);
      setLoadError("");

      getClassAttendanceApi(assignedClass, selectedDate)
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
                : "Failed to load students for your assigned class."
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
  }, [assignedClass, selectedDate]);

  // FILTER & SORT STUDENTS (DAILY)
  const filteredStudents = useMemo(() => {
    const q = dailySearch.trim().toLowerCase();
    const list = students.filter((student) => {
      const matchesStatus =
        attendanceFilter === "ALL" || student.status === attendanceFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        student.studentName.toLowerCase().includes(q) ||
        student.rollNo.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      switch (dailySort) {
        case "roll_asc":
          return a.rollNo.localeCompare(b.rollNo, undefined, {
            numeric: true,
            sensitivity: "base",
          });
        case "roll_desc":
          return b.rollNo.localeCompare(a.rollNo, undefined, {
            numeric: true,
            sensitivity: "base",
          });
        case "name_asc":
          return a.studentName.localeCompare(b.studentName, undefined, {
            sensitivity: "base",
          });
        case "name_desc":
          return b.studentName.localeCompare(a.studentName, undefined, {
            sensitivity: "base",
          });
        case "pct_desc":
          return b.attendancePercentage - a.attendancePercentage;
        case "pct_asc":
          return a.attendancePercentage - b.attendancePercentage;
        default:
          return 0;
      }
    });
  }, [students, attendanceFilter, dailySearch, dailySort]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStartIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedStudents = filteredStudents.slice(
    pageStartIndex,
    pageStartIndex + PAGE_SIZE
  );
  const showingFrom = filteredStudents.length === 0 ? 0 : pageStartIndex + 1;
  const showingTo = Math.min(
    pageStartIndex + PAGE_SIZE,
    filteredStudents.length
  );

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
    if (!assignedClass) {
      alert(
        "No class has been assigned to your account. Please contact the administrator."
      );
      return;
    }

    if (!selectedDate) {
      alert("Please select an attendance date.");
      return;
    }

    if (students.length === 0) {
      alert("No students available for your assigned class.");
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
          `Invalid roll number(s) for ${assignedClass}: ${invalid.join(", ")}`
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
        assignedClass,
        selectedDate
      );
      setStudents(refreshedStudents);
      setSaved(true);
      void fetchMonthlyReport(assignedClass, reportMonthNum, reportYear);
    } catch (error: unknown) {
      alert(
        error instanceof Error
          ? error.message
          : "Unable to save attendance. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // FILTERED & SORTED MONTHLY REPORT STUDENTS
  const displayedReportStudents = useMemo(() => {
    if (!monthlyReport?.students) return [];
    const query = reportSearch.trim().toLowerCase();

    const filtered = monthlyReport.students.filter((s) => {
      if (!query) return true;
      return (
        s.studentName.toLowerCase().includes(query) ||
        s.rollNo.toLowerCase().includes(query) ||
        String(s.studentId).includes(query)
      );
    });

    return [...filtered].sort((a, b) => {
      switch (reportSort) {
        case "name_asc":
          return a.studentName.localeCompare(b.studentName, undefined, {
            sensitivity: "base",
          });
        case "name_desc":
          return b.studentName.localeCompare(a.studentName, undefined, {
            sensitivity: "base",
          });
        case "id_asc":
          return compareRollOrId(a, b);
        case "id_desc":
          return compareRollOrId(b, a);
        case "percentage_desc":
          return (
            Number(b.attendancePercentage) - Number(a.attendancePercentage) ||
            compareRollOrId(a, b)
          );
        case "percentage_asc":
          return (
            Number(a.attendancePercentage) - Number(b.attendancePercentage) ||
            compareRollOrId(a, b)
          );
        case "present_desc":
          return Number(b.presentDays) - Number(a.presentDays) || compareRollOrId(a, b);
        case "present_asc":
          return Number(a.presentDays) - Number(b.presentDays) || compareRollOrId(a, b);
        case "absent_desc":
          return Number(b.absentDays) - Number(a.absentDays) || compareRollOrId(a, b);
        case "absent_asc":
          return Number(a.absentDays) - Number(b.absentDays) || compareRollOrId(a, b);
        default:
          return 0;
      }
    });
  }, [monthlyReport, reportSearch, reportSort]);

  const toggleHeaderSort = (
    ascKey: SortOptionKey,
    descKey: SortOptionKey
  ) => {
    setReportSort((prev) => (prev === ascKey ? descKey : ascKey));
  };

  const renderSortIndicator = (ascKey: SortOptionKey, descKey: SortOptionKey) => {
    if (reportSort === ascKey) return " ▲";
    if (reportSort === descKey) return " ▼";
    return " ⇅";
  };

  const handleResetReportFilters = () => {
    setReportMonthNum(currentMonthNum);
    setReportYear(currentYear);
    setReportSearch("");
    setReportSort("id_asc");
  };

  const handleExportCsv = () => {
    if (!monthlyReport || displayedReportStudents.length === 0) return;

    const monthLabel =
      MONTH_OPTIONS.find((m) => m.value === reportMonthNum)?.label ||
      String(reportMonthNum);

    const headers = [
      "Student ID / Roll Number",
      "Student Name",
      "Class",
      "Month",
      "Year",
      "Total Marked Days",
      "Present Days",
      "Absent Days",
      "Attendance Percentage",
    ];

    const rows = displayedReportStudents.map((s) =>
      [
        escapeCsvCell(s.rollNo),
        escapeCsvCell(s.studentName),
        escapeCsvCell(s.className || monthlyReport.className),
        escapeCsvCell(monthLabel),
        escapeCsvCell(reportYear),
        escapeCsvCell(s.totalWorkingDays),
        escapeCsvCell(s.presentDays),
        escapeCsvCell(s.absentDays),
        escapeCsvCell(`${s.attendancePercentage}%`),
      ].join(",")
    );

    const csvContent = [headers.join(","), ...rows].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `attendance-report-${assignedClass.replace(/\s+/g, "_")}-${reportYear}-${String(reportMonthNum).padStart(2, "0")}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // CONCERN MANAGEMENT HANDLERS
  const filteredConcerns = useMemo(() => {
    if (concernStatusFilter === "ALL") return concerns;
    return concerns.filter((c) => c.concernStatus === concernStatusFilter);
  }, [concerns, concernStatusFilter]);

  const openConcernModal = (concern: AttendanceConcern) => {
    setActiveConcern(concern);
    setTeacherResponseText(concern.teacherResponse || "");
    setConcernActionError("");
    setShowCorrectConfirm(false);
    setCorrectionReason("");
    setAuditHistory([]);

    getConcernAuditHistoryApi(concern.id)
      .then((history) => setAuditHistory(history))
      .catch(() => setAuditHistory([]));
  };

  const closeConcernModal = () => {
    if (concernActionLoading) return;
    setActiveConcern(null);
    setShowCorrectConfirm(false);
    setConcernActionError("");
  };

  const handleUpdateConcernStatus = async (
    newStatus: Exclude<ConcernStatus, "PENDING">
  ) => {
    if (!activeConcern) return;
    try {
      setConcernActionLoading(true);
      setConcernActionError("");
      const updated = await updateAttendanceConcernApi(
        activeConcern.id,
        newStatus,
        teacherResponseText.trim() || undefined
      );
      setConcerns((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
      setActiveConcern(updated);
      setConcernActionSuccess(
        `Concern ${updated.concernRef} marked as ${formatConcernStatusLabel(updated.concernStatus)}.`
      );
    } catch (err: unknown) {
      setConcernActionError(
        err instanceof Error ? err.message : "Failed to update concern status."
      );
    } finally {
      setConcernActionLoading(false);
    }
  };

  const handleConfirmAttendanceCorrection = async () => {
    if (!activeConcern) return;
    if (!correctionReason.trim()) {
      setConcernActionError("Please enter a correction reason for the audit log.");
      return;
    }

    try {
      setConcernActionLoading(true);
      setConcernActionError("");
      const updated = await correctAttendanceFromConcernApi(
        activeConcern.id,
        correctionReason.trim(),
        teacherResponseText.trim() || undefined
      );
      setConcerns((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
      setActiveConcern(updated);
      setShowCorrectConfirm(false);
      setCorrectionReason("");
      setConcernActionSuccess(
        `Attendance for ${updated.studentName} (${updated.attendanceDate}) corrected from ABSENT to PRESENT.`
      );

      // Refresh audit log, daily attendance (if same date), and monthly report
      const history = await getConcernAuditHistoryApi(updated.id).catch(
        () => []
      );
      setAuditHistory(history);

      if (assignedClass && selectedDate === updated.attendanceDate) {
        getClassAttendanceApi(assignedClass, selectedDate)
          .then((data) => setStudents(data))
          .catch(() => {});
      }
      if (assignedClass) {
        void fetchMonthlyReport(assignedClass, reportMonthNum, reportYear);
      }
    } catch (err: unknown) {
      setConcernActionError(
        err instanceof Error ? err.message : "Failed to correct attendance."
      );
    } finally {
      setConcernActionLoading(false);
    }
  };

  if (classAssignLoading) {
    return (
      <div className="teacher-attendance-page">
        <div className="attendance-loading">
          Loading your assigned class...
        </div>
      </div>
    );
  }

  if (!assignedClass) {
    return (
      <div className="teacher-attendance-page">
        <header className="teacher-attendance-header">
          <div>
            <h1>Attendance Management</h1>
            <p>Track, manage and monitor student attendance.</p>
          </div>
        </header>

        <section className="teacher-attendance-panel">
          <div className="teacher-unassigned-banner" role="alert">
            <h3>Class Assignment Required</h3>
            <p>
              {classAssignError ||
                "No class has been assigned to your account. Please contact the administrator."}
            </p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="teacher-attendance-page">
      {/* PAGE HEADER */}
      <header className="teacher-attendance-header">
        <div>
          <h1>Attendance Management</h1>
          <p>
            Manage attendance, view alerts, handle concerns, and generate
            reports for <strong>{assignedClass}</strong>
            {teacherName ? ` (${teacherName})` : ""}.
          </p>
        </div>

        <div className="teacher-attendance-date">
          <CalendarDays size={15} />
          <span>
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </span>
        </div>
      </header>

      {/* SUMMARY CARDS */}
      <section className="teacher-attendance-summary">
        <div className="teacher-summary-card">
          <div className="teacher-summary-icon blue-icon">
            <Users size={20} />
          </div>
          <div className="summary-card-content">
            <h2>{students.length}</h2>
            <span>Total Students</span>
          </div>
        </div>

        <div className="teacher-summary-card">
          <div className="teacher-summary-icon green-icon">
            <Check size={20} />
          </div>
          <div className="summary-card-content">
            <h2>{presentCount}</h2>
            <span>Present</span>
          </div>
          <span className="summary-pct-pill pct-pill-green">
            {students.length > 0
              ? Math.round((presentCount / students.length) * 100)
              : 0}
            %
          </span>
        </div>

        <div className="teacher-summary-card">
          <div className="teacher-summary-icon red-icon">
            <X size={20} />
          </div>
          <div className="summary-card-content">
            <h2>{absentCount}</h2>
            <span>Absent</span>
          </div>
          <span className="summary-pct-pill pct-pill-red">
            {students.length > 0
              ? Math.round((absentCount / students.length) * 100)
              : 0}
            %
          </span>
        </div>

        <div className="teacher-summary-card">
          <div className="teacher-summary-icon orange-icon">
            <AlertTriangle size={20} />
          </div>
          <div className="summary-card-content">
            <h2>{lowAttendanceStudents.length}</h2>
            <span>Low Attendance</span>
          </div>
        </div>
      </section>

      {/* FOUR MAIN HORIZONTAL TABS */}
      <nav
        className="teacher-main-tabs"
        aria-label="Attendance Dashboard Sections"
      >
        <button
          type="button"
          className={`teacher-main-tab ${
            activeMainTab === "DAILY" ? "active" : ""
          }`}
          onClick={() => setActiveMainTab("DAILY")}
        >
          <Calendar size={16} />
          <span>Daily Attendance</span>
        </button>

        <button
          type="button"
          className={`teacher-main-tab ${
            activeMainTab === "ALERTS" ? "active" : ""
          }`}
          onClick={() => setActiveMainTab("ALERTS")}
        >
          <AlertTriangle size={16} />
          <span>Low Attendance Alerts</span>
        </button>

        <button
          type="button"
          className={`teacher-main-tab ${
            activeMainTab === "CONCERNS" ? "active" : ""
          }`}
          onClick={() => setActiveMainTab("CONCERNS")}
        >
          <MessageSquare size={16} />
          <span>Attendance Concerns</span>
        </button>

        <button
          type="button"
          className={`teacher-main-tab ${
            activeMainTab === "REPORT" ? "active" : ""
          }`}
          onClick={() => setActiveMainTab("REPORT")}
        >
          <BarChart3 size={16} />
          <span>Monthly Attendance Report</span>
        </button>
      </nav>

      {/* TAB 1: DAILY ATTENDANCE */}
      {activeMainTab === "DAILY" && (
        <section className="teacher-attendance-panel">
          <div className="daily-card-header-row">
            <div className="daily-card-title-group">
              <div className="daily-card-icon-badge">
                <Calendar size={20} />
              </div>
              <div>
                <h2>Daily Attendance</h2>
                <p>
                  Mark and manage attendance for{" "}
                  <strong>{assignedClass}</strong>.
                </p>
              </div>
            </div>

            <span className="daily-student-count-pill">
              <Users size={14} />
              <span>{students.length} Students</span>
            </span>
          </div>

          {/* DATE, ASSIGNED CLASS, SEARCH & STATUS PILLS */}
          <div className="daily-controls-bar">
            <div className="teacher-filter-group">
              <label htmlFor="attendance-date">Attendance Date</label>
              <input
                id="attendance-date"
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setCurrentPage(1);
                  setSaved(false);
                }}
              />
            </div>

            <div className="teacher-filter-group">
              <label htmlFor="attendance-class">Assigned Class</label>
              <input
                id="attendance-class"
                type="text"
                value={assignedClass}
                readOnly
                className="teacher-readonly-input"
              />
            </div>

            <div className="teacher-filter-group daily-search-group">
              <label htmlFor="daily-student-search">Search</label>
              <div className="monthly-search-input-wrap">
                <Search size={15} className="monthly-search-icon" />
                <input
                  id="daily-student-search"
                  type="text"
                  placeholder="Search by student name or roll number..."
                  value={dailySearch}
                  onChange={(e) => {
                    setDailySearch(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>
            </div>

            <div className="daily-filter-pills">
              <button
                type="button"
                className={`daily-filter-pill ${
                  attendanceFilter === "ALL" ? "active" : ""
                }`}
                onClick={() => {
                  setAttendanceFilter("ALL");
                  setCurrentPage(1);
                }}
              >
                All ({students.length})
              </button>
              <button
                type="button"
                className={`daily-filter-pill ${
                  attendanceFilter === "PRESENT" ? "active" : ""
                }`}
                onClick={() => {
                  setAttendanceFilter("PRESENT");
                  setCurrentPage(1);
                }}
              >
                Present ({presentCount})
              </button>
              <button
                type="button"
                className={`daily-filter-pill ${
                  attendanceFilter === "ABSENT" ? "active" : ""
                }`}
                onClick={() => {
                  setAttendanceFilter("ABSENT");
                  setCurrentPage(1);
                }}
              >
                Absent ({absentCount})
              </button>
            </div>
          </div>

          {/* QUICK ACTIONS: ABSENT ROLL NUMBERS + MARK ALL PRESENT */}
          <div className="daily-quick-actions-bar">
            <div className="daily-absent-quick-input">
              <input
                id="absent-rolls"
                type="text"
                placeholder="Quick Absent Roll Numbers (e.g., STU101, STU104) — remaining marked Present"
                value={absentRollNumbers}
                onChange={(e) => applyAbsentRollNumbers(e.target.value)}
              />
              {invalidRollNumbers.length > 0 && (
                <span className="teacher-invalid-rolls">
                  Invalid roll number(s): {invalidRollNumbers.join(", ")}
                </span>
              )}
            </div>

            <button
              type="button"
              className="teacher-mark-all-btn"
              onClick={markAllPresent}
              disabled={students.length === 0}
            >
              ✓ Mark All Present
            </button>
          </div>

          {/* DAILY TABLE */}
          <div className="teacher-attendance-table-wrapper">
            <table className="teacher-attendance-table">
              <thead>
                <tr>
                  <th>
                    <button
                      type="button"
                      className="sortable-th-btn"
                      onClick={() =>
                        setDailySort((prev) =>
                          prev === "roll_asc" ? "roll_desc" : "roll_asc"
                        )
                      }
                    >
                      Roll Number{" "}
                      {dailySort === "roll_asc"
                        ? "▲"
                        : dailySort === "roll_desc"
                        ? "▼"
                        : "⇅"}
                    </button>
                  </th>
                  <th>
                    <button
                      type="button"
                      className="sortable-th-btn"
                      onClick={() =>
                        setDailySort((prev) =>
                          prev === "name_asc" ? "name_desc" : "name_asc"
                        )
                      }
                    >
                      Student Name{" "}
                      {dailySort === "name_asc"
                        ? "▲"
                        : dailySort === "name_desc"
                        ? "▼"
                        : "⇅"}
                    </button>
                  </th>
                  <th>Class</th>
                  <th>
                    <button
                      type="button"
                      className="sortable-th-btn"
                      onClick={() =>
                        setDailySort((prev) =>
                          prev === "pct_desc" ? "pct_asc" : "pct_desc"
                        )
                      }
                    >
                      Overall %{" "}
                      {dailySort === "pct_asc"
                        ? "▲"
                        : dailySort === "pct_desc"
                        ? "▼"
                        : "⇅"}
                    </button>
                  </th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="teacher-empty-cell">
                      Loading students...
                    </td>
                  </tr>
                ) : loadError ? (
                  <tr>
                    <td colSpan={5} className="teacher-empty-cell">
                      {loadError}
                    </td>
                  </tr>
                ) : paginatedStudents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="teacher-empty-cell">
                      No students found for {assignedClass}.
                    </td>
                  </tr>
                ) : (
                  paginatedStudents.map((student) => (
                      <tr
                        key={student.id}
                        className={`teacher-clickable-row ${
                          calendarStudent?.studentId === student.studentId
                            ? "teacher-selected-row"
                            : ""
                        }`}
                        onClick={() => openStudentCalendarModal(student)}
                        title="Click to view student attendance calendar"
                      >
                        <td>{student.rollNo}</td>
                        <td>
                          <span className="student-name-link">
                            {student.studentName}
                          </span>
                        </td>
                        <td>{student.className || assignedClass}</td>
                        <td>
                          <span
                            className={
                              (student.totalWorkingDays ?? 0) > 0 &&
                              student.attendancePercentage < 75
                                ? "percentage-low"
                                : "percentage-normal"
                            }
                          >
                            {student.attendancePercentage}%
                          </span>
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <select
                            value={student.status}
                            onChange={(e) =>
                              updateStatus(
                                student.id,
                                e.target.value as AttendanceStatus
                              )
                            }
                            className={`status-select ${student.status.toLowerCase()}`}
                          >
                            <option value="NOT_MARKED">Not Marked</option>
                            <option value="PRESENT">Present</option>
                            <option value="ABSENT">Absent</option>
                          </select>
                        </td>
                      </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION + SAVE ATTENDANCE FOOTER */}
          <div className="daily-pagination-footer">
            <span className="pagination-info">
              Showing {showingFrom} – {showingTo} of {filteredStudents.length}{" "}
              students
            </span>

            {totalPages > 1 && (
              <div className="pagination-controls">
                <button
                  type="button"
                  className="page-btn"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={15} />
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                  (pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      className={`page-btn ${
                        pageNum === safePage ? "active" : ""
                      }`}
                      onClick={() => setCurrentPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  )
                )}
                <button
                  type="button"
                  className="page-btn"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  aria-label="Next page"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            )}

            <div className="daily-save-group">
              {saved && (
                <span className="teacher-saved-message">
                  Attendance saved successfully!
                </span>
              )}
              <button
                type="button"
                className="teacher-save-btn daily-save-icon-btn"
                onClick={saveAttendance}
                disabled={saving || students.length === 0}
              >
                <Save size={15} />
                <span>{saving ? "Saving..." : "Save Attendance"}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: LOW ATTENDANCE ALERTS */}
      {activeMainTab === "ALERTS" && (
        <section className="teacher-warning-panel">
          <div className="teacher-warning-heading">
            <div className="teacher-warning-symbol">!</div>
            <div>
              <h2>Low Attendance Alerts</h2>
              <p>
                Students in <strong>{assignedClass}</strong> with overall
                attendance below 75%.
              </p>
            </div>
          </div>

          {lowAttendanceStudents.length === 0 ? (
            <div className="teacher-warning-empty">
              No low-attendance student records available.
            </div>
          ) : (
            <div className="teacher-attendance-table-wrapper">
              <table className="teacher-attendance-table">
                <thead>
                  <tr>
                    <th>Roll Number</th>
                    <th>Student Name</th>
                    <th>Class</th>
                    <th>Present Days</th>
                    <th>Total Marked Days</th>
                    <th>Attendance %</th>
                  </tr>
                </thead>
                <tbody>
                  {lowAttendanceStudents.map((student) => (
                    <tr
                      key={student.id}
                      className="teacher-clickable-row"
                      onClick={() => openStudentCalendarModal(student)}
                      title="Click to view student attendance calendar"
                    >
                      <td>{student.rollNo}</td>
                      <td>
                        <span className="student-name-link">
                          {student.studentName}
                        </span>
                      </td>
                      <td>{student.className || assignedClass}</td>
                      <td>{student.presentDays ?? 0}</td>
                      <td>{student.totalWorkingDays ?? 0}</td>
                      <td>
                        <span className="percentage-low">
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
      )}

      {/* TAB 3: ATTENDANCE CONCERNS */}
      {activeMainTab === "CONCERNS" && (
        <section className="teacher-report-panel">
          <div className="teacher-monthly-report-heading">
            <h2>Attendance Concerns ({assignedClass})</h2>
            <p>
              Review, respond to, and resolve attendance concerns submitted by
              students in your assigned class.
            </p>
          </div>

          {concernActionSuccess && (
            <div className="attendance-success-banner" role="status">
              <span>{concernActionSuccess}</span>
              <button
                type="button"
                className="attendance-banner-close"
                onClick={() => setConcernActionSuccess("")}
                aria-label="Dismiss"
              >
                ✕
              </button>
            </div>
          )}

          <div className="teacher-status-tabs">
            {(
              ["ALL", "PENDING", "UNDER_REVIEW", "RESOLVED", "REJECTED"] as const
            ).map((statusKey) => (
              <button
                key={statusKey}
                type="button"
                className={`teacher-status-tab ${
                  concernStatusFilter === statusKey ? "active-tab" : ""
                }`}
                onClick={() => setConcernStatusFilter(statusKey)}
              >
                {statusKey === "ALL"
                  ? `All (${concerns.length})`
                  : `${formatConcernStatusLabel(statusKey)} (${
                      concerns.filter((c) => c.concernStatus === statusKey)
                        .length
                    })`}
              </button>
            ))}
          </div>

          {concernsLoading ? (
            <div className="teacher-monthly-report-empty">
              <p>Loading student attendance concerns...</p>
            </div>
          ) : concernsError ? (
            <div className="attendance-error-box">{concernsError}</div>
          ) : filteredConcerns.length === 0 ? (
            <div className="teacher-monthly-report-empty">
              <h3>No Attendance Concerns</h3>
              <p>
                No concerns found for {assignedClass}
                {concernStatusFilter !== "ALL"
                  ? ` with status ${formatConcernStatusLabel(concernStatusFilter)}`
                  : ""}
                .
              </p>
            </div>
          ) : (
            <div className="teacher-attendance-table-wrapper">
              <table className="teacher-attendance-table">
                <thead>
                  <tr>
                    <th>Concern ID</th>
                    <th>Student</th>
                    <th>Attendance Date</th>
                    <th>Recorded Status</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredConcerns.map((concern) => (
                    <tr key={concern.id}>
                      <td>
                        <strong>{concern.concernRef}</strong>
                      </td>
                      <td>
                        <div>{concern.studentName}</div>
                        <small className="muted-subtext">
                          ID: {concern.rollNo}
                        </small>
                      </td>
                      <td>{concern.attendanceDate}</td>
                      <td>
                        <span
                          className={`attendance-status ${
                            concern.currentAttendanceStatus === "PRESENT"
                              ? "status-present"
                              : "status-absent"
                          }`}
                        >
                          {concern.currentAttendanceStatus}
                        </span>
                      </td>
                      <td className="concern-text-cell">
                        {concern.description}
                      </td>
                      <td>
                        <span
                          className={`concern-status-pill concern-pill-${concern.concernStatus.toLowerCase()}`}
                        >
                          {formatConcernStatusLabel(concern.concernStatus)}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="teacher-report-view-btn"
                          onClick={() => openConcernModal(concern)}
                        >
                          View / Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: MONTHLY ATTENDANCE REPORT */}
      {activeMainTab === "REPORT" && (
        <section className="teacher-report-panel">
        <div className="teacher-monthly-report-heading">
          <h2>Monthly Attendance Report</h2>
          <p>
            View, search, sort, and export monthly attendance for{" "}
            <strong>{assignedClass}</strong>.
          </p>
        </div>

        {/* 1. MONTH, YEAR & CLASS ROW */}
        <div className="monthly-report-top-filters">
          <div className="teacher-filter-group">
            <label htmlFor="report-month-select">Month</label>
            <select
              id="report-month-select"
              value={reportMonthNum}
              onChange={(e) => setReportMonthNum(Number(e.target.value))}
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="teacher-filter-group">
            <label htmlFor="report-year-select">Year</label>
            <select
              id="report-year-select"
              value={reportYear}
              onChange={(e) => setReportYear(Number(e.target.value))}
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div className="teacher-filter-group">
            <label htmlFor="report-class">Class</label>
            <input
              id="report-class"
              type="text"
              value={assignedClass}
              readOnly
              className="teacher-readonly-input"
            />
          </div>
        </div>

        {/* 2. SEARCH, SORTING & ACTION BUTTONS (LAVENDER CONTAINER) */}
        <div className="monthly-report-lavender-box">
          <div className="monthly-report-search-sort-grid">
            <div className="teacher-filter-group monthly-search-field">
              <label htmlFor="report-search">Student Search</label>
              <div className="monthly-search-input-wrap">
                <Search size={16} className="monthly-search-icon" />
                <input
                  id="report-search"
                  type="text"
                  placeholder="Search by Student Name, Student ID, or Roll Number..."
                  value={reportSearch}
                  onChange={(e) => setReportSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="teacher-filter-group monthly-sort-field">
              <label htmlFor="report-sort">Sort By</label>
              <select
                id="report-sort"
                value={reportSort}
                onChange={(e) =>
                  setReportSort(e.target.value as SortOptionKey)
                }
              >
                <option value="id_asc">
                  Student ID / Roll Number – Ascending
                </option>
                <option value="id_desc">
                  Student ID / Roll Number – Descending
                </option>
                <option value="name_asc">Student Name – A-Z</option>
                <option value="name_desc">Student Name – Z-A</option>
                <option value="percentage_desc">
                  Attendance Percentage – High to Low
                </option>
                <option value="percentage_asc">
                  Attendance Percentage – Low to High
                </option>
                <option value="present_desc">
                  Present Days – High to Low
                </option>
                <option value="present_asc">
                  Present Days – Low to High
                </option>
                <option value="absent_desc">
                  Absent Days – High to Low
                </option>
                <option value="absent_asc">
                  Absent Days – Low to High
                </option>
              </select>
            </div>
          </div>

          <div className="monthly-report-action-row">
            <button
              type="button"
              className="monthly-reset-btn"
              onClick={handleResetReportFilters}
            >
              <RotateCcw size={15} />
              <span>Reset Filters</span>
            </button>
            <button
              type="button"
              className="monthly-export-btn"
              onClick={handleExportCsv}
              disabled={
                !monthlyReport || displayedReportStudents.length === 0
              }
            >
              <Download size={15} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* 4. FOUR SUMMARY CARDS */}
        <div className="monthly-summary-cards-grid">
          <div className="monthly-summary-card card-days">
            <div className="monthly-summary-icon icon-days">
              <CalendarDays size={20} />
            </div>
            <div>
              <span>Total School Days</span>
              <h3>{monthlyReport ? monthlyReport.totalSchoolDays : "—"}</h3>
            </div>
          </div>

          <div className="monthly-summary-card card-avg">
            <div className="monthly-summary-icon icon-avg">
              <BarChart3 size={20} />
            </div>
            <div>
              <span>Average Attendance</span>
              <h3>
                {monthlyReport ? `${monthlyReport.averageAttendance}%` : "—"}
              </h3>
            </div>
          </div>

          <div className="monthly-summary-card card-present">
            <div className="monthly-summary-icon icon-present">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <span>Present Records</span>
              <h3>{monthlyReport ? monthlyReport.presentRecords : "—"}</h3>
            </div>
          </div>

          <div className="monthly-summary-card card-absent">
            <div className="monthly-summary-icon icon-absent">
              <XCircle size={20} />
            </div>
            <div>
              <span>Absent Records</span>
              <h3>{monthlyReport ? monthlyReport.absentRecords : "—"}</h3>
            </div>
          </div>
        </div>

        {reportLoading ? (
          <div className="teacher-monthly-report-empty">
            <div className="teacher-report-icon">▤</div>
            <h3>Monthly Report</h3>
            <p>
              Loading monthly attendance report for {assignedClass} (
              {reportYear}-{String(reportMonthNum).padStart(2, "0")})...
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
            <p>Select a month and year to view attendance statistics.</p>
          </div>
        ) : displayedReportStudents.length === 0 ? (
          <div className="teacher-monthly-report-empty">
            <div className="teacher-report-icon">▤</div>
            <h3>No Matching Records</h3>
            <p>
              {monthlyReport.students.length === 0
                ? `No students found for ${monthlyReport.className} in ${monthlyReport.month}.`
                : "No students match your current search criteria."}
            </p>
          </div>
        ) : (
          <div className="teacher-attendance-table-wrapper">
            <table className="teacher-attendance-table">
              <thead>
                <tr>
                  <th>
                    <button
                      type="button"
                      className="sortable-th-btn"
                      onClick={() => toggleHeaderSort("id_asc", "id_desc")}
                    >
                      Student ID / Roll No
                      {renderSortIndicator("id_asc", "id_desc")}
                    </button>
                  </th>
                  <th>
                    <button
                      type="button"
                      className="sortable-th-btn"
                      onClick={() => toggleHeaderSort("name_asc", "name_desc")}
                    >
                      Student Name
                      {renderSortIndicator("name_asc", "name_desc")}
                    </button>
                  </th>
                  <th>Class</th>
                  <th>Total Marked Days</th>
                  <th>
                    <button
                      type="button"
                      className="sortable-th-btn"
                      onClick={() =>
                        toggleHeaderSort("present_desc", "present_asc")
                      }
                    >
                      Present Days
                      {renderSortIndicator("present_asc", "present_desc")}
                    </button>
                  </th>
                  <th>
                    <button
                      type="button"
                      className="sortable-th-btn"
                      onClick={() =>
                        toggleHeaderSort("absent_desc", "absent_asc")
                      }
                    >
                      Absent Days
                      {renderSortIndicator("absent_asc", "absent_desc")}
                    </button>
                  </th>
                  <th>
                    <button
                      type="button"
                      className="sortable-th-btn"
                      onClick={() =>
                        toggleHeaderSort("percentage_desc", "percentage_asc")
                      }
                    >
                      Attendance Percentage
                      {renderSortIndicator("percentage_asc", "percentage_desc")}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {displayedReportStudents.map((student) => (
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
      )}

      {/* CONCERN REVIEW & CORRECTION MODAL */}
      {activeConcern && (
        <div
          className="attendance-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="teacher-concern-title"
        >
          <div className="attendance-modal attendance-modal-wide">
            <div className="attendance-modal-header">
              <div>
                <h3 id="teacher-concern-title">
                  Manage Concern — {activeConcern.concernRef}
                </h3>
                <p className="muted-subtext">
                  {activeConcern.studentName} (ID: {activeConcern.rollNo}) ·{" "}
                  {activeConcern.className}
                </p>
              </div>
              <button
                type="button"
                className="attendance-modal-close"
                onClick={closeConcernModal}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="concern-detail-grid">
              <div>
                <span className="detail-label">Attendance Date</span>
                <strong>{activeConcern.attendanceDate}</strong>
              </div>
              <div>
                <span className="detail-label">Recorded Status</span>
                <strong>{activeConcern.recordedStatus}</strong>
              </div>
              <div>
                <span className="detail-label">Current Attendance</span>
                <strong>{activeConcern.currentAttendanceStatus}</strong>
              </div>
              <div>
                <span className="detail-label">Concern Status</span>
                <span
                  className={`concern-status-pill concern-pill-${activeConcern.concernStatus.toLowerCase()}`}
                >
                  {formatConcernStatusLabel(activeConcern.concernStatus)}
                </span>
              </div>
            </div>

            <div className="concern-description-box">
              <span className="detail-label">Student Description</span>
              <p>{activeConcern.description}</p>
            </div>

            <div className="concern-form-field">
              <label htmlFor="teacher-response-input">Teacher Response</label>
              <textarea
                id="teacher-response-input"
                rows={3}
                placeholder="Write a response for the student..."
                value={teacherResponseText}
                onChange={(e) => setTeacherResponseText(e.target.value)}
                maxLength={2000}
              />
            </div>

            {concernActionError && (
              <div className="attendance-error-box">{concernActionError}</div>
            )}

            <div className="teacher-concern-actions-row">
              <button
                type="button"
                className="concern-status-btn btn-review"
                disabled={concernActionLoading}
                onClick={() => void handleUpdateConcernStatus("UNDER_REVIEW")}
              >
                Mark Under Review
              </button>
              <button
                type="button"
                className="concern-status-btn btn-resolve"
                disabled={concernActionLoading}
                onClick={() => void handleUpdateConcernStatus("RESOLVED")}
              >
                Resolve Concern
              </button>
              <button
                type="button"
                className="concern-status-btn btn-reject"
                disabled={concernActionLoading}
                onClick={() => void handleUpdateConcernStatus("REJECTED")}
              >
                Reject Concern
              </button>

              {activeConcern.currentAttendanceStatus === "ABSENT" && (
                <button
                  type="button"
                  className="teacher-save-btn"
                  disabled={concernActionLoading}
                  onClick={() => {
                    setShowCorrectConfirm(true);
                    setConcernActionError("");
                  }}
                >
                  Correct Attendance (Absent → Present)
                </button>
              )}
            </div>

            {showCorrectConfirm && (
              <div className="correction-confirm-box">
                <h4>Confirm Attendance Correction</h4>
                <p>
                  You are about to update attendance for{" "}
                  <strong>{activeConcern.studentName}</strong> on{" "}
                  <strong>{activeConcern.attendanceDate}</strong>:
                </p>
                <div className="correction-status-diff">
                  <span className="attendance-status status-absent">
                    Original: ABSENT
                  </span>
                  <span>→</span>
                  <span className="attendance-status status-present">
                    New: PRESENT
                  </span>
                </div>

                <div className="concern-form-field">
                  <label htmlFor="correction-reason-input">
                    Correction Reason <span className="required-star">*</span>
                  </label>
                  <input
                    id="correction-reason-input"
                    type="text"
                    placeholder="e.g., Verified student was present in class"
                    value={correctionReason}
                    onChange={(e) => setCorrectionReason(e.target.value)}
                  />
                </div>

                <div className="attendance-modal-actions">
                  <button
                    type="button"
                    className="concern-cancel-btn"
                    disabled={concernActionLoading}
                    onClick={() => setShowCorrectConfirm(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="teacher-save-btn"
                    disabled={concernActionLoading}
                    onClick={() => void handleConfirmAttendanceCorrection()}
                  >
                    {concernActionLoading
                      ? "Saving Correction..."
                      : "Confirm & Save Correction"}
                  </button>
                </div>
              </div>
            )}

            {auditHistory.length > 0 && (
              <div className="audit-history-box">
                <h4>Correction Audit History</h4>
                {auditHistory.map((item) => (
                  <div key={item.id} className="audit-history-item">
                    <span>
                      <strong>{item.previousStatus}</strong> →{" "}
                      <strong>{item.updatedStatus}</strong> by{" "}
                      {item.updatedByTeacherName}
                    </span>
                    <span>Reason: {item.correctionReason}</span>
                    <small className="muted-subtext">
                      {new Date(item.correctedAt).toLocaleString("en-IN")}
                    </small>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STUDENT ATTENDANCE CALENDAR MODAL */}
      {calendarStudent && (() => {
        const calYear = calendarMonth.getFullYear();
        const calMonth = calendarMonth.getMonth();
        const monthPrefix = `${calYear}-${String(calMonth + 1).padStart(2, "0")}`;
        const monthLabel =
          MONTH_OPTIONS.find((m) => m.value === calMonth + 1)?.label || "";
        const monthRecords = calendarHistory.filter((rec) =>
          rec.attendanceDate.startsWith(monthPrefix)
        );
        const recordByDate = new Map(
          monthRecords.map((rec) => [rec.attendanceDate, rec])
        );

        const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
        const firstDayOfWeek = new Date(calYear, calMonth, 1).getDay();
        const calCells: (number | null)[] = [
          ...Array(firstDayOfWeek).fill(null),
          ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
        ];

        const monthPresent = monthRecords.filter(
          (r) => r.status === "PRESENT"
        ).length;
        const monthAbsent = monthRecords.filter(
          (r) => r.status === "ABSENT"
        ).length;
        let monthNotMarked = 0;
        for (let d = 1; d <= daysInMonth; d++) {
          const dateObj = new Date(calYear, calMonth, d);
          const dateKey = formatLocalDate(dateObj);
          if (dateObj.getDay() !== 0 && !recordByDate.has(dateKey)) {
            monthNotMarked++;
          }
        }

        const studentConcerns = concerns.filter(
          (c) => c.studentId === calendarStudent.studentId
        );
        const selectedCalRecord = calendarSelectedDate
          ? recordByDate.get(calendarSelectedDate)
          : undefined;

        return (
          <div
            className="attendance-modal-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-calendar-modal-title"
            onClick={closeStudentCalendarModal}
          >
            <div
              className="attendance-modal student-calendar-modal"
              onClick={(e) => e.stopPropagation()}
            >
              {/* MODAL HEADER */}
              <div className="student-cal-modal-header">
                <div className="student-cal-identity">
                  <div className="student-cal-avatar">
                    {calendarStudent.studentName?.charAt(0).toUpperCase() ||
                      "S"}
                  </div>
                  <div>
                    <h3 id="student-calendar-modal-title">
                      {calendarStudent.studentName} ({calendarStudent.rollNo})
                    </h3>
                    <p>
                      Class: {calendarStudent.className || assignedClass} |
                      Overall Attendance:{" "}
                      <strong>{calendarStudent.attendancePercentage}%</strong>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="attendance-modal-close"
                  onClick={closeStudentCalendarModal}
                  aria-label="Close modal"
                >
                  ×
                </button>
              </div>

              {/* MODAL TABS */}
              <div className="student-cal-tabs">
                <button
                  type="button"
                  className={`student-cal-tab ${
                    calendarTab === "MONTHLY" ? "active" : ""
                  }`}
                  onClick={() => setCalendarTab("MONTHLY")}
                >
                  Monthly Attendance
                </button>
                <button
                  type="button"
                  className={`student-cal-tab ${
                    calendarTab === "HISTORY" ? "active" : ""
                  }`}
                  onClick={() => setCalendarTab("HISTORY")}
                >
                  Attendance History
                </button>
                <button
                  type="button"
                  className={`student-cal-tab ${
                    calendarTab === "CONCERNS" ? "active" : ""
                  }`}
                  onClick={() => setCalendarTab("CONCERNS")}
                >
                  Concerns ({studentConcerns.length})
                </button>
              </div>

              {calendarLoading ? (
                <div className="attendance-loading">
                  Loading student attendance...
                </div>
              ) : calendarError ? (
                <div className="attendance-error-box">{calendarError}</div>
              ) : calendarTab === "MONTHLY" ? (
                <div className="student-cal-body">
                  {/* MONTH NAVIGATION + COUNTS */}
                  <div className="student-cal-controls">
                    <div className="student-cal-nav">
                      <button
                        type="button"
                        aria-label="Previous month"
                        onClick={() => {
                          setCalendarMonth(new Date(calYear, calMonth - 1, 1));
                          setCalendarSelectedDate(null);
                        }}
                      >
                        ‹
                      </button>
                      <span className="student-cal-month-pill">
                        {monthLabel} {calYear}
                      </span>
                      <button
                        type="button"
                        aria-label="Next month"
                        onClick={() => {
                          setCalendarMonth(new Date(calYear, calMonth + 1, 1));
                          setCalendarSelectedDate(null);
                        }}
                      >
                        ›
                      </button>
                    </div>

                    <div className="student-cal-counts">
                      <span>
                        <i className="cal-dot dot-present" /> Present:{" "}
                        {monthPresent}
                      </span>
                      <span>
                        <i className="cal-dot dot-absent" /> Absent:{" "}
                        {monthAbsent}
                      </span>
                      <span>
                        <i className="cal-dot dot-unmarked" /> Not Marked:{" "}
                        {monthNotMarked}
                      </span>
                    </div>
                  </div>

                  {/* CALENDAR GRID (REUSING STUDENT PORTAL DIMENSIONS) */}
                  <div className="attendance-calendar-grid">
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                      (dayName) => (
                        <div
                          key={dayName}
                          className="attendance-calendar-weekday"
                        >
                          {dayName}
                        </div>
                      )
                    )}

                    {calCells.map((day, idx) => {
                      if (day === null) {
                        return (
                          <div
                            key={`cal-empty-${idx}`}
                            className="attendance-calendar-empty"
                          />
                        );
                      }

                      const dateObj = new Date(calYear, calMonth, day);
                      const dateKey = formatLocalDate(dateObj);
                      const rec = recordByDate.get(dateKey);
                      const isSunday = dateObj.getDay() === 0;
                      const isSelected = calendarSelectedDate === dateKey;

                      let dayClass = "attendance-calendar-day";
                      if (rec?.status === "PRESENT") {
                        dayClass += " calendar-present";
                      } else if (rec?.status === "ABSENT") {
                        dayClass += " calendar-absent";
                      } else if (isSunday) {
                        dayClass += " calendar-sunday";
                      } else {
                        dayClass += " calendar-unmarked";
                      }

                      if (isSelected) {
                        dayClass += " calendar-selected";
                      }

                      return (
                        <button
                          type="button"
                          key={dateKey}
                          className={dayClass}
                          onClick={() => setCalendarSelectedDate(dateKey)}
                        >
                          <span className="calendar-day-number">{day}</span>
                          {rec?.status && (
                            <span className="calendar-day-status">
                              {rec.status === "PRESENT" ? "Present" : "Absent"}
                            </span>
                          )}
                          {!rec?.status && isSunday && (
                            <span className="calendar-day-status">Sunday</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* LEGEND */}
                  <div className="attendance-calendar-legend">
                    <div>
                      <span className="legend-dot legend-present" />
                      Present
                    </div>
                    <div>
                      <span className="legend-dot legend-absent" />
                      Absent
                    </div>
                    <div>
                      <span className="legend-dot legend-unmarked" />
                      Not Marked
                    </div>
                    <div>
                      <span className="legend-dot legend-sunday" />
                      Sunday
                    </div>
                  </div>

                  {/* SELECTED DATE DETAILS */}
                  {calendarSelectedDate && (
                    <div className="student-cal-selected-box">
                      <div>
                        <strong>
                          {new Date(
                            `${calendarSelectedDate}T00:00:00`
                          ).toLocaleDateString("en-IN", {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </strong>
                      </div>
                      <span
                        className={`attendance-status ${
                          selectedCalRecord?.status === "PRESENT"
                            ? "status-present"
                            : selectedCalRecord?.status === "ABSENT"
                            ? "status-absent"
                            : "status-unmarked"
                        }`}
                      >
                        {selectedCalRecord
                          ? selectedCalRecord.status
                          : new Date(`${calendarSelectedDate}T00:00:00`).getDay() === 0
                          ? "Sunday"
                          : "Not Marked"}
                      </span>
                    </div>
                  )}
                </div>
              ) : calendarTab === "HISTORY" ? (
                <div className="student-cal-body">
                  {calendarHistory.length === 0 ? (
                    <div className="concern-empty-state">
                      No attendance records found for this student.
                    </div>
                  ) : (
                    <div className="teacher-attendance-table-wrapper">
                      <table className="teacher-attendance-table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Day</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {calendarHistory.map((rec) => (
                            <tr key={rec.id ?? rec.attendanceDate}>
                              <td>{rec.attendanceDate}</td>
                              <td>
                                {new Date(
                                  `${rec.attendanceDate}T00:00:00`
                                ).toLocaleDateString("en-IN", {
                                  weekday: "long",
                                })}
                              </td>
                              <td>
                                <span
                                  className={`attendance-status ${
                                    rec.status === "PRESENT"
                                      ? "status-present"
                                      : "status-absent"
                                  }`}
                                >
                                  {rec.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : (
                <div className="student-cal-body">
                  {studentConcerns.length === 0 ? (
                    <div className="concern-empty-state">
                      No attendance concerns submitted by this student.
                    </div>
                  ) : (
                    <div className="teacher-attendance-table-wrapper">
                      <table className="teacher-attendance-table">
                        <thead>
                          <tr>
                            <th>Concern ID</th>
                            <th>Date</th>
                            <th>Description</th>
                            <th>Status</th>
                            <th>Response</th>
                          </tr>
                        </thead>
                        <tbody>
                          {studentConcerns.map((c) => (
                            <tr key={c.id}>
                              <td>
                                <strong>{c.concernRef}</strong>
                              </td>
                              <td>{c.attendanceDate}</td>
                              <td className="concern-text-cell">
                                {c.description}
                              </td>
                              <td>
                                <span
                                  className={`concern-status-pill concern-pill-${c.concernStatus.toLowerCase()}`}
                                >
                                  {formatConcernStatusLabel(c.concernStatus)}
                                </span>
                              </td>
                              <td className="concern-text-cell">
                                {c.teacherResponse || "Awaiting review"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export default AttendanceManagement;
