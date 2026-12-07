import { useEffect, useState, type FormEvent } from "react";
import {
  Calendar,
  NotebookPen,
  Pencil,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { getAuthHeaders } from "../../services/authService";
import {
  createTodayDiaryEntry,
  deleteDiaryEntry,
  searchDiaryEntryByDate,
  updateDiaryEntry,
  type DiaryEntryDto,
  type SearchDiaryResponse,
} from "../../services/studentDiaryService";

const DIARY_PLACEHOLDER =
  "Write what you learned today, topics covered, syllabus completed, homework, or anything you want to remember...";

function getFallbackTodayInfo(): { date: string; dayName: string } {
  const now = new Date();
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const dayName = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
  }).format(now);
  return { date, dayName };
}

function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return "—";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

function formatUpdatedTimestamp(timestamp: string): string {
  if (!timestamp) return "";
  const parsed = new Date(timestamp);
  if (Number.isNaN(parsed.getTime())) {
    return timestamp.replace("T", " ").slice(0, 16);
  }
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

export default function StudentDiary() {
  const fallbackToday = getFallbackTodayInfo();

  const [todayDate, setTodayDate] = useState(fallbackToday.date);
  const [todayDayName, setTodayDayName] = useState(fallbackToday.dayName);
  const [todayEntry, setTodayEntry] = useState<DiaryEntryDto | null>(null);
  const [loading, setLoading] = useState(true);

  const [newContent, setNewContent] = useState("");
  const [savingNew, setSavingNew] = useState(false);

  const [searchDateInput, setSearchDateInput] = useState("");
  const [activeSearchDate, setActiveSearchDate] = useState("");
  const [searchResult, setSearchResult] = useState<SearchDiaryResponse | null>(null);
  const [searching, setSearching] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<DiaryEntryDto | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let active = true;

    fetch("http://localhost:8080/api/student/diary/today", {
      headers: getAuthHeaders(),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(data?.message || `Failed to load today's diary (${res.status})`);
        }
        return data;
      })
      .then((data) => {
        if (active && data) {
          if (data.todayDate) setTodayDate(data.todayDate);
          if (data.todayDayName) setTodayDayName(data.todayDayName);
          setTodayEntry(data.entry ?? null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your personal diary right now."
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSaveNewEntry = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!newContent.trim()) {
      setError("Please write something before saving your diary entry.");
      return;
    }

    setSavingNew(true);
    try {
      const saved = await createTodayDiaryEntry(newContent.trim());
      setTodayEntry(saved);
      setNewContent("");
      setSuccessMessage("Today's diary entry saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save diary entry."
      );
    } finally {
      setSavingNew(false);
    }
  };

  const handleSearchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!searchDateInput) {
      setError("Please select a date to search your diary.");
      return;
    }

    setSearching(true);
    setEditingId(null);
    setEditContent("");
    try {
      const result = await searchDiaryEntryByDate(searchDateInput);
      setActiveSearchDate(searchDateInput);
      setSearchResult(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to search diary entry."
      );
    } finally {
      setSearching(false);
    }
  };

  const handleClearSearch = () => {
    setSearchDateInput("");
    setActiveSearchDate("");
    setSearchResult(null);
    setEditingId(null);
    setEditContent("");
    setError("");
    setSuccessMessage("");
  };

  const startEditing = (entry: DiaryEntryDto) => {
    setError("");
    setSuccessMessage("");
    setEditingId(entry.id);
    setEditContent(entry.diaryContent);
  };

  const handleCancelEdit = () => {
    if (savingEdit) return;
    setEditingId(null);
    setEditContent("");
  };

  const handleSaveEdit = async (e: FormEvent, entry: DiaryEntryDto) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!editContent.trim()) {
      setError("Diary entry cannot be empty.");
      return;
    }

    setSavingEdit(true);
    try {
      const updated = await updateDiaryEntry(entry.id, editContent.trim());
      if (todayEntry && todayEntry.id === updated.id) {
        setTodayEntry(updated);
      }
      if (searchResult?.entry && searchResult.entry.id === updated.id) {
        setSearchResult({
          ...searchResult,
          exists: true,
          entry: updated,
        });
      }
      setEditingId(null);
      setEditContent("");
      setSuccessMessage("Diary entry updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update diary entry."
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setError("");
    setSuccessMessage("");
    setDeleting(true);

    try {
      const deletedId = deleteTarget.id;
      await deleteDiaryEntry(deletedId);

      if (todayEntry && todayEntry.id === deletedId) {
        setTodayEntry(null);
        setNewContent("");
      }
      if (searchResult?.entry && searchResult.entry.id === deletedId) {
        setSearchResult({
          ...searchResult,
          exists: false,
          entry: null,
          message: "No diary entry found for this date.",
        });
      }

      if (editingId === deletedId) {
        setEditingId(null);
        setEditContent("");
      }

      setDeleteTarget(null);
      setSuccessMessage("Diary entry deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete diary entry."
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const renderSavedEntryCard = (entry: DiaryEntryDto) => {
    const isEditingThis = editingId === entry.id;

    return (
      <div className="diary-entry-card">
        <div className="diary-entry-meta">
          <div className="diary-date-pill">
            <Calendar size={16} />
            <span>{formatDisplayDate(entry.diaryDate)}</span>
            <span className="diary-day-badge">{entry.dayName}</span>
          </div>

          {!isEditingThis && (
            <div className="diary-card-actions">
              <button
                type="button"
                className="diary-btn-edit"
                onClick={() => startEditing(entry)}
              >
                <Pencil size={14} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                className="diary-btn-delete"
                onClick={() => setDeleteTarget(entry)}
              >
                <Trash2 size={14} />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>

        {isEditingThis ? (
          <form
            className="diary-edit-form"
            onSubmit={(e) => handleSaveEdit(e, entry)}
          >
            <textarea
              className="diary-textarea"
              rows={7}
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              placeholder={DIARY_PLACEHOLDER}
              maxLength={10000}
              disabled={savingEdit}
              required
            />
            <div className="diary-form-actions">
              <button
                type="button"
                className="student-btn-secondary"
                onClick={handleCancelEdit}
                disabled={savingEdit}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="password-submit-btn"
                disabled={savingEdit}
              >
                {savingEdit ? "Saving Changes..." : "Save Changes"}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="diary-entry-content">{entry.diaryContent}</div>
            {entry.updatedAt && (
              <p className="diary-entry-timestamp">
                Last saved: {formatUpdatedTimestamp(entry.updatedAt)}
              </p>
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <div className="student-page">
      <div className="diary-page-header">
        <div>
          <h1>Personal Diary</h1>
          <p className="student-welcome">
            Record what you learned today, syllabus covered, homework, and key takeaways.
          </p>
        </div>

        <div className="diary-today-chip">
          <NotebookPen size={18} />
          <div>
            <span>Today</span>
            <strong>
              {formatDisplayDate(todayDate)} ({todayDayName})
            </strong>
          </div>
        </div>
      </div>

      {/* Search Diary by Date */}
      <div className="student-info-section diary-search-section">
        <form className="diary-search-form" onSubmit={handleSearchSubmit}>
          <div className="diary-search-field">
            <label htmlFor="diary-date-search">Search Diary by Date</label>
            <input
              id="diary-date-search"
              type="date"
              value={searchDateInput}
              onChange={(e) => setSearchDateInput(e.target.value)}
              disabled={searching}
            />
          </div>

          <div className="diary-search-actions">
            <button
              type="submit"
              className="password-submit-btn diary-search-btn"
              disabled={searching || !searchDateInput}
            >
              <Search size={15} />
              <span>{searching ? "Searching..." : "Search"}</span>
            </button>

            {(activeSearchDate || searchDateInput) && (
              <button
                type="button"
                className="student-btn-secondary"
                onClick={handleClearSearch}
                disabled={searching}
              >
                Clear Search
              </button>
            )}
          </div>
        </form>
      </div>

      {error && (
        <div className="password-alert password-alert-error" role="alert">
          {error}
        </div>
      )}

      {successMessage && (
        <div className="password-alert password-alert-success" role="status">
          {successMessage}
        </div>
      )}

      {/* Main Diary Area */}
      <div className="student-info-section diary-main-section">
        {loading ? (
          <p className="diary-status-text">Loading your personal diary...</p>
        ) : activeSearchDate && searchResult ? (
          <div>
            <div className="diary-section-top">
              <div>
                <h2>Search Result</h2>
                <p className="diary-subnote">
                  Showing entry for{" "}
                  <strong>
                    {formatDisplayDate(searchResult.date)} ({searchResult.dayName})
                  </strong>
                </p>
              </div>
              <button
                type="button"
                className="student-btn-secondary"
                onClick={handleClearSearch}
              >
                Back to Today
              </button>
            </div>

            {searchResult.exists && searchResult.entry ? (
              renderSavedEntryCard(searchResult.entry)
            ) : (
              <div className="diary-empty-state" role="status">
                No diary entry found for this date.
              </div>
            )}
          </div>
        ) : todayEntry ? (
          <div>
            <div className="diary-section-top">
              <div>
                <h2>Today&apos;s Diary Entry</h2>
                <p className="diary-subnote">
                  One entry is maintained per day. You can edit or delete today&apos;s note anytime.
                </p>
              </div>
            </div>

            {renderSavedEntryCard(todayEntry)}
          </div>
        ) : (
          <div>
            <div className="diary-section-top">
              <div>
                <h2>Today&apos;s Learning Log</h2>
                <p className="diary-subnote">
                  {formatDisplayDate(todayDate)} &bull; {todayDayName}
                </p>
              </div>
            </div>

            <form className="diary-create-form" onSubmit={handleSaveNewEntry}>
              <textarea
                className="diary-textarea"
                rows={8}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder={DIARY_PLACEHOLDER}
                maxLength={10000}
                disabled={savingNew}
                required
              />
              <div className="diary-form-actions">
                <button
                  type="submit"
                  className="password-submit-btn"
                  disabled={savingNew}
                >
                  {savingNew ? "Saving Entry..." : "Save Entry"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          className="student-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-diary-modal-title"
        >
          <div className="student-modal student-modal-compact">
            <div className="student-modal-header">
              <div>
                <h2 id="delete-diary-modal-title">Delete Diary Entry</h2>
                <p>
                  Are you sure you want to delete your diary entry for{" "}
                  <strong>
                    {formatDisplayDate(deleteTarget.diaryDate)} ({deleteTarget.dayName})
                  </strong>
                  ?
                </p>
              </div>
              <button
                type="button"
                className="student-modal-close"
                onClick={() => !deleting && setDeleteTarget(null)}
                disabled={deleting}
                aria-label="Close delete confirmation"
              >
                <X size={18} />
              </button>
            </div>

            <div className="student-modal-actions">
              <button
                type="button"
                className="student-btn-secondary"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="diary-btn-delete-confirm"
                onClick={handleConfirmDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
