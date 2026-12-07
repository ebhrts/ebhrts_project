import { useCallback, useEffect, useState } from "react";
import {
  FEE_CONCERN_STATUSES,
  formatDateDDMMYYYY,
  getTeacherFeeConcerns,
  updateTeacherFeeConcern,
  type FeeConcernRecord,
  type FeeConcernSummary,
} from "../../services/fees";

function resolveTeacherConcernBadge(status: string): string {
  switch (status) {
    case "Resolved":
      return "fee-concern-status resolved";
    case "Under Review":
      return "fee-concern-status under-review";
    case "Rejected":
      return "fee-concern-status rejected";
    default:
      return "fee-concern-status pending";
  }
}

export default function TeacherFeeConcernsTab() {
  const [concerns, setConcerns] = useState<FeeConcernRecord[]>([]);
  const [summary, setSummary] = useState<FeeConcernSummary>({
    totalConcerns: 0,
    pendingConcerns: 0,
    resolvedConcerns: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [selectedConcern, setSelectedConcern] =
    useState<FeeConcernRecord | null>(null);
  const [modalMode, setModalMode] = useState<"view" | "respond" | "status">(
    "view"
  );
  const [editStatus, setEditStatus] = useState<string>("Pending");
  const [editResponse, setEditResponse] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");

  const loadConcerns = useCallback(async (isActive?: () => boolean) => {
    try {
      const data = await getTeacherFeeConcerns();
      if (isActive && !isActive()) return;
      setSummary(
        data.summary || {
          totalConcerns: 0,
          pendingConcerns: 0,
          resolvedConcerns: 0,
        }
      );
      setConcerns(Array.isArray(data.concerns) ? data.concerns : []);
      setError("");
    } catch (err) {
      if (isActive && !isActive()) return;
      setError(
        err instanceof Error ? err.message : "Failed to load fee concerns."
      );
    } finally {
      if (!isActive || isActive()) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      void loadConcerns(() => active);
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [loadConcerns]);

  const openModal = (
    concern: FeeConcernRecord,
    mode: "view" | "respond" | "status"
  ) => {
    setSelectedConcern(concern);
    setModalMode(mode);
    setEditStatus(concern.status || "Pending");
    setEditResponse(concern.teacherResponse || "");
    setModalError("");
  };

  const handleSaveUpdate = async () => {
    if (!selectedConcern) return;
    setModalError("");
    setSuccessMsg("");
    setSaving(true);
    try {
      const updated = await updateTeacherFeeConcern(selectedConcern.id, {
        status: editStatus,
        teacherResponse: editResponse,
      });
      setSelectedConcern(null);
      setSuccessMsg(
        `Fee concern #${updated.id} updated to "${updated.status}".`
      );
      await loadConcerns();
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Failed to update fee concern."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <section className="teacher-fees-section">
        <h2>Fee Concerns</h2>
        <p className="teacher-fees-description">
          Review student-submitted fee concerns, provide teacher responses, and
          update concern statuses.
        </p>

        {/* SUMMARY CARDS */}
        <div className="additional-summary-grid">
          <div className="additional-summary-card total concern-summary-static">
            <span>Total Concerns</span>
            <strong>{summary.totalConcerns}</strong>
          </div>

          <div className="additional-summary-card due concern-summary-static">
            <span>Pending Concerns</span>
            <strong>{summary.pendingConcerns}</strong>
          </div>

          <div className="additional-summary-card paid concern-summary-static">
            <span>Resolved Concerns</span>
            <strong>{summary.resolvedConcerns}</strong>
          </div>
        </div>

        {error && <div className="teacher-fees-alert error">{error}</div>}
        {successMsg && (
          <div className="teacher-fees-alert success">{successMsg}</div>
        )}

        {/* FEE CONCERNS LIST */}
        <div className="teacher-fees-table-wrapper" style={{ marginTop: "18px" }}>
          <table className="teacher-fees-table teacher-concerns-table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Student Name</th>
                <th>Class</th>
                <th>Concern Category</th>
                <th>Concern Message</th>
                <th>Submitted Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {concerns.map((concern) => (
                <tr key={concern.id}>
                  <td>{concern.studentId}</td>
                  <td>{concern.studentName || "—"}</td>
                  <td>{concern.className || "—"}</td>
                  <td>{concern.concernCategory}</td>
                  <td className="fee-concern-message-cell">
                    {concern.concernMessage}
                  </td>
                  <td>{formatDateDDMMYYYY(concern.submittedDate)}</td>
                  <td>
                    <span className={resolveTeacherConcernBadge(concern.status)}>
                      {concern.status}
                    </span>
                  </td>
                  <td>
                    <div className="additional-table-actions">
                      <button
                        type="button"
                        className="teacher-fees-search-clear additional-action-btn"
                        onClick={() => openModal(concern, "view")}
                      >
                        View Concern
                      </button>
                      <button
                        type="button"
                        className="teacher-fees-edit-btn additional-action-btn"
                        onClick={() => openModal(concern, "respond")}
                      >
                        Add Response
                      </button>
                      <button
                        type="button"
                        className="teacher-fees-primary-btn additional-action-btn concern-status-action-btn"
                        onClick={() => openModal(concern, "status")}
                      >
                        Update Status
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {concerns.length === 0 && (
                <tr>
                  <td colSpan={8} className="teacher-fees-empty">
                    {loading
                      ? "Loading fee concerns..."
                      : "No student fee concerns found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* VIEW / RESPOND / UPDATE STATUS MODAL */}
      {selectedConcern && (
        <div className="fee-modal-overlay">
          <div className="fee-modal additional-history-modal">
            <div className="fee-modal-header">
              <div>
                <h2>
                  {modalMode === "respond"
                    ? "Add Teacher Response"
                    : modalMode === "status"
                      ? "Update Concern Status"
                      : "Fee Concern Details"}
                </h2>
                <p>
                  {selectedConcern.studentName} (Student ID:{" "}
                  {selectedConcern.studentId}) — {selectedConcern.className}
                </p>
              </div>
              <button
                type="button"
                className="fee-modal-close"
                onClick={() => setSelectedConcern(null)}
              >
                ×
              </button>
            </div>

            <div className="fee-modal-details">
              <div>
                <span>Student ID</span>
                <strong>{selectedConcern.studentId}</strong>
              </div>
              <div>
                <span>Student Name</span>
                <strong>{selectedConcern.studentName || "—"}</strong>
              </div>
              <div>
                <span>Class</span>
                <strong>{selectedConcern.className || "—"}</strong>
              </div>
              <div>
                <span>Concern Category</span>
                <strong>{selectedConcern.concernCategory}</strong>
              </div>
              <div>
                <span>Submitted Date</span>
                <strong>
                  {formatDateDDMMYYYY(selectedConcern.submittedDate)}
                </strong>
              </div>
              <div>
                <span>Current Status</span>
                <strong>{selectedConcern.status}</strong>
              </div>
            </div>

            <div className="concern-modal-message-box">
              <span>Concern Message</span>
              <p>{selectedConcern.concernMessage}</p>
            </div>

            <div className="concern-modal-edit-fields">
              <div className="teacher-fees-field">
                <label htmlFor="teacher-concern-status">Update Status</label>
                <select
                  id="teacher-concern-status"
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                >
                  {FEE_CONCERN_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="teacher-fees-field">
                <label htmlFor="teacher-concern-response">
                  Teacher Response
                </label>
                <textarea
                  id="teacher-concern-response"
                  rows={4}
                  placeholder="Write your response to the student..."
                  value={editResponse}
                  onChange={(e) => setEditResponse(e.target.value)}
                  autoFocus={modalMode === "respond"}
                />
              </div>
            </div>

            {modalError && (
              <div
                className="teacher-fees-alert error"
                style={{ marginTop: "12px" }}
              >
                {modalError}
              </div>
            )}

            <button
              type="button"
              className="fee-confirm-button"
              disabled={saving}
              onClick={() => void handleSaveUpdate()}
            >
              {saving ? "Saving..." : "Save Response & Status"}
            </button>

            <button
              type="button"
              className="fee-cancel-button"
              onClick={() => setSelectedConcern(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
