import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Student } from "../../types/fees";
import {
  getTeacherStudentFees,
  updateTeacherStudentFee,
  type TeacherStudentFeeRecord,
} from "../../services/fees";
import AdditionalFeesTab from "./AdditionalFeesTab";
import TeacherFeeConcernsTab from "./TeacherFeeConcernsTab";
import "./fees.css";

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

  // Section 2: Global filters
  const [selectedClass, setSelectedClass] = useState("All Classes");
  const [selectedTerm, setSelectedTerm] = useState("1");
  const [selectedStatus, setSelectedStatus] = useState("All Statuses");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");

  // Section 3: Total All Students single search bar
  const [search, setSearch] = useState("");
  const [tableSearchResults, setTableSearchResults] = useState<Student[] | null>(
    null
  );
  const [tableSearching, setTableSearching] = useState(false);

  const loadAllStudents = useCallback(async () => {
    setLoadingStudents(true);
    setLoadError("");
    try {
      const data = await getTeacherStudentFees();
      setStudents(Array.isArray(data) ? data.map(mapRecordToStudent) : []);
      setTableSearchResults(null);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Failed to load student fee records."
      );
    } finally {
      setLoadingStudents(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getTeacherStudentFees()
      .then((data) => {
        if (!active) return;
        setStudents(Array.isArray(data) ? data.map(mapRecordToStudent) : []);
        setTableSearchResults(null);
        setLoadError("");
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "Failed to load student fee records."
        );
      })
      .finally(() => {
        if (active) setLoadingStudents(false);
      });
    return () => {
      active = false;
    };
  }, []);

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

      setStudents((previousStudents) => {
        const exists = previousStudents.some((s) =>
          isSameStudentRecord(s, updatedStudent)
        );
        if (!exists) {
          return [...previousStudents, updatedStudent];
        }
        return previousStudents.map((s) =>
          isSameStudentRecord(s, updatedStudent) ? updatedStudent : s
        );
      });

      setTableSearchResults((previousResults) => {
        if (!previousResults) return null;
        return previousResults.map((s) =>
          isSameStudentRecord(s, updatedStudent) ? updatedStudent : s
        );
      });

      void getTeacherStudentFees()
        .then((freshData) => {
          if (Array.isArray(freshData)) {
            setStudents(freshData.map(mapRecordToStudent));
          }
        })
        .catch(() => {
          // Keep optimistic/response state if background refresh fails
        });

      const trimmedTableSearch = search.trim();
      if (trimmedTableSearch) {
        void getTeacherStudentFees({ query: trimmedTableSearch })
          .then((freshTableData) => {
            if (Array.isArray(freshTableData)) {
              setTableSearchResults(freshTableData.map(mapRecordToStudent));
            }
          })
          .catch(() => {
            // Keep response state if background refresh fails
          });
      }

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

  const handleTableSearch = async () => {
    const trimmedSearch = search.trim();

    if (!trimmedSearch) {
      await loadAllStudents();
      return;
    }

    setTableSearching(true);
    setLoadError("");
    try {
      const data = await getTeacherStudentFees({
        query: trimmedSearch,
      });
      setTableSearchResults(
        Array.isArray(data) ? data.map(mapRecordToStudent) : []
      );
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Failed to search student fee records."
      );
    } finally {
      setTableSearching(false);
    }
  };

  const handleClearTableSearch = () => {
    setSearch("");
    setTableSearchResults(null);
    void loadAllStudents();
  };

  const hasTableSearchQuery = Boolean(search.trim());
  const activeTableSource =
    hasTableSearchQuery && tableSearchResults !== null
      ? tableSearchResults
      : students;

  const filteredStudents = useMemo(() => {
    const term = Number(selectedTerm);
    const searchText = search.toLowerCase().trim();

    return activeTableSource
      .filter((student) => {
        const normalizedStudentClass = (student.className || "").replace(/\D+/g, "");
        const classMatch =
          selectedClass === "All Classes" ||
          student.className === selectedClass ||
          (normalizedStudentClass !== "" && normalizedStudentClass === selectedClass);

        const status = getStatus(student, term);

        const statusMatch =
          selectedStatus === "All Statuses" ||
          status === selectedStatus;

        const studentIdStr =
          student.studentId != null
            ? String(student.studentId).toLowerCase()
            : "";
        const admissionIdStr =
          student.admissionId != null
            ? String(student.admissionId).toLowerCase()
            : "";
        const admissionNumberStr = (student.admissionNumber || "").toLowerCase();
        const idCardStr = (student.idCardNumber || "").toLowerCase();

        const searchMatch =
          !searchText ||
          studentIdStr === searchText ||
          admissionIdStr === searchText ||
          admissionNumberStr === searchText ||
          idCardStr === searchText;

        return classMatch && statusMatch && searchMatch;
      })
      .sort((a, b) => {
        const feeA = Number(a.totalFee || 0);
        const feeB = Number(b.totalFee || 0);
        return sortOrder === "asc" ? feeA - feeB : feeB - feeA;
      });
  }, [activeTableSource, selectedClass, selectedTerm, selectedStatus, search, sortOrder]);

  const clearFilters = () => {
    setSelectedClass("All Classes");
    setSelectedTerm("1");
    setSelectedStatus("All Statuses");
    setSortOrder("desc");
    setSearch("");
    setTableSearchResults(null);
    void loadAllStudents();
  };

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
          <p>Teacher Portal</p>
        </div>

        <div className="teacher-fees-user">
          <span>👤</span>
          <strong>teacher</strong>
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
            <label>Select Class</label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
            >
              <option value="All Classes">All Classes</option>
              <option value="6">6th Class</option>
              <option value="7">7th Class</option>
              <option value="8">8th Class</option>
              <option value="9">9th Class</option>
              <option value="10">10th Class</option>
            </select>
          </div>

          <div className="teacher-fees-field">
            <label>Select Term</label>
            <select
              value={selectedTerm}
              onChange={(e) => setSelectedTerm(e.target.value)}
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
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              <option value="All Statuses">All Statuses</option>
              <option value="Fully Paid">Fully Paid</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Not Paid">Not Paid</option>
            </select>
          </div>

          <div className="teacher-fees-field">
            <label htmlFor="sort-annual-fee">Sort by Total Annual Fee</label>
            <select
              id="sort-annual-fee"
              value={sortOrder}
              onChange={(e) =>
                setSortOrder(e.target.value as "desc" | "asc")
              }
            >
              <option value="desc">Highest to Lowest</option>
              <option value="asc">Lowest to Highest</option>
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
        <h2>
          Total All Students (Term {termNumber}): {filteredStudents.length}
        </h2>

        <p className="teacher-fees-description">
          Student Fee List for Term {termNumber}
        </p>

        <div className="teacher-fees-search-row">
          <input
            type="text"
            placeholder="Search by Student ID / Admission ID / ID Card Number"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setTableSearchResults(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void handleTableSearch();
              }
            }}
          />

          <button
            type="button"
            className="teacher-fees-primary-btn teacher-fees-inline-search-btn"
            onClick={() => void handleTableSearch()}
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
              {filteredStudents.map((student) => {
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

              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={11} className="teacher-fees-empty">
                    {loadingStudents
                      ? "Loading student fee records..."
                      : loadError
                        ? "Unable to load student fee records."
                        : hasTableSearchQuery
                          ? "No student found matching the provided identifier."
                          : students.length === 0
                            ? "No student fee records available."
                            : "No students found for the selected filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
        </>
      ) : activeTab === "additional" ? (
        <AdditionalFeesTab
          onFeeUpdated={() => {
            void loadAllStudents();
          }}
        />
      ) : (
        <TeacherFeeConcernsTab />
      )}
    </div>
  );
}
