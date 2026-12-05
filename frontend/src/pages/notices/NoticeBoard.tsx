import React, { useState, useMemo, useEffect } from 'react';
import { Calendar, MapPin, Paperclip, ArrowRight, FileText, Inbox } from 'lucide-react';
import type { Notice } from '../../types/notice';
import { getAttachmentMediaType } from '../../types/notice';
import './notices.css';

interface NoticeBoardProps {
  notices?: Notice[];
  onMarkSeen?: () => void;
}

export const NoticeBoard: React.FC<NoticeBoardProps> = ({
  notices = [],
  onMarkSeen,
}) => {
  const [activeNotice, setActiveNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (notices.length > 0) {
      onMarkSeen?.();
    }
  }, [notices, onMarkSeen]);

  const sortedNotices = useMemo(() => {
    return [...notices].sort((a, b) => {
      const dateDiff =
        new Date(b.publishedDate).getTime() - new Date(a.publishedDate).getTime();
      return dateDiff !== 0 ? dateDiff : b.id - a.id;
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

                {notice.attachments?.[0] &&
                  getAttachmentMediaType(
                    notice.attachments[0].fileName,
                    notice.attachments[0].fileUrl
                  ) === 'image' &&
                  notice.attachments[0].fileUrl !== '#' && (
                    <div style={{ marginBottom: '12px', borderRadius: '8px', overflow: 'hidden' }}>
                      <img
                        src={notice.attachments[0].fileUrl}
                        alt={notice.attachments[0].fileName}
                        style={{ width: '100%', maxHeight: '160px', objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                  )}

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
                  {activeNotice.attachments.map((file) => {
                    const mediaType = getAttachmentMediaType(file.fileName, file.fileUrl);

                    if (mediaType === 'image' && file.fileUrl !== '#') {
                      return (
                        <div key={file.id} style={{ marginBottom: '10px' }}>
                          <img
                            src={file.fileUrl}
                            alt={file.fileName}
                            style={{
                              width: '100%',
                              maxHeight: '360px',
                              objectFit: 'contain',
                              borderRadius: '8px',
                              border: '1px solid #e2e8f0',
                              marginBottom: '6px',
                            }}
                          />
                          <a
                            href={file.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="attachment-item"
                          >
                            <FileText size={14} /> {file.fileName} ({file.fileSize})
                          </a>
                        </div>
                      );
                    }

                    return (
                      <a
                        key={file.id}
                        href={file.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="attachment-item"
                        download
                      >
                        <FileText size={14} /> {file.fileName} ({file.fileSize})
                      </a>
                    );
                  })}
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
