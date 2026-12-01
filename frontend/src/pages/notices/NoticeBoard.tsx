import React, { useState, useMemo } from 'react';
import { Calendar, MapPin, Paperclip, ArrowRight, FileText, Inbox } from 'lucide-react';
import type { Notice } from '../../types/notice';
import './NoticeBoard.css';

interface NoticeBoardProps {
  notices?: Notice[];
}

export const NoticeBoard: React.FC<NoticeBoardProps> = ({ notices = [] }) => {
  const [activeNotice, setActiveNotice] = useState<Notice | null>(null);

  const sortedNotices = useMemo(() => {
    return [...notices].sort((a, b) => {
      if (a.isPinned === b.isPinned) {
        return new Date(b.publishedDate).getTime() - new Date(a.publishedDate).getTime();
      }
      return a.isPinned ? -1 : 1;
    });
  }, [notices]);

  return (
    <div className="noticeboard-page">
      {/* Main Board Container */}
      <main className="board-main-container">
        {/* Board Title Banner */}
        <div className="board-banner">
          <div>
            <h1>Campus Notice Board</h1>
            <p>Official announcements, examination schedules, event alerts, and holidays.</p>
          </div>
        </div>

        {/* Notice Board Grid Layout */}
        <div className="notices-grid">
          {sortedNotices.length === 0 ? (
            <div className="empty-state">
              <Inbox size={36} className="empty-icon" />
              <h3>No notices posted yet</h3>
              <p>New announcements and circulars will appear here once published.</p>
            </div>
          ) : (
            sortedNotices.map((notice) => (
              <article
                key={notice.id}
                className={`notice-card notice-theme-${notice.category.toLowerCase()}`}
                onClick={() => setActiveNotice(notice)}
              >
                {/* Top Category Accent Line */}
                <div className="card-accent-bar" />

                <div className="card-header">
                  <span className={`category-pill category-${notice.category.toLowerCase()}`}>
                    {notice.category}
                  </span>
                  <span className="notice-date">
                    <Calendar size={13} /> {notice.publishedDate}
                  </span>
                </div>

                <h3 className="notice-title">{notice.title}</h3>

                {notice.venue && (
                  <div className="notice-venue">
                    <MapPin size={13} /> <strong>Venue:</strong> {notice.venue}
                  </div>
                )}

                <p className="notice-snippet">{notice.content}</p>

                <div className="card-footer">
                  {notice.attachments && notice.attachments.length > 0 ? (
                    <span className="attachments-badge">
                      <Paperclip size={12} /> {notice.attachments.length} Attachment
                    </span>
                  ) : (
                    <span />
                  )}
                  <span className="read-more-link">
                    Read Notice <ArrowRight size={13} />
                  </span>
                </div>
              </article>
            ))
          )}
        </div>
      </main>

      {/* Detail Modal */}
      {activeNotice && (
        <div className="modal-overlay" onClick={() => setActiveNotice(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className={`category-pill category-${activeNotice.category.toLowerCase()}`}>
                  {activeNotice.category}
                </span>
                <h2>{activeNotice.title}</h2>
              </div>
              <button
                className="close-btn"
                onClick={() => setActiveNotice(null)}
                aria-label="Close"
              >
                &times;
              </button>
            </div>

            <div className="modal-body">
              <div className="modal-meta-bar">
                <span><Calendar size={14} /> <strong>Date:</strong> {activeNotice.publishedDate}</span>
                {activeNotice.venue && (
                  <span><MapPin size={14} /> <strong>Venue:</strong> {activeNotice.venue}</span>
                )}
              </div>

              <div className="modal-text-content">
                <p>{activeNotice.content}</p>
              </div>

              {activeNotice.attachments && activeNotice.attachments.length > 0 && (
                <div className="modal-attachments">
                  <h4>Official Attachments</h4>
                  {activeNotice.attachments.map((file) => (
                    <a
                      key={file.id}
                      href={file.fileUrl}
                      className="attachment-item"
                      download
                    >
                      <FileText size={14} /> {file.fileName} ({file.fileSize})
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                className="btn-secondary"
                onClick={() => setActiveNotice(null)}
              >
                Close Circular
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
