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
import type { Attachment, Category, Notice } from '../../types/notice';
import {
  validateAttachmentFile,
  validateNoticeInput,
} from '../../types/notice';
import { uploadToCloudinary } from '../../services/cloudinaryApi';
import './notices.css';

interface CreateNoticeProps {
  notices: Notice[];
  onAddNotice: (notice: Notice) => void | Promise<void>;
  onUpdateNotice: (notice: Notice) => void | Promise<void>;
  onDeleteNotice: (id: number) => void | Promise<void>;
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
  const [editingPublishedDate, setEditingPublishedDate] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('EVENT');
  const [venue, setVenue] = useState('');
  const [content, setContent] = useState('');
  const [attachedFileName, setAttachedFileName] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [existingAttachment, setExistingAttachment] = useState<Attachment | null>(null);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateAttachmentFile(file);
    if (validationError) {
      setFormError(validationError);
      e.target.value = '';
      return;
    }

    setFormError('');
    setAttachedFile(file);
    setAttachedFileName(file.name);
    setExistingAttachment(null);
  };

  const handleRemoveFile = () => {
    setAttachedFile(null);
    setAttachedFileName('');
    setExistingAttachment(null);
    setFormError('');
  };

  const resetForm = () => {
    setEditingId(null);
    setEditingPublishedDate(null);
    setTitle('');
    setCategory('EVENT');
    setVenue('');
    setContent('');
    setAttachedFile(null);
    setAttachedFileName('');
    setExistingAttachment(null);
    setFormError('');
    setIsSubmitting(false);
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (notice: Notice) => {
    setEditingId(notice.id);
    setEditingPublishedDate(notice.publishedDate);
    setTitle(notice.title);
    setCategory(notice.category);
    setVenue(notice.venue || '');
    setContent(notice.content);
    const firstAttachment = notice.attachments?.[0] ?? null;
    setAttachedFile(null);
    setExistingAttachment(firstAttachment);
    setAttachedFileName(firstAttachment?.fileName || '');
    setFormError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    resetForm();
  };

  const handleDeleteClick = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this notice?')) {
      try {
        await onDeleteNotice(id);
        if (editingId === id) {
          closeModal();
        }
      } catch (err) {
        alert(err instanceof Error ? err.message : 'Failed to delete notice.');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const validationError = validateNoticeInput({
      title,
      content,
      category,
      venue,
    });
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      let attachments: Attachment[] | undefined;

      if (attachedFile) {
        const uploaded = await uploadToCloudinary(attachedFile);
        attachments = [
          {
            id: Date.now() + 1,
            fileName: uploaded.fileName,
            fileUrl: uploaded.fileUrl,
            fileSize: uploaded.fileSize,
          },
        ];
      } else if (existingAttachment) {
        attachments = [existingAttachment];
      }

      const noticePayload: Notice = {
        id: editingId ?? Date.now(),
        title: title.trim(),
        category,
        venue: category === 'EVENT' && venue.trim() ? venue.trim() : undefined,
        content: content.trim(),
        publishedDate:
          editingId !== null && editingPublishedDate
            ? editingPublishedDate
            : getCurrentDate(),
        attachments,
      };

      if (editingId !== null) {
        await onUpdateNotice(noticePayload);
      } else {
        await onAddNotice(noticePayload);
      }
      closeModal();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to publish notice.'
      );
    } finally {
      setIsSubmitting(false);
    }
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
                <label>Official Attachment (Image, PDF, Doc)</label>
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
                      accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.doc,.docx"
                      onChange={handleFileChange}
                    />
                    <UploadCloud size={24} className="dropzone-svg-icon" />
                    <span className="dropzone-text">
                      <strong>Click to upload</strong> or select image or document
                    </span>
                    <span className="dropzone-hint">
                      Images (PNG, JPG, WEBP, GIF) or PDF/DOC up to 10MB
                    </span>
                  </label>
                )}
              </div>

              {formError && (
                <p style={{ color: '#dc2626', fontSize: '0.85rem', marginBottom: '12px' }}>
                  {formError}
                </p>
              )}

              <div className="form-footer-actions">
                <button
                  type="button"
                  className="btn-form-cancel"
                  onClick={closeModal}
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-form-submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? 'Uploading & Saving...'
                    : editingId !== null
                      ? 'Update Notice'
                      : 'Publish Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
