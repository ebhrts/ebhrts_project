import { useCallback, useEffect, useState } from "react";
import {
  ADDITIONAL_FEE_CATEGORIES,
  getAdditionalFeeDetails,
  getAdditionalFees,
  searchStudentForAdditionalFees,
  updateAdditionalFee,
  type AdditionalFeeDetailsResponse,
  type AdditionalFeePaymentRecord,
  type AdditionalFeeRecord,
  type AdditionalFeeStudentSearchResult,
  type AdditionalFeeSummary,
} from "../../services/fees";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);

const formatDate = (isoDate: string | null) => {
  if (!isoDate) return "—";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (isoDateTime: string) => {
  if (!isoDateTime) return "—";
  const parsed = new Date(isoDateTime);
  if (Number.isNaN(parsed.getTime())) return isoDateTime;
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

interface ReceiptPreview {
  fee: AdditionalFeeRecord;
  payment: AdditionalFeePaymentRecord;
}

type SummaryCardFilter = "ALL" | "FULLY_PAID" | "NOT_PAID";

const SUMMARY_CARD_HEADINGS: Record<SummaryCardFilter, string> = {
  ALL: "All Students",
  FULLY_PAID: "Fully Paid Students",
  NOT_PAID: "Pending Students",
};

interface AdditionalFeesTabProps {
  onFeeUpdated?: () => void;
}

export default function AdditionalFeesTab({
  onFeeUpdated,
}: AdditionalFeesTabProps) {
  // Update Student Fee state
  const [studentQuery, setStudentQuery] = useState("");
  const [matchedStudent, setMatchedStudent] =
    useState<AdditionalFeeStudentSearchResult | null>(null);
  const [searchingStudent, setSearchingStudent] = useState(false);
  const [feeCategory, setFeeCategory] = useState<string>(
    ADDITIONAL_FEE_CATEGORIES[0]
  );
  const [eventName, setEventName] = useState("");
  const [amount, setAmount] = useState("");
  const [updatingFee, setUpdatingFee] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [lastReceipt, setLastReceipt] = useState<ReceiptPreview | null>(null);

  // Global Additional Fee Management & Filtering state
  const [records, setRecords] = useState<AdditionalFeeRecord[]>([]);
  const [summary, setSummary] = useState<AdditionalFeeSummary>({
    totalStudents: 0,
    fullyPaidStudents: 0,
    pendingStudents: 0,
    notPaidStudents: 0,
  });
  const [totalRecords, setTotalRecords] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingTable, setLoadingTable] = useState(true);
  const [tableError, setTableError] = useState("");

  // Summary card & pagination state
  const [selectedCard, setSelectedCard] = useState<SummaryCardFilter>("ALL");

  // Modals: View Details, Payment History, Receipt
  const [viewDetailsRecord, setViewDetailsRecord] =
    useState<AdditionalFeeRecord | null>(null);
  const [historyDetails, setHistoryDetails] =
    useState<AdditionalFeeDetailsResponse | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [receiptPreview, setReceiptPreview] = useState<ReceiptPreview | null>(
    null
  );

  const loadAdditionalFees = useCallback(
    async (
      targetPage: number,
      cardFilter: SummaryCardFilter,
      isActive?: () => boolean
    ) => {
      setLoadingTable(true);
      setTableError("");
      try {
        const paymentStatus =
          cardFilter === "FULLY_PAID"
            ? "Fully Paid"
            : cardFilter === "NOT_PAID"
              ? "Pending"
              : undefined;

        const res = await getAdditionalFees({
          paymentStatus,
          page: targetPage,
          size: 10,
        });
        if (isActive && !isActive()) return;
        setRecords(Array.isArray(res.records) ? res.records : []);
        setSummary(
          res.summary || {
            totalStudents: 0,
            fullyPaidStudents: 0,
            pendingStudents: 0,
            notPaidStudents: 0,
          }
        );
        setTotalRecords(Number(res.totalRecords || 0));
        setPage(Number(res.page || 1));
        setTotalPages(Math.max(1, Number(res.totalPages || 1)));
      } catch (err) {
        if (isActive && !isActive()) return;
        setTableError(
          err instanceof Error
            ? err.message
            : "Failed to load Additional Fee records."
        );
      } finally {
        if (!isActive || isActive()) {
          setLoadingTable(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      void loadAdditionalFees(page, selectedCard, () => active);
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [page, selectedCard, loadAdditionalFees]);

  const handleSearchStudent = async () => {
    const trimmed = studentQuery.trim();
    setFormError("");
    setFormSuccess("");
    setLastReceipt(null);

    if (!trimmed) {
      setMatchedStudent(null);
      setFormError("Please enter a Student ID, Admission ID, or ID Card Number.");
      return;
    }

    setSearchingStudent(true);
    try {
      const result = await searchStudentForAdditionalFees(trimmed);
      setMatchedStudent(result);
    } catch (err) {
      setMatchedStudent(null);
      setFormError(
        err instanceof Error
          ? err.message
          : "Unable to find matching student."
      );
    } finally {
      setSearchingStudent(false);
    }
  };

  const handleClearForm = () => {
    setStudentQuery("");
    setMatchedStudent(null);
    setFeeCategory(ADDITIONAL_FEE_CATEGORIES[0]);
    setEventName("");
    setAmount("");
    setFormError("");
    setFormSuccess("");
    setLastReceipt(null);
  };

  const handleUpdateAdditionalFee = async () => {
    const trimmedIdentifier = studentQuery.trim();
    const trimmedEventName = eventName.trim();
    const parsedAmount = Number(amount);

    setFormError("");
    setFormSuccess("");
    setLastReceipt(null);

    if (!trimmedIdentifier) {
      setFormError("Please enter a Student ID, Admission ID, or ID Card Number.");
      return;
    }

    if (!feeCategory) {
      setFormError("Please select a Fee Category.");
      return;
    }

    if (!trimmedEventName) {
      setFormError("Please enter an Event Name.");
      return;
    }

    if (amount.trim() === "" || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setFormError("Payment amount must be greater than zero.");
      return;
    }

    if (matchedStudent?.existingFees?.length) {
      const matchingExisting = matchedStudent.existingFees.find(
        (f) =>
          f.feeCategory.toLowerCase() === feeCategory.toLowerCase() &&
          (f.eventName || f.feeName).trim().toLowerCase() ===
            trimmedEventName.toLowerCase()
      );
      if (matchingExisting) {
        if (matchingExisting.dueAmount === 0) {
          setFormError(
            "This Additional Fee record is already fully paid (Due Amount: ₹0)."
          );
          return;
        }
        if (parsedAmount > matchingExisting.dueAmount) {
          setFormError(
            `Payment amount cannot exceed the outstanding due amount (${formatCurrency(matchingExisting.dueAmount)}).`
          );
          return;
        }
      }
    }

    setUpdatingFee(true);
    try {
      const payload =
        matchedStudent != null
          ? {
              studentId:
                matchedStudent.studentId != null
                  ? String(matchedStudent.studentId)
                  : undefined,
              admissionId:
                matchedStudent.studentId == null &&
                matchedStudent.admissionId != null
                  ? String(matchedStudent.admissionId)
                  : undefined,
              idCardNumber:
                matchedStudent.studentId == null &&
                matchedStudent.admissionId == null &&
                matchedStudent.idCardNumber
                  ? matchedStudent.idCardNumber
                  : undefined,
              feeCategory,
              eventName: trimmedEventName,
              amount: parsedAmount,
            }
          : {
              query: trimmedIdentifier,
              feeCategory,
              eventName: trimmedEventName,
              amount: parsedAmount,
            };

      const response = await updateAdditionalFee(payload);
      const savedEventName = response.fee.eventName || response.fee.feeName;
      setFormSuccess(
        `Payment of ${formatCurrency(response.payment.amount)} recorded for "${savedEventName}" (Ref: ${response.payment.transactionReference}).`
      );
      setLastReceipt({ fee: response.fee, payment: response.payment });
      setAmount("");

      if (trimmedIdentifier) {
        void searchStudentForAdditionalFees(trimmedIdentifier)
          .then((freshStudent) => setMatchedStudent(freshStudent))
          .catch(() => {});
      }

      onFeeUpdated?.();

      await loadAdditionalFees(page, selectedCard);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Failed to save Additional Fee payment."
      );
    } finally {
      setUpdatingFee(false);
    }
  };

  const handleOpenPaymentHistory = async (record: AdditionalFeeRecord) => {
    setLoadingHistory(true);
    setHistoryError("");
    setHistoryDetails({ fee: record, payments: [] });
    try {
      const details = await getAdditionalFeeDetails(record.id);
      setHistoryDetails(details);
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : "Failed to load payment history."
      );
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSelectCard = (card: SummaryCardFilter) => {
    setSelectedCard(card);
    setPage(1);
  };

  const startIndex = totalRecords === 0 ? 0 : (page - 1) * 10 + 1;
  const endIndex = Math.min(page * 10, totalRecords);

  return (
    <>
      {/* SECTION 1: UPDATE STUDENT FEE */}
      <section className="teacher-fees-section">
        <h2>Update Student Fee</h2>

        <div className="teacher-fees-form teacher-fees-search-block">
          <div className="teacher-fees-field full">
            <label htmlFor="additional-student-id">Student ID</label>
            <div className="teacher-fees-search-row">
              <input
                id="additional-student-id"
                type="text"
                placeholder="Enter Student ID / Admission ID / ID Card Number"
                value={studentQuery}
                onChange={(e) => {
                  setStudentQuery(e.target.value);
                  setMatchedStudent(null);
                  setFormError("");
                  setFormSuccess("");
                  setLastReceipt(null);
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
                onClick={handleClearForm}
              >
                Clear
              </button>
            </div>
          </div>
        </div>

        {formError && <div className="teacher-fees-alert error">{formError}</div>}

        {formSuccess && (
          <div className="teacher-fees-alert success additional-success-banner">
            <span>{formSuccess}</span>
            {lastReceipt && (
              <button
                type="button"
                className="teacher-fees-edit-btn"
                onClick={() => setReceiptPreview(lastReceipt)}
              >
                View Receipt
              </button>
            )}
          </div>
        )}

        {matchedStudent && (
          <div className="teacher-fees-student-card">
            <div className="teacher-fees-student-card-header">
              <div>
                <h3>{matchedStudent.studentName || "Student Record"}</h3>
                <span>Matched Student &amp; Additional Fee Summary</span>
              </div>
              <span className="teacher-fees-year-badge">
                Class: {matchedStudent.className || "—"}
              </span>
            </div>

            <div className="teacher-fees-student-meta">
              <div>
                <span>Student Name</span>
                <strong>{matchedStudent.studentName || "—"}</strong>
              </div>
              <div>
                <span>Student ID</span>
                <strong>
                  {matchedStudent.studentId != null
                    ? matchedStudent.studentId
                    : "—"}
                </strong>
              </div>
              <div>
                <span>Admission ID</span>
                <strong>
                  {matchedStudent.admissionId != null
                    ? matchedStudent.admissionId
                    : "—"}
                </strong>
              </div>
              <div>
                <span>ID Card Number</span>
                <strong>{matchedStudent.idCardNumber || "—"}</strong>
              </div>
              <div>
                <span>Class</span>
                <strong>{matchedStudent.className || "—"}</strong>
              </div>
            </div>

            {matchedStudent.existingFees.length > 0 && (
              <div className="additional-existing-fees-list">
                <p className="additional-existing-fees-title">
                  Existing Additional Fees (click a record to select Category &amp; Event Name):
                </p>
                <div className="additional-existing-fees-grid">
                  {matchedStudent.existingFees.map((existing) => (
                    <button
                      type="button"
                      key={existing.id}
                      className="additional-existing-fee-chip"
                      onClick={() => {
                        setFeeCategory(existing.feeCategory);
                        setEventName(existing.eventName || existing.feeName);
                        setFormError("");
                      }}
                    >
                      <div>
                        <strong>{existing.eventName || existing.feeName}</strong>
                        <span>{existing.feeCategory}</span>
                      </div>
                      <div className="additional-existing-fee-amounts">
                        <span>Due: {formatCurrency(existing.dueAmount)}</span>
                        <span
                          className={`teacher-fees-status ${
                            existing.paymentStatus === "Fully Paid"
                              ? "fully-paid"
                              : "not-paid"
                          }`}
                        >
                          {existing.paymentStatus}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="additional-fee-form-stack">
          <div className="teacher-fees-field">
            <label htmlFor="additional-fee-category">Fee Category</label>
            <select
              id="additional-fee-category"
              value={feeCategory}
              onChange={(e) => setFeeCategory(e.target.value)}
            >
              {ADDITIONAL_FEE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="teacher-fees-field">
            <label htmlFor="additional-event-name">Event Name</label>
            <input
              id="additional-event-name"
              type="text"
              placeholder="e.g. Annual Day Celebration, Cricket Tournament, Science Exhibition, Cultural Fest"
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
            />
          </div>

          <div className="teacher-fees-field">
            <label htmlFor="additional-fee-amount">Amount (₹)</label>
            <input
              id="additional-fee-amount"
              type="number"
              min="1"
              step="any"
              placeholder="Enter received payment amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
        </div>

        <button
          type="button"
          className="teacher-fees-primary-btn"
          onClick={() => void handleUpdateAdditionalFee()}
          disabled={updatingFee}
        >
          {updatingFee ? "Updating..." : "Update Fee Record"}
        </button>
      </section>

      {/* SECTION 2: GLOBAL ADDITIONAL FEE MANAGEMENT & FILTERING */}
      <section className="teacher-fees-section">
        <h2>Global Additional Fee Management &amp; Filtering</h2>

        <p className="teacher-fees-description">
          Track additional student fees, summary counts, and transaction history.
        </p>

        {/* A. CLICKABLE SUMMARY CARDS */}
        <div className="additional-summary-grid">
          <button
            type="button"
            className={`additional-summary-card total ${
              selectedCard === "ALL" ? "selected" : ""
            }`}
            aria-pressed={selectedCard === "ALL"}
            onClick={() => handleSelectCard("ALL")}
          >
            <span>Total Students</span>
            <strong>{summary.totalStudents}</strong>
          </button>

          <button
            type="button"
            className={`additional-summary-card paid ${
              selectedCard === "FULLY_PAID" ? "selected" : ""
            }`}
            aria-pressed={selectedCard === "FULLY_PAID"}
            onClick={() => handleSelectCard("FULLY_PAID")}
          >
            <span>Fully Paid Students</span>
            <strong>{summary.fullyPaidStudents}</strong>
          </button>

          <button
            type="button"
            className={`additional-summary-card due ${
              selectedCard === "NOT_PAID" ? "selected" : ""
            }`}
            aria-pressed={selectedCard === "NOT_PAID"}
            onClick={() => handleSelectCard("NOT_PAID")}
          >
            <span>Pending Students</span>
            <strong>{summary.pendingStudents ?? summary.notPaidStudents ?? 0}</strong>
          </button>
        </div>

        <div className="additional-list-header">
          <h3>{SUMMARY_CARD_HEADINGS[selectedCard]}</h3>
          <span className="additional-list-count">
            Total Records: <strong>{totalRecords}</strong>
          </span>
        </div>

        {tableError && (
          <div className="teacher-fees-alert error" style={{ marginTop: "16px" }}>
            {tableError}
          </div>
        )}

        {/* D. STUDENT TABLE */}
        <div className="teacher-fees-table-wrapper" style={{ marginTop: "18px" }}>
          <table className="teacher-fees-table additional-fees-table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Student Name</th>
                <th>Class</th>
                <th>Fee Category</th>
                <th>Event Name</th>
                <th>Total Fee</th>
                <th>Paid Amount</th>
                <th>Due Amount</th>
                <th>Payment Status</th>
                <th>Due Date</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {records.map((record) => (
                <tr key={record.id}>
                  <td>{record.studentId != null ? record.studentId : "—"}</td>
                  <td>{record.studentName || "—"}</td>
                  <td>{record.className || "—"}</td>
                  <td>{record.feeCategory}</td>
                  <td>{record.eventName || record.feeName}</td>
                  <td>{formatCurrency(record.totalFee)}</td>
                  <td className="teacher-fees-paid">
                    {formatCurrency(record.paidAmount)}
                  </td>
                  <td className="teacher-fees-due">
                    {formatCurrency(record.dueAmount)}
                  </td>
                  <td>
                    <span
                      className={`teacher-fees-status ${
                        record.paymentStatus === "Fully Paid"
                          ? "fully-paid"
                          : "not-paid"
                      }`}
                    >
                      {record.paymentStatus}
                    </span>
                  </td>
                  <td>{formatDate(record.dueDate)}</td>
                  <td>
                    <div className="additional-table-actions">
                      <button
                        type="button"
                        className="teacher-fees-search-clear additional-action-btn"
                        onClick={() => setViewDetailsRecord(record)}
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        className="teacher-fees-edit-btn additional-action-btn"
                        onClick={() => void handleOpenPaymentHistory(record)}
                      >
                        Payment History
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {records.length === 0 && (
                <tr>
                  <td colSpan={11} className="teacher-fees-empty">
                    {loadingTable
                      ? "Loading additional fee records..."
                      : "No additional fee records found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* B. PAGINATION */}
        <div className="additional-pagination-bar">
          <span className="additional-pagination-count">
            Showing {startIndex}–{endIndex} of {totalRecords}
          </span>

          <div className="additional-pagination-controls">
            <button
              type="button"
              className="teacher-fees-search-clear additional-page-btn"
              disabled={page <= 1 || loadingTable}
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
                  disabled={loadingTable}
                  onClick={() => setPage(pageNum)}
                >
                  {pageNum}
                </button>
              )
            )}

            <button
              type="button"
              className="teacher-fees-search-clear additional-page-btn"
              disabled={page >= totalPages || loadingTable}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {/* VIEW DETAILS MODAL */}
      {viewDetailsRecord && (
        <div className="fee-modal-overlay">
          <div className="fee-modal">
            <div className="fee-modal-header">
              <div>
                <h2>Additional Fee Details</h2>
                <p>
                  {viewDetailsRecord.feeCategory} —{" "}
                  {viewDetailsRecord.eventName || viewDetailsRecord.feeName}
                </p>
              </div>
              <button
                type="button"
                className="fee-modal-close"
                onClick={() => setViewDetailsRecord(null)}
              >
                ×
              </button>
            </div>

            <div className="fee-modal-details">
              <div>
                <span>Student ID</span>
                <strong>
                  {viewDetailsRecord.studentId != null
                    ? viewDetailsRecord.studentId
                    : "—"}
                </strong>
              </div>
              <div>
                <span>Student Name</span>
                <strong>{viewDetailsRecord.studentName || "—"}</strong>
              </div>
              <div>
                <span>Class</span>
                <strong>{viewDetailsRecord.className || "—"}</strong>
              </div>
              <div>
                <span>Fee Category</span>
                <strong>{viewDetailsRecord.feeCategory}</strong>
              </div>
              <div>
                <span>Event Name</span>
                <strong>
                  {viewDetailsRecord.eventName || viewDetailsRecord.feeName}
                </strong>
              </div>
              <div>
                <span>Total Fee</span>
                <strong>{formatCurrency(viewDetailsRecord.totalFee)}</strong>
              </div>
              <div>
                <span>Paid Amount</span>
                <strong className="green">
                  {formatCurrency(viewDetailsRecord.paidAmount)}
                </strong>
              </div>
              <div>
                <span>Due Amount</span>
                <strong className="red">
                  {formatCurrency(viewDetailsRecord.dueAmount)}
                </strong>
              </div>
              <div>
                <span>Payment Status</span>
                <strong>{viewDetailsRecord.paymentStatus}</strong>
              </div>
              <div>
                <span>Due Date</span>
                <strong>{formatDate(viewDetailsRecord.dueDate)}</strong>
              </div>
            </div>

            <button
              type="button"
              className="fee-confirm-button"
              onClick={() => {
                const target = viewDetailsRecord;
                setViewDetailsRecord(null);
                void handleOpenPaymentHistory(target);
              }}
            >
              View Payment History
            </button>

            <button
              type="button"
              className="fee-cancel-button"
              onClick={() => setViewDetailsRecord(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* PAYMENT HISTORY MODAL */}
      {historyDetails && (
        <div className="fee-modal-overlay">
          <div className="fee-modal additional-history-modal">
            <div className="fee-modal-header">
              <div>
                <h2>Payment History</h2>
                <p>
                  {historyDetails.fee.studentName} (
                  {historyDetails.fee.eventName || historyDetails.fee.feeName})
                </p>
              </div>
              <button
                type="button"
                className="fee-modal-close"
                onClick={() => setHistoryDetails(null)}
              >
                ×
              </button>
            </div>

            <div className="fee-modal-details">
              <div>
                <span>Total Fee</span>
                <strong>{formatCurrency(historyDetails.fee.totalFee)}</strong>
              </div>
              <div>
                <span>Paid Amount</span>
                <strong className="green">
                  {formatCurrency(historyDetails.fee.paidAmount)}
                </strong>
              </div>
              <div>
                <span>Due Amount</span>
                <strong className="red">
                  {formatCurrency(historyDetails.fee.dueAmount)}
                </strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{historyDetails.fee.paymentStatus}</strong>
              </div>
            </div>

            {historyError && (
              <div className="teacher-fees-alert error">{historyError}</div>
            )}

            {loadingHistory ? (
              <p className="additional-modal-empty">
                Loading payment transactions...
              </p>
            ) : historyDetails.payments.length === 0 ? (
              <p className="additional-modal-empty">
                No payment transactions recorded yet.
              </p>
            ) : (
              <div className="teacher-fees-table-wrapper">
                <table className="teacher-fees-table additional-history-table">
                  <thead>
                    <tr>
                      <th>Payment Date</th>
                      <th>Amount</th>
                      <th>Mode</th>
                      <th>Transaction / Ref ID</th>
                      <th>Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyDetails.payments.map((payment) => (
                      <tr key={payment.id}>
                        <td>{formatDateTime(payment.paymentDate)}</td>
                        <td className="teacher-fees-paid">
                          {formatCurrency(payment.amount)}
                        </td>
                        <td>{payment.paymentMode}</td>
                        <td>{payment.transactionReference}</td>
                        <td>
                          <button
                            type="button"
                            className="teacher-fees-edit-btn"
                            onClick={() =>
                              setReceiptPreview({
                                fee: historyDetails.fee,
                                payment,
                              })
                            }
                          >
                            View Receipt
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <button
              type="button"
              className="fee-cancel-button"
              style={{ marginTop: "18px" }}
              onClick={() => setHistoryDetails(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* RECEIPT MODAL */}
      {receiptPreview && (
        <div className="fee-modal-overlay">
          <div className="fee-modal additional-receipt-modal">
            <div className="fee-modal-header">
              <div>
                <h2>Payment Receipt</h2>
                <p>EduSchool — Additional Fee Transaction</p>
              </div>
              <button
                type="button"
                className="fee-modal-close"
                onClick={() => setReceiptPreview(null)}
              >
                ×
              </button>
            </div>

            <div className="fee-modal-details">
              <div>
                <span>Transaction Reference</span>
                <strong>{receiptPreview.payment.transactionReference}</strong>
              </div>
              <div>
                <span>Payment Date</span>
                <strong>
                  {formatDateTime(receiptPreview.payment.paymentDate)}
                </strong>
              </div>
              <div>
                <span>Student ID</span>
                <strong>
                  {receiptPreview.fee.studentId != null
                    ? receiptPreview.fee.studentId
                    : "—"}
                </strong>
              </div>
              <div>
                <span>Student Name</span>
                <strong>{receiptPreview.fee.studentName || "—"}</strong>
              </div>
              <div>
                <span>Class</span>
                <strong>{receiptPreview.fee.className || "—"}</strong>
              </div>
              <div>
                <span>Fee Category</span>
                <strong>{receiptPreview.fee.feeCategory}</strong>
              </div>
              <div>
                <span>Event Name</span>
                <strong>
                  {receiptPreview.fee.eventName || receiptPreview.fee.feeName}
                </strong>
              </div>
              <div>
                <span>Payment Mode</span>
                <strong>{receiptPreview.payment.paymentMode}</strong>
              </div>
              <div>
                <span>Amount Paid</span>
                <strong className="green">
                  {formatCurrency(receiptPreview.payment.amount)}
                </strong>
              </div>
              <div>
                <span>Remaining Due</span>
                <strong className="red">
                  {formatCurrency(receiptPreview.fee.dueAmount)}
                </strong>
              </div>
              <div>
                <span>Payment Status</span>
                <strong>{receiptPreview.fee.paymentStatus}</strong>
              </div>
            </div>

            <button
              type="button"
              className="fee-confirm-button"
              onClick={() => window.print()}
            >
              Print Receipt
            </button>

            <button
              type="button"
              className="fee-cancel-button"
              onClick={() => setReceiptPreview(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
