import React, { useState } from 'react';
import {
  MapPin,
  UploadCloud,
  FileText,
  X,
  Pencil,
  Trash2,
  Plus,
} from 'lucide-react';
import type { Category, Notice } from '../../types/notice';
import './CreateNotice.css';

interface CreateNoticeProps {
  notices: Notice[];
  onAddNotice: (notice: Notice) => void;
  onUpdateNotice: (notice: Notice) => void;
  onDeleteNotice: (id: number) => void;
}

const CATEGORIES: { label: string; value: Category }[] = [
  { label: 'Event', value: 'EVENT' },
  { label: 'Academic', value: 'ACADEMIC' },
  { label: 'Examination', value: 'EXAM' },
  { label: 'Holiday', value: 'HOLIDAY' },
  { label: 'Sports', value: 'SPORTS' },
  { label: 'Fees & Finance', value: 'FEES' },
  { label: 'General Circular', value: 'GENERAL' },
];

const getCurrentDate = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const CreateNotice: React.FC<CreateNoticeProps> = ({
  notices,
  onAddNotice,
  onUpdateNotice,
  onDeleteNotice,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('EVENT');
  const [venue, setVenue] = useState('');
  const [content, setContent] = useState('');
  const [attachedFileName, setAttachedFileName] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setAttachedFileName(e.target.files[0].name);
    }
  };

  const handleRemoveFile = () => {
    setAttachedFileName('');
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('EVENT');
    setVenue('');
    setContent('');
    setAttachedFileName('');
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (notice: Notice) => {
    setEditingId(notice.id);
    setTitle(notice.title);
    setCategory(notice.category);
    setVenue(notice.venue || '');
    setContent(notice.content);
    setAttachedFileName(notice.attachments?.[0]?.fileName || '');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    resetForm();
  };

  const handleDeleteClick = (id: number) => {
    if (window.confirm('Are you sure you want to delete this notice?')) {
      onDeleteNotice(id);
      if (editingId === id) {
        closeModal();
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !content.trim()) {
      alert('Please fill in the title and description.');
      return;
    }

    const noticePayload: Notice = {
      id: editingId ?? Date.now(),
      title: title.trim(),
      category,
      venue: category === 'EVENT' && venue.trim() ? venue.trim() : undefined,
      content: content.trim(),
      publishedDate: getCurrentDate(),
      attachments: attachedFileName
        ? [
            {
              id: Date.now() + 1,
              fileName: attachedFileName,
              fileUrl: '#',
              fileSize: 'Attachment file',
            },
          ]
        : undefined,
    };

    if (editingId !== null) {
      onUpdateNotice(noticePayload);
    } else {
      onAddNotice(noticePayload);
    }
    closeModal();
  };

  return (
    <div className="create-notice-page">
      <main className="form-main-container">
        {/* Top Action Banner */}
        <div className="manage-top-bar">
          <div>
            <h2>Manage Notices</h2>
            <p>Create, update, or remove official campus notices.</p>
          </div>
          <button
            type="button"
            className="btn-create-notice"
            onClick={openCreateModal}
          >
            <Plus size={16} /> Create New Notice
          </button>
        </div>

        {/* Notices List Card */}
        <section className="admin-manage-section">
          {notices.length === 0 ? (
            <p className="admin-empty-text">
              No notices available. Click "Create New Notice" to add one.
            </p>
          ) : (
            <div className="admin-notice-list">
              {notices.map((notice) => (
                <div key={notice.id} className="admin-notice-item">
                  <div className="admin-notice-info">
                    <span
                      className={`admin-cat-badge cat-${notice.category.toLowerCase()}`}
                    >
                      {notice.category}
                    </span>
                    <div className="admin-notice-text">
                      <strong className="admin-notice-title">
                        {notice.title}
                      </strong>
                      <span className="admin-notice-date">
                        Published: {notice.publishedDate}
                        {notice.venue ? ` • ${notice.venue}` : ''}
                      </span>
                    </div>
                  </div>
                  <div className="admin-notice-actions">
                    <button
                      type="button"
                      className="btn-admin-edit"
                      onClick={() => openEditModal(notice)}
                      title="Edit notice"
                    >
                      <Pencil size={14} /> Edit
                    </button>
                    <button
                      type="button"
                      className="btn-admin-delete"
                      onClick={() => handleDeleteClick(notice.id)}
                      title="Delete notice"
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="crud-modal-overlay" onClick={closeModal}>
          <div
            className="crud-modal-card form-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`card-accent-bar accent-${category.toLowerCase()}`} />

            <div className="form-card-header crud-modal-header">
              <div className="form-header-text">
                <h2>{editingId !== null ? 'Edit Circular' : 'Create New Notice'}</h2>
                <p>
                  {editingId !== null
                    ? 'Update the selected campus notice details.'
                    : 'Publish an official campus notice for students and faculty.'}
                </p>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={closeModal}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form className="professional-form" onSubmit={handleSubmit}>
              <div className="input-group">
                <label htmlFor="title">
                  Notice Title <span className="required-star">*</span>
                </label>
                <input
                  id="title"
                  type="text"
                  className="pro-input"
                  placeholder="e.g. Mid-Term Examination Timetable & Rules"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <label htmlFor="category">
                  Notice Category <span className="required-star">*</span>
                </label>
                <div className="select-wrapper">
                  <select
                    id="category"
                    className="pro-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Category)}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {category === 'EVENT' && (
                <div className="input-group venue-group animate-slide-down">
                  <label htmlFor="venue">
                    <MapPin size={14} /> Event Venue / Location Details
                  </label>
                  <textarea
                    id="venue"
                    className="pro-textarea pro-textarea-small"
                    placeholder="e.g. Main Auditorium Hall, Ground Floor, Science Block"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    rows={2}
                  />
                </div>
              )}

              <div className="input-group">
                <label htmlFor="content">
                  Announcement Details <span className="required-star">*</span>
                </label>
                <textarea
                  id="content"
                  className="pro-textarea"
                  placeholder="Write the full notice circular content, rules, instructions, or timetable details here..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={5}
                  required
                />
              </div>

              <div className="input-group">
                <label>Official Attachment (PDF, Doc, Image)</label>
                {attachedFileName ? (
                  <div className="attached-file-pill">
                    <span className="file-info">
                      <FileText size={15} /> {attachedFileName}
                    </span>
                    <button
                      type="button"
                      className="btn-remove-file"
                      onClick={handleRemoveFile}
                      title="Remove file"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ) : (
                  <label className="custom-file-dropzone">
                    <input
                      type="file"
                      className="hidden-file-input"
                      accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                      onChange={handleFileChange}
                    />
                    <UploadCloud size={24} className="dropzone-svg-icon" />
                    <span className="dropzone-text">
                      <strong>Click to upload</strong> or select document / flyer
                    </span>
                    <span className="dropzone-hint">
                      PDF, PNG, JPG, or DOC (Max 10MB)
                    </span>
                  </label>
                )}
              </div>

              <div className="form-footer-actions">
                <button
                  type="button"
                  className="btn-form-cancel"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-form-submit">
                  {editingId !== null ? 'Update Notice' : 'Publish Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
