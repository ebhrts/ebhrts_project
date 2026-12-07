import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  FEE_CONCERN_CATEGORIES,
  formatDateDDMMYYYY,
  getCurrentStudentForFees,
  getStudentFeeConcerns,
  submitStudentFeeConcern,
  type CurrentStudentProfile,
  type FeeConcernRecord,
} from "../../services/fees";
import "./fees.css";

interface StudentFeeConcernsSectionProps {
  studentProfile?: CurrentStudentProfile | null;
}

function resolveStatusBadgeClass(status: string): string {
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

export default function StudentFeeConcernsSection({
  studentProfile,
}: StudentFeeConcernsSectionProps) {
  const [profile, setProfile] = useState<CurrentStudentProfile | null>(
    studentProfile ?? null
  );
  const [concerns, setConcerns] = useState<FeeConcernRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [concernCategory, setConcernCategory] = useState<string>(
    FEE_CONCERN_CATEGORIES[0]
  );
  const [concernMessage, setConcernMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState("");

  useEffect(() => {
    if (!studentProfile?.id) return;
    const timer = window.setTimeout(() => {
      setProfile(studentProfile);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [studentProfile]);

  const fetchConcernsData = useCallback(async (isActive?: () => boolean) => {
    try {
      const [concernList, loadedProfile] = await Promise.all([
        getStudentFeeConcerns(),
        studentProfile?.id
          ? Promise.resolve(studentProfile)
          : getCurrentStudentForFees(),
      ]);
      if (isActive && !isActive()) return;
      setConcerns(Array.isArray(concernList) ? concernList : []);
      if (loadedProfile?.id) {
        setProfile(loadedProfile);
      }
      setLoadError("");
    } catch (err) {
      if (isActive && !isActive()) return;
      setLoadError(
        err instanceof Error
          ? err.message
          : "Unable to load your fee concerns."
      );
    } finally {
      if (!isActive || isActive()) {
        setLoading(false);
      }
    }
  }, [studentProfile]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      void fetchConcernsData(() => active);
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [fetchConcernsData]);

  const studentFullName = profile
    ? `${profile.firstName || ""} ${profile.lastName || ""}`.trim()
    : "";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    setSubmitSuccess("");

    if (!concernCategory.trim()) {
      setSubmitError("Please select a Concern Category.");
      return;
    }

    const trimmedMessage = concernMessage.trim();
    if (!trimmedMessage) {
      setSubmitError("Please describe your concern in the Concern Message box.");
      return;
    }

    setSubmitting(true);
    try {
      await submitStudentFeeConcern({
        concernCategory,
        concernMessage: trimmedMessage,
      });
      setSubmitSuccess("Your fee concern has been submitted successfully.");
      setConcernMessage("");
      setShowForm(false);
      await fetchConcernsData();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to submit fee concern."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="fee-concerns-section" aria-label="Fee Concerns">
      <div className="fee-concerns-header">
        <div>
          <h2>Fee Concerns</h2>
          <p>
            Submit fee-related questions or track responses from your teacher.
          </p>
        </div>

        <button
          type="button"
          className="fee-concern-raise-btn"
          onClick={() => {
            setShowForm((prev) => !prev);
            setSubmitError("");
            setSubmitSuccess("");
          }}
        >
          {showForm ? "Close Form" : "Raise Fee Concern"}
        </button>
      </div>

      {submitError && (
        <div className="fee-concern-alert error" role="alert">
          {submitError}
        </div>
      )}

      {submitSuccess && (
        <div className="fee-concern-alert success" role="status">
          {submitSuccess}
        </div>
      )}

      {showForm && (
        <form className="fee-concern-form" onSubmit={handleSubmit}>
          <div className="fee-concern-form-grid">
            <div className="fee-concern-field">
              <label htmlFor="concern-student-id">Student ID</label>
              <input
                id="concern-student-id"
                type="text"
                value={profile?.id != null ? String(profile.id) : ""}
                readOnly
                disabled
              />
            </div>

            <div className="fee-concern-field">
              <label htmlFor="concern-student-name">Student Name</label>
              <input
                id="concern-student-name"
                type="text"
                value={studentFullName}
                readOnly
                disabled
              />
            </div>

            <div className="fee-concern-field">
              <label htmlFor="concern-student-class">Class</label>
              <input
                id="concern-student-class"
                type="text"
                value={profile?.studentClass || ""}
                readOnly
                disabled
              />
            </div>

            <div className="fee-concern-field">
              <label htmlFor="concern-category">Concern Category</label>
              <select
                id="concern-category"
                value={concernCategory}
                onChange={(e) => setConcernCategory(e.target.value)}
              >
                {FEE_CONCERN_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="fee-concern-field full">
              <label htmlFor="concern-message">Concern Message</label>
              <textarea
                id="concern-message"
                rows={4}
                placeholder="Describe your fee or payment concern in detail..."
                value={concernMessage}
                onChange={(e) => setConcernMessage(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="fee-concern-form-actions">
            <button
              type="submit"
              className="fee-concern-submit-btn"
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Submit Concern"}
            </button>

            <button
              type="button"
              className="fee-concern-cancel-btn"
              onClick={() => {
                setShowForm(false);
                setSubmitError("");
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="fee-concern-list-block">
        <h3>My Fee Concerns</h3>

        {loadError && (
          <div className="fee-concern-alert error" role="alert">
            {loadError}
          </div>
        )}

        <div className="fee-concern-table-wrapper">
          <table className="fee-concern-table">
            <thead>
              <tr>
                <th>Concern Category</th>
                <th>Concern Message</th>
                <th>Submitted Date</th>
                <th>Current Status</th>
                <th>Teacher Response</th>
              </tr>
            </thead>
            <tbody>
              {concerns.map((concern) => (
                <tr key={concern.id}>
                  <td>{concern.concernCategory}</td>
                  <td className="fee-concern-message-cell">
                    {concern.concernMessage}
                  </td>
                  <td>{formatDateDDMMYYYY(concern.submittedDate)}</td>
                  <td>
                    <span className={resolveStatusBadgeClass(concern.status)}>
                      {concern.status}
                    </span>
                  </td>
                  <td className="fee-concern-response-cell">
                    {concern.teacherResponse?.trim() || "—"}
                  </td>
                </tr>
              ))}

              {concerns.length === 0 && (
                <tr>
                  <td colSpan={5} className="fee-concern-empty">
                    {loading
                      ? "Loading your fee concerns..."
                      : "You have not raised any fee concerns yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
