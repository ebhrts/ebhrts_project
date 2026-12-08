import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Student } from "../../types/fees";
import type { Teacher } from "../../types/Teacher";
import { getCurrentTeacher } from "../../services/teacher";
import {
  getTeacherFeeClassCounts,
  getTeacherStudentFeePage,
  getTeacherStudentFees,
  updateTeacherStudentFee,
  type FeeClassCountsResponse,
  type TeacherStudentFeeRecord,
  type TuitionGenderSelection,
  type TuitionSortOption,
} from "../../services/fees";
import AdditionalFeesTab from "./AdditionalFeesTab";
import TeacherFeeConcernsTab from "./TeacherFeeConcernsTab";
import "./fees.css";

const TUITION_PAGE_SIZE = 5;

type SortDropdownValue = TuitionSortOption | TuitionGenderSelection;

const SORT_OPTION_LABELS: Record<TuitionSortOption, string> = {
  FEE_ASC: "Total Annual Fee – Low to High",
  FEE_DESC: "Total Annual Fee – High to Low",
  NAME_ASC: "Student Name – A to Z",
  NAME_DESC: "Student Name – Z to A",
  ID_ASC: "Student ID – Low to High",
  ID_DESC: "Student ID – High to Low",
};

const GENDER_SELECTION_LABELS: Record<TuitionGenderSelection, string> = {
  ALL: "All Students",
  BOYS: "Boys",
  GIRLS: "Girls",
};

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const getTermFee = (student: Student) => student.totalFee / 4;

const getBaseAnnualFee = (student: Student) => {
  const tuition = Number(student.tuitionFee || 0);
  const transport = Number(student.transportFee || 0);
  const total = Number(student.totalFee || 0);
  if (tuition > 0) return tuition;
  if (total > transport) return Number((total - transport).toFixed(2));
  return 0;
};

const getTermPaid = (student: Student, term: number) =>
  student.termPayments[term - 1] || 0;

const getTermDue = (student: Student, term: number) =>
  Math.max(getTermFee(student) - getTermPaid(student, term), 0);

const getStatus = (student: Student, term: number) => {
  const paid = getTermPaid(student, term);
  const due = getTermDue(student, term);

  if (due === 0 && paid > 0) return "Fully Paid";
  if (paid > 0) return "Partially Paid";
  return "Not Paid";
};

function mapRecordToStudent(record: TeacherStudentFeeRecord): Student {
  const rowId =
    record.studentId != null
      ? String(record.studentId)
      : record.admissionId != null
        ? `ADM-${record.admissionId}`
        : record.idCardNumber || "";

  return {
    id: rowId,
    studentId: record.studentId,
    admissionId: record.admissionId,
    admissionNumber: record.admissionNumber || "",
    idCardNumber: record.idCardNumber || "",
    feeId: record.feeId,
    academicYear: record.academicYear || "",
    tuitionFee: Number(record.tuitionFee || 0),
    transportFee: Number(record.transportFee || 0),
    totalPaid: Number(record.totalPaid || 0),
    pendingAmount: Number(record.pendingAmount || 0),
    name: record.studentName || "",
    className: record.className || "",
    gender: record.gender || "",
    eventName: (record.eventName || "").trim(),
    totalFee: Number(record.totalFee || 0),
    termPayments: [
      Number(record.term1Paid || 0),
      Number(record.term2Paid || 0),
      Number(record.term3Paid || 0),
      Number(record.term4Paid || 0),
    ],
  };
}

function pickBestMatchingStudent(
  records: TeacherStudentFeeRecord[],
  query: string
): TeacherStudentFeeRecord {
  if (records.length === 1) return records[0];
  const normalized = query.trim().toLowerCase();

  return (
    records.find(
      (r) => r.studentId != null && String(r.studentId).toLowerCase() === normalized
    ) ||
    records.find(
      (r) => (r.idCardNumber || "").trim().toLowerCase() === normalized
    ) ||
    records.find(
      (r) =>
        (r.admissionId != null &&
          String(r.admissionId).toLowerCase() === normalized) ||
        (r.admissionNumber || "").trim().toLowerCase() === normalized
    ) ||
    records[0]
  );
}

function isSameStudentRecord(a: Student, b: Student): boolean {
  if (a.id === b.id) return true;
  if (a.studentId != null && b.studentId != null && a.studentId === b.studentId) {
    return true;
  }
  if (
    a.admissionId != null &&
    b.admissionId != null &&
    a.admissionId === b.admissionId
  ) {
    return true;
  }
  if (
    a.idCardNumber &&
    b.idCardNumber &&
    a.idCardNumber.trim().toLowerCase() === b.idCardNumber.trim().toLowerCase()
  ) {
    return true;
  }
  return false;
}

export default function TeacherFees() {
  const [activeTab, setActiveTab] = useState<
    "tuition" | "additional" | "concerns"
  >("tuition");
  const [teacherProfile, setTeacherProfile] = useState<Teacher | null>(null);
  const [classCountsData, setClassCountsData] =
    useState<FeeClassCountsResponse | null>(null);
  const [loadingCounts, setLoadingCounts] = useState(true);
  const [countsError, setCountsError] = useState("");
  const [selectedAcademicYear, setSelectedAcademicYear] = useState("All");

  const [students, setStudents] = useState<Student[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Section 1: Update Student Fee single search input & form state
  const [studentId, setStudentId] = useState("");
  const [annualFee, setAnnualFee] = useState("");
  const [transportFee, setTransportFee] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [searchingStudent, setSearchingStudent] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [updatingFee, setUpdatingFee] = useState(false);
  const paymentRequestIdRef = useRef<string | null>(null);

  // Section 2: Global filters, unified Sort By / Boys-Girls selection, and 5-per-page pagination
  const [selectedClass, setSelectedClass] = useState("All Classes");
  const [selectedTerm, setSelectedTerm] = useState("1");
  const [selectedStatus, setSelectedStatus] = useState("All Statuses");
  const [sortBy, setSortBy] = useState<TuitionSortOption>("FEE_DESC");
  const [genderSelection, setGenderSelection] =
    useState<TuitionGenderSelection>("ALL");
  const [sortDropdownValue, setSortDropdownValue] =
    useState<SortDropdownValue>("FEE_DESC");
  const [page, setPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Section 3: Total All Students single search bar
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [tableSearching, setTableSearching] = useState(false);

  const loadCounts = useCallback(
    async (academicYearParam = selectedAcademicYear, isActive?: () => boolean) => {
      setLoadingCounts(true);
      setCountsError("");
      const yearArg =
        academicYearParam && academicYearParam !== "All"
          ? academicYearParam
          : undefined;
      try {
        const counts = await getTeacherFeeClassCounts(yearArg);
        if (isActive && !isActive()) return;
        setClassCountsData(counts);
      } catch (err) {
        if (isActive && !isActive()) return;
        setCountsError(
          err instanceof Error
            ? err.message
            : "Failed to load class-wise student counts."
        );
      } finally {
        if (!isActive || isActive()) {
          setLoadingCounts(false);
        }
      }
    },
    [selectedAcademicYear]
  );

  const loadTuitionPage = useCallback(
    async (targetPage: number, isActive?: () => boolean) => {
      setLoadingStudents(true);
      setLoadError("");
      const yearArg =
        selectedAcademicYear && selectedAcademicYear !== "All"
          ? selectedAcademicYear
          : undefined;
      try {
        const res = await getTeacherStudentFeePage({
          query: submittedSearch || undefined,
          classFilter: selectedClass,
          term: Number(selectedTerm),
          status: selectedStatus,
          gender: genderSelection,
          sortBy,
          academicYear: yearArg,
          page: targetPage,
          size: TUITION_PAGE_SIZE,
        });
        if (isActive && !isActive()) return;
        setStudents(
          Array.isArray(res.records) ? res.records.map(mapRecordToStudent) : []
        );
        setTotalRecords(Number(res.totalRecords || 0));
        setTotalPages(Math.max(1, Number(res.totalPages || 1)));
        if (res.page && res.page !== targetPage) {
          setPage(res.page);
        }
      } catch (err) {
        if (isActive && !isActive()) return;
        setStudents([]);
        setTotalRecords(0);
        setTotalPages(1);
        setLoadError(
          err instanceof Error
            ? err.message
            : "Failed to load student fee records."
        );
      } finally {
        if (!isActive || isActive()) {
          setLoadingStudents(false);
          setTableSearching(false);
        }
      }
    },
    [
      submittedSearch,
      selectedClass,
      selectedTerm,
      selectedStatus,
      genderSelection,
      sortBy,
      selectedAcademicYear,
    ]
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      getCurrentTeacher().catch(() => null),
      getTeacherFeeClassCounts().then(
        (data) => ({ ok: true as const, data }),
        (err) => ({ ok: false as const, err })
      ),
    ]).then(([teacher, countsRes]) => {
      if (!active) return;
      if (teacher) {
        setTeacherProfile(teacher);
      }
      if (countsRes.ok) {
        setClassCountsData(countsRes.data);
        setCountsError("");
      } else {
        setCountsError(
          countsRes.err instanceof Error
            ? countsRes.err.message
            : "Failed to load class-wise student counts."
        );
      }
      setLoadingCounts(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      void loadTuitionPage(page, () => active);
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [page, reloadNonce, loadTuitionPage]);

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === submittedSearch) {
      return;
    }
    const timer = window.setTimeout(() => {
      setSubmittedSearch(trimmed);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search, submittedSearch]);

  const handleSearchStudent = async () => {
    const trimmedIdentifier = studentId.trim();

    if (!trimmedIdentifier) {
      setSearchError(
        "Please enter Student ID, Admission ID, or ID Card Number."
      );
      setSelectedStudent(null);
      return;
    }

    setSearchingStudent(true);
    setSearchError("");
    setSuccessMessage("");
    try {
      const records = await getTeacherStudentFees({
        query: trimmedIdentifier,
      });
      if (!Array.isArray(records) || records.length === 0) {
        setSelectedStudent(null);
        setSearchError("No student found matching the provided identifier.");
        return;
      }
      const mapped = mapRecordToStudent(
        pickBestMatchingStudent(records, trimmedIdentifier)
      );
      setSelectedStudent(mapped);
      setIsEditMode(false);
      setAnnualFee(mapped.feeId != null ? String(getBaseAnnualFee(mapped)) : "");
      setTransportFee(String(mapped.transportFee ?? 0));
      setAmountPaid("");
    } catch (error) {
      setSelectedStudent(null);
      setSearchError(
        error instanceof Error
          ? error.message
          : "No student found matching the provided identifier."
      );
    } finally {
      setSearchingStudent(false);
    }
  };

  const handleClearSearchForm = () => {
    setStudentId("");
    setAnnualFee("");
    setTransportFee("");
    setAmountPaid("");
    setSelectedStudent(null);
    setIsEditMode(false);
    setSearchError("");
    setSuccessMessage("");
    paymentRequestIdRef.current = null;
  };

  const handleUpdateFee = async () => {
    if (updatingFee) {
      return;
    }
    const trimmedIdentifier = studentId.trim();
    const hasAnnualFee = annualFee.trim() !== "";
    const hasTransportFee = transportFee.trim() !== "";
    const hasAmountPaid = amountPaid.trim() !== "";
    const tuition = hasAnnualFee ? Number(annualFee) : undefined;
    const parsedTransport = hasTransportFee ? Number(transportFee) : undefined;
    const paid = hasAmountPaid ? Number(amountPaid) : 0;

    setSuccessMessage("");

    if (!trimmedIdentifier) {
      const msg = "Please enter Student ID, Admission ID, or ID Card Number.";
      setSearchError(msg);
      alert(msg);
      return;
    }

    if (isEditMode && (!hasAnnualFee || !hasAmountPaid || !hasTransportFee)) {
      const msg =
        "Please enter Student ID / Admission ID / ID Card Number, Total Annual Fee, Transport Fee (0 if none), and Total Amount Paid.";
      setSearchError(msg);
      alert(msg);
      return;
    }

    if (!isEditMode && !hasAmountPaid && !hasAnnualFee && !hasTransportFee) {
      const msg =
        "Please enter Student ID / Admission ID / ID Card Number and the fee or Paid Fee amount to update.";
      setSearchError(msg);
      alert(msg);
      return;
    }

    if (
      parsedTransport !== undefined &&
      (parsedTransport < 0 || Number.isNaN(parsedTransport))
    ) {
      const msg = "Transport fee cannot be negative.";
      setSearchError(msg);
      alert(msg);
      return;
    }

    if (
      paid < 0 ||
      Number.isNaN(paid) ||
      (tuition !== undefined && (tuition < 0 || Number.isNaN(tuition)))
    ) {
      const msg = "Please enter valid non-negative fee amounts.";
      setSearchError(msg);
      alert(msg);
      return;
    }

    const effectiveTuition =
      tuition !== undefined
        ? tuition
        : selectedStudent != null
          ? getBaseAnnualFee(selectedStudent)
          : undefined;
    const effectiveTransport =
      parsedTransport !== undefined
        ? parsedTransport
        : selectedStudent != null
          ? Number(selectedStudent.transportFee || 0)
          : 0;
    const effectiveTotalFee =
      effectiveTuition !== undefined
        ? effectiveTuition + effectiveTransport
        : undefined;

    if (isEditMode) {
      if (effectiveTotalFee !== undefined && paid > effectiveTotalFee) {
        const msg = "Total amount paid cannot exceed the total payable fee.";
        setSearchError(msg);
        alert(msg);
        return;
      }
    } else if (selectedStudent != null) {
      if (selectedStudent.feeId == null && tuition === undefined) {
        const msg = "Please enter Total Annual Fee for this student.";
        setSearchError(msg);
        alert(msg);
        return;
      }
      const existingPaid = selectedStudent.termPayments.reduce(
        (sum, payment) => sum + payment,
        0
      );
      if (
        effectiveTotalFee !== undefined &&
        existingPaid + paid > effectiveTotalFee
      ) {
        const msg = `Added paid fee (${formatCurrency(paid)}) plus existing paid (${formatCurrency(existingPaid)}) cannot exceed Total Payable Fee (${formatCurrency(effectiveTotalFee)}).`;
        setSearchError(msg);
        alert(msg);
        return;
      }
    }

    setUpdatingFee(true);
    setSearchError("");
    const paymentRequestId =
      paid > 0
        ? (paymentRequestIdRef.current ??
          (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`))
        : undefined;
    if (paymentRequestId) {
      paymentRequestIdRef.current = paymentRequestId;
    }
    try {
      const updatePayload =
        selectedStudent != null
          ? {
              studentId:
                selectedStudent.studentId != null
                  ? String(selectedStudent.studentId)
                  : undefined,
              admissionId:
                selectedStudent.studentId == null &&
                selectedStudent.admissionId != null
                  ? String(selectedStudent.admissionId)
                  : undefined,
              idCardNumber:
                selectedStudent.studentId == null &&
                selectedStudent.admissionId == null
                  ? selectedStudent.idCardNumber
                  : undefined,
              tuitionFee: tuition,
              transportFee: parsedTransport,
              amountPaid: paid,
              addToPaid: !isEditMode,
              paymentRequestId,
            }
          : {
              query: trimmedIdentifier,
              tuitionFee: tuition,
              transportFee: parsedTransport,
              amountPaid: paid,
              addToPaid: !isEditMode,
              paymentRequestId,
            };

      const updatedRecord = await updateTeacherStudentFee(updatePayload);
      paymentRequestIdRef.current = null;
      const updatedStudent = mapRecordToStudent(updatedRecord);
      setSelectedStudent(updatedStudent);

      setStudents((previousStudents) =>
        previousStudents.map((s) =>
          isSameStudentRecord(s, updatedStudent) ? updatedStudent : s
        )
      );

      void loadCounts(selectedAcademicYear);
      setReloadNonce((n) => n + 1);

      const successMsg = isEditMode
        ? "Fee record updated successfully!"
        : hasAmountPaid && paid > 0
          ? "Fee record and paid fee updated successfully!"
          : "Fee record updated successfully!";
      setSuccessMessage(successMsg);
      alert(successMsg);

      setStudentId("");
      setAnnualFee("");
      setTransportFee("");
      setAmountPaid("");
      setIsEditMode(false);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to update fee record.";
      setSearchError(message);
      alert(message);
    } finally {
      setUpdatingFee(false);
    }
  };

  const handleTableSearch = () => {
    setTableSearching(true);
    setSubmittedSearch(search.trim());
    setPage(1);
    setReloadNonce((n) => n + 1);
  };

  const handleClearTableSearch = () => {
    setSearch("");
    setSubmittedSearch("");
    setPage(1);
    setReloadNonce((n) => n + 1);
  };

  const handleSortOrGenderChange = (nextValue: SortDropdownValue) => {
    setSortDropdownValue(nextValue);
    if (nextValue === "ALL" || nextValue === "BOYS" || nextValue === "GIRLS") {
      setGenderSelection(nextValue);
    } else {
      setSortBy(nextValue);
    }
    setPage(1);
  };

  const hasTableSearchQuery = Boolean(submittedSearch);

  const isClassTeacherScoped = Boolean(
    classCountsData?.assignedClass || teacherProfile?.classTeacherFor?.trim()
  );

  const assignedClassDisplayLabel =
    classCountsData?.assignedClassDisplay ||
    teacherProfile?.classTeacherFor?.trim() ||
    "Not Assigned";

  const clearFilters = () => {
    setSelectedClass("All Classes");
    setSelectedAcademicYear("All");
    setSelectedTerm("1");
    setSelectedStatus("All Statuses");
    setSortBy("FEE_DESC");
    setGenderSelection("ALL");
    setSortDropdownValue("FEE_DESC");
    setSearch("");
    setSubmittedSearch("");
    setPage(1);
    void loadCounts("All");
    setReloadNonce((n) => n + 1);
  };

  const handleAcademicYearChange = (nextYear: string) => {
    setSelectedAcademicYear(nextYear);
    setPage(1);
    void loadCounts(nextYear);
  };

  const dbTotalStudentsForSelectedScope = useMemo(() => {
    if (!classCountsData) {
      return totalRecords;
    }
    if (isClassTeacherScoped || selectedClass === "All Classes") {
      return classCountsData.totalStudents;
    }
    const matchedBucket = classCountsData.classCounts.find(
      (c) => c.displayLabel === selectedClass
    );
    return matchedBucket ? matchedBucket.totalStudents : classCountsData.totalStudents;
  }, [classCountsData, isClassTeacherScoped, selectedClass, totalRecords]);

  const termNumber = Number(selectedTerm);

  const previewAnnualFee = Math.max(
    Number(
      annualFee.trim() !== ""
        ? annualFee
        : selectedStudent
          ? getBaseAnnualFee(selectedStudent)
          : 0
    ) || 0,
    0
  );
  const previewTransportFee = Math.max(
    Number(
      transportFee.trim() !== ""
        ? transportFee
        : selectedStudent
          ? selectedStudent.transportFee ?? 0
          : 0
    ) || 0,
    0
  );
  const previewTotalPayable = previewAnnualFee + previewTransportFee;

  return (
    <div className="teacher-fees-page">

      {/* HEADER */}
      <header className="teacher-fees-header">
        <div>
          <h1>Fee Management</h1>
          <p>
            {isClassTeacherScoped
              ? `Teacher Portal · Assigned Class: ${assignedClassDisplayLabel}`
              : "Teacher Portal"}
          </p>
        </div>

        <div className="teacher-fees-user">
          <span>👤</span>
          <div>
            <strong>
              {teacherProfile?.fullName || teacherProfile?.employeeCode || "Teacher"}
            </strong>
            {isClassTeacherScoped && (
              <small className="teacher-fees-user-class">
                {assignedClassDisplayLabel}
              </small>
            )}
          </div>
        </div>
      </header>

      {/* THREE-TAB NAVIGATION */}
      <div
        className="teacher-fees-tabs"
        role="tablist"
        aria-label="Fee Management Tabs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "tuition"}
          className={`teacher-fees-tab ${activeTab === "tuition" ? "active" : ""}`}
          onClick={() => setActiveTab("tuition")}
        >
          Tuition &amp; Transport Fees
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "additional"}
          className={`teacher-fees-tab ${activeTab === "additional" ? "active" : ""}`}
          onClick={() => setActiveTab("additional")}
        >
          Additional Fees
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "concerns"}
          className={`teacher-fees-tab ${activeTab === "concerns" ? "active" : ""}`}
          onClick={() => setActiveTab("concerns")}
        >
          Fee Concerns
        </button>
      </div>

      {activeTab === "tuition" ? (
        <>
          {/* CLASS-WISE TOTAL STUDENTS COUNT (DYNAMIC FROM DATABASE) */}
          <section
            className="teacher-fees-section"
            aria-label="Class-Wise Total Students"
          >
            <div className="teacher-fees-counts-header">
              <div>
                <h2>Class-Wise Total Students</h2>
                <p className="teacher-fees-description" style={{ marginBottom: 0 }}>
                  {isClassTeacherScoped
                    ? `Live student count from PostgreSQL for ${assignedClassDisplayLabel}.`
                    : "Dynamically calculated eligible students per class from PostgreSQL."}
                </p>
              </div>

              <div className="teacher-fees-counts-controls">
                {classCountsData &&
                  classCountsData.availableAcademicYears.length > 0 && (
                    <select
                      aria-label="Academic Year"
                      className="teacher-fees-year-select"
                      value={selectedAcademicYear}
                      onChange={(e) => handleAcademicYearChange(e.target.value)}
                    >
                      <option value="All">All Academic Years</option>
                      {classCountsData.availableAcademicYears.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  )}

                <button
                  type="button"
                  className="teacher-fees-search-clear"
                  onClick={() => {
                    void loadCounts();
                    setReloadNonce((n) => n + 1);
                  }}
                  disabled={loadingCounts || loadingStudents}
                >
                  {loadingCounts || loadingStudents ? "Refreshing..." : "↻ Refresh"}
                </button>
              </div>
            </div>

            {countsError && (
              <div className="teacher-fees-alert error" style={{ marginTop: 14 }}>
                {countsError}
              </div>
            )}

            {loadingCounts ? (
              <p className="teacher-fees-description" style={{ marginTop: 14, marginBottom: 0 }}>
                Calculating student counts from database...
              </p>
            ) : (
              <div className="teacher-fees-counts-grid">
                {(classCountsData?.classCounts ?? []).map((item) => (
                  <div
                    key={`${item.classKey}-${item.section ?? "all"}`}
                    className="teacher-fees-count-card"
                  >
                    <span>{item.displayLabel}</span>
                    <strong>{item.totalStudents}</strong>
                    <small>
                      {item.totalStudents === 1
                        ? "Eligible Student"
                        : "Eligible Students"}
                    </small>
                  </div>
                ))}

                {(!classCountsData || classCountsData.classCounts.length === 0) && (
                  <div className="teacher-fees-count-card">
                    <span>
                      {isClassTeacherScoped
                        ? assignedClassDisplayLabel
                        : "Total Students"}
                    </span>
                    <strong>{totalRecords}</strong>
                    <small>
                      {totalRecords === 1
                        ? "Eligible Student"
                        : "Eligible Students"}
                    </small>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* UPDATE STUDENT FEE */}
      <section className="teacher-fees-section">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
            marginBottom: "18px",
          }}
        >
          <h2 style={{ marginBottom: 0 }}>Update Student Fee</h2>
          {isEditMode && (
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span className="teacher-fees-year-badge">
                Editing Total Paid (via Student Table)
              </span>
              <button
                type="button"
                className="teacher-fees-search-clear"
                style={{ padding: "5px 12px", fontSize: "12px" }}
                onClick={handleClearSearchForm}
              >
                Cancel Edit
              </button>
            </div>
          )}
        </div>

        <div className="teacher-fees-form teacher-fees-search-block">
          <div className="teacher-fees-field full">
            <label htmlFor="update-student-id">Student ID</label>
            <div className="teacher-fees-search-row">
              <input
                id="update-student-id"
                type="text"
                placeholder="Enter Student ID / Admission ID / ID Card Number"
                value={studentId}
                onChange={(e) => {
                  setStudentId(e.target.value);
                  setSelectedStudent(null);
                  if (isEditMode) {
                    setIsEditMode(false);
                    setAnnualFee("");
                    setTransportFee("");
                    setAmountPaid("");
                  }
                  setSearchError("");
                  setSuccessMessage("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleSearchStudent();
                  }
                }}
              />

              <button
                type="button"
                className="teacher-fees-primary-btn teacher-fees-inline-search-btn"
                onClick={() => void handleSearchStudent()}
                disabled={searchingStudent}
              >
                {searchingStudent ? "Searching..." : "Search Student"}
              </button>

              <button
                type="button"
                className="teacher-fees-search-clear"
                onClick={handleClearSearchForm}
              >
                Clear
              </button>
            </div>
          </div>
        </div>

        {searchError && (
          <div className="teacher-fees-alert error">{searchError}</div>
        )}

        {successMessage && (
          <div className="teacher-fees-alert success">{successMessage}</div>
        )}

        {selectedStudent && (
          <div className="teacher-fees-student-card">
            <div className="teacher-fees-student-card-header">
              <div>
                <h3>{selectedStudent.name || "Student Record"}</h3>
                <span>Matched Student &amp; Existing Fee Details</span>
              </div>
              {selectedStudent.academicYear && (
                <span className="teacher-fees-year-badge">
                  Academic Year: {selectedStudent.academicYear}
                </span>
              )}
            </div>

            <div className="teacher-fees-student-meta">
              <div>
                <span>Student Name</span>
                <strong>{selectedStudent.name || "—"}</strong>
              </div>
              <div>
                <span>Student ID</span>
                <strong>
                  {selectedStudent.studentId != null
                    ? selectedStudent.studentId
                    : "—"}
                </strong>
              </div>
              <div>
                <span>Admission ID</span>
                <strong>
                  {selectedStudent.admissionId != null
                    ? selectedStudent.admissionId
                    : selectedStudent.admissionNumber || "—"}
                </strong>
              </div>
              <div>
                <span>ID Card Number</span>
                <strong>{selectedStudent.idCardNumber || "—"}</strong>
              </div>
              <div>
                <span>Class</span>
                <strong>{selectedStudent.className || "—"}</strong>
              </div>
              <div>
                <span>Tuition Fee</span>
                <strong>
                  {formatCurrency(getBaseAnnualFee(selectedStudent))}
                </strong>
              </div>
              <div>
                <span>Transport Fee</span>
                <strong>
                  {formatCurrency(selectedStudent.transportFee ?? 0)}
                </strong>
              </div>
              <div>
                <span>Total Annual Fee</span>
                <strong>{formatCurrency(selectedStudent.totalFee)}</strong>
              </div>
              <div>
                <span>Total Paid</span>
                <strong className="teacher-fees-paid">
                  {formatCurrency(
                    selectedStudent.termPayments.reduce(
                      (sum, payment) => sum + payment,
                      0
                    )
                  )}
                </strong>
              </div>
              <div>
                <span>Pending Due</span>
                <strong className="teacher-fees-due">
                  {formatCurrency(
                    Math.max(
                      selectedStudent.totalFee -
                        selectedStudent.termPayments.reduce(
                          (sum, payment) => sum + payment,
                          0
                        ),
                      0
                    )
                  )}
                </strong>
              </div>
            </div>

            <div className="teacher-fees-terms-breakdown">
              {selectedStudent.termPayments.map((paid, index) => (
                <div key={index} className="teacher-fees-term-chip">
                  <span>Term {index + 1} Paid</span>
                  <strong>{formatCurrency(paid)}</strong>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="teacher-fees-form teacher-fees-form-three">
          <div className="teacher-fees-field">
            <label htmlFor="update-annual-fee">Total Annual Fee (₹)</label>
            <input
              id="update-annual-fee"
              type="number"
              min="0"
              placeholder="Enter annual tuition fee"
              value={annualFee}
              onChange={(e) => setAnnualFee(e.target.value)}
            />
          </div>

          <div className="teacher-fees-field">
            <label htmlFor="update-paid-fee">
              {isEditMode ? "Total Amount Paid (₹)" : "Add Paid Fee (₹)"}
            </label>
            <input
              id="update-paid-fee"
              type="number"
              min="0"
              placeholder={
                isEditMode
                  ? "Enter total amount paid"
                  : "Enter paid fee to add"
              }
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
            />
          </div>

          <div className="teacher-fees-field">
            <label htmlFor="update-transport-fee">Transport Fee (₹)</label>
            <input
              id="update-transport-fee"
              type="number"
              min="0"
              placeholder="Enter transport fee (0 if none)"
              value={transportFee}
              onChange={(e) => setTransportFee(e.target.value)}
            />
          </div>
        </div>

        {(annualFee.trim() !== "" || transportFee.trim() !== "") && (
          <div className="teacher-fees-calc-summary">
            <span>
              Annual Fee: <strong>{formatCurrency(previewAnnualFee)}</strong>
            </span>
            <span>+</span>
            <span>
              Transport Fee:{" "}
              <strong>{formatCurrency(previewTransportFee)}</strong>
            </span>
            <span>=</span>
            <span>
              Total Payable:{" "}
              <strong>{formatCurrency(previewTotalPayable)}</strong>
            </span>
          </div>
        )}

        <button
          className="teacher-fees-primary-btn"
          onClick={() => void handleUpdateFee()}
          disabled={updatingFee}
        >
          {updatingFee
            ? "Updating..."
            : isEditMode
              ? "Save Edited Fee Record"
              : "Update Fee Record"}
        </button>
      </section>

      {/* GLOBAL FEE MANAGEMENT */}
      <section className="teacher-fees-section">
        <h2>🔍 Global Fee Management &amp; Filtering</h2>

        <p className="teacher-fees-description">
          Filter students by Class, Term and Payment Status.
        </p>

        <div className="teacher-fees-filter-grid teacher-fees-filter-grid-four">
          <div className="teacher-fees-field">
            <label>{isClassTeacherScoped ? "Assigned Class" : "Select Class"}</label>
            {isClassTeacherScoped ? (
              <input
                type="text"
                value={assignedClassDisplayLabel}
                readOnly
                aria-label="Assigned Class"
              />
            ) : (
              <select
                value={selectedClass}
                onChange={(e) => {
                  setSelectedClass(e.target.value);
                  setPage(1);
                }}
              >
                <option value="All Classes">All Classes</option>
                {(classCountsData?.classCounts ?? []).map((item) => (
                  <option key={item.displayLabel} value={item.displayLabel}>
                    {item.displayLabel} ({item.totalStudents})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="teacher-fees-field">
            <label>Select Term</label>
            <select
              value={selectedTerm}
              onChange={(e) => {
                setSelectedTerm(e.target.value);
                setPage(1);
              }}
            >
              <option value="1">Term 1</option>
              <option value="2">Term 2</option>
              <option value="3">Term 3</option>
              <option value="4">Term 4</option>
            </select>
          </div>

          <div className="teacher-fees-field">
            <label>Select Fee Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="All Statuses">All Statuses</option>
              <option value="Fully Paid">Fully Paid</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Not Paid">Not Paid</option>
            </select>
          </div>

          <div className="teacher-fees-field">
            <label htmlFor="sort-annual-fee">Sort By</label>
            <select
              id="sort-annual-fee"
              value={sortDropdownValue}
              onChange={(e) =>
                handleSortOrGenderChange(e.target.value as SortDropdownValue)
              }
            >
              <optgroup label="Sort Options">
                <option value="FEE_ASC">Total Annual Fee – Low to High</option>
                <option value="FEE_DESC">Total Annual Fee – High to Low</option>
                <option value="NAME_ASC">Student Name – A to Z</option>
                <option value="NAME_DESC">Student Name – Z to A</option>
                <option value="ID_ASC">Student ID – Low to High</option>
                <option value="ID_DESC">Student ID – High to Low</option>
              </optgroup>
              <optgroup label="Student Selection">
                <option value="ALL">All Students</option>
                <option value="BOYS">Boys</option>
                <option value="GIRLS">Girls</option>
              </optgroup>
            </select>
          </div>
        </div>

        <div className="teacher-fees-filter-actions">
          <button
            className="teacher-fees-clear-filters"
            onClick={clearFilters}
          >
            ↻ Clear Filters
          </button>
        </div>
      </section>

      {/* STUDENT FEE TABLE */}
      <section className="teacher-fees-section teacher-fees-table-section">
        <div className="additional-list-header" style={{ marginBottom: 10 }}>
          <h2 style={{ marginBottom: 0 }}>
            {isClassTeacherScoped
              ? `${assignedClassDisplayLabel} — Total Students: ${dbTotalStudentsForSelectedScope}`
              : `Total Students (Term ${termNumber}): ${dbTotalStudentsForSelectedScope}`}
          </h2>
          <span className="additional-list-count">
            Showing <strong>{students.length}</strong> of{" "}
            <strong>{totalRecords}</strong> students (Page{" "}
            <strong>{page}</strong> of <strong>{totalPages}</strong>)
          </span>
        </div>

        <p className="teacher-fees-description">
          Student Fee List for Term {termNumber} ·{" "}
          <strong>{GENDER_SELECTION_LABELS[genderSelection]}</strong> · Sorted
          by: <strong>{SORT_OPTION_LABELS[sortBy]}</strong>
        </p>

        <div className="teacher-fees-search-row">
          <input
            type="text"
            placeholder="Search by Student ID / Admission ID / ID Card Number / Name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleTableSearch();
              }
            }}
          />

          <button
            type="button"
            className="teacher-fees-primary-btn teacher-fees-inline-search-btn"
            onClick={handleTableSearch}
            disabled={tableSearching}
          >
            {tableSearching ? "Searching..." : "Search"}
          </button>

          <button
            type="button"
            className="teacher-fees-search-clear"
            onClick={handleClearTableSearch}
          >
            Clear
          </button>
        </div>

        {loadError && (
          <div className="teacher-fees-alert error">{loadError}</div>
        )}

        <div className="teacher-fees-table-wrapper">
          <table className="teacher-fees-table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Student Name</th>
                <th>Class</th>
                <th>Event</th>
                <th>Total Annual Fee</th>
                <th>Term Fee</th>
                <th>Transport Fee</th>
                <th>Paid</th>
                <th>Due</th>
                <th>Fee Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {students.map((student) => {
                const termPaid = getTermPaid(student, termNumber);
                const termFee = getTermFee(student);
                const due = getTermDue(student, termNumber);
                const status = getStatus(student, termNumber);

                return (
                  <tr key={student.id}>
                    <td>
                      {student.studentId != null ? student.studentId : "—"}
                    </td>

                    <td>{student.name}</td>

                    {/* NEW: CLASS */}
                    <td>{student.className || "—"}</td>

                    <td>{student.eventName ? student.eventName : "-"}</td>

                    {/* NEW: TOTAL ANNUAL FEE */}
                    <td>{formatCurrency(student.totalFee)}</td>

                    <td>{formatCurrency(termFee)}</td>

                    <td>{formatCurrency(student.transportFee ?? 0)}</td>

                    <td className="teacher-fees-paid">
                      {formatCurrency(termPaid)}
                    </td>

                    <td className="teacher-fees-due">
                      {formatCurrency(due)}
                    </td>

                    <td>
                      <span
                        className={`teacher-fees-status ${
                          status === "Fully Paid"
                            ? "fully-paid"
                            : status === "Partially Paid"
                              ? "partially-paid"
                              : "not-paid"
                        }`}
                      >
                        {status}
                      </span>
                    </td>

                    <td>
                      <button
                        className="teacher-fees-edit-btn"
                        onClick={() => {
                          setIsEditMode(true);
                          setSelectedStudent(student);
                          setSearchError("");
                          setSuccessMessage("");
                          setStudentId(
                            student.studentId != null
                              ? String(student.studentId)
                              : student.admissionId != null
                                ? String(student.admissionId)
                                : student.idCardNumber || ""
                          );
                          setAnnualFee(String(getBaseAnnualFee(student)));
                          setTransportFee(String(student.transportFee ?? 0));
                          setAmountPaid(
                            String(
                              student.termPayments.reduce(
                                (sum, payment) => sum + payment,
                                0
                              )
                            )
                          );
                        }}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}

              {students.length === 0 && (
                <tr>
                  <td colSpan={11} className="teacher-fees-empty">
                    {loadingStudents
                      ? "Loading student fee records..."
                      : loadError
                        ? "Unable to load student fee records."
                        : hasTableSearchQuery
                          ? "No student found matching the provided query in your class."
                          : dbTotalStudentsForSelectedScope === 0
                            ? isClassTeacherScoped
                              ? `No students enrolled in ${assignedClassDisplayLabel} yet.`
                              : "No student fee records available."
                            : "No students found for the selected filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="additional-pagination-bar">
          <span className="additional-pagination-count">
            Showing <strong>{students.length}</strong> of{" "}
            <strong>{totalRecords}</strong> students (Page{" "}
            <strong>{page}</strong> of <strong>{totalPages}</strong>)
          </span>

          <div className="additional-pagination-controls">
            <button
              type="button"
              className="additional-page-btn"
              disabled={page <= 1 || loadingStudents}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, index) => index + 1).map(
              (pageNum) => (
                <button
                  type="button"
                  key={pageNum}
                  aria-current={pageNum === page ? "page" : undefined}
                  className={`additional-page-btn ${
                    pageNum === page ? "active" : ""
                  }`}
                  disabled={loadingStudents}
                  onClick={() => setPage(pageNum)}
                >
                  {pageNum}
                </button>
              )
            )}

            <button
              type="button"
              className="additional-page-btn"
              disabled={page >= totalPages || loadingStudents}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </section>
        </>
      ) : activeTab === "additional" ? (
        <AdditionalFeesTab
          onFeeUpdated={() => {
            void loadCounts();
            setReloadNonce((n) => n + 1);
          }}
        />
      ) : (
        <TeacherFeeConcernsTab />
      )}
    </div>
  );
}
