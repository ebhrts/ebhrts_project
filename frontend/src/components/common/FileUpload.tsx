import React, { useRef, useState } from "react";
import { UploadCloud, FileText, CheckCircle2, Trash2 } from "lucide-react";
import type { DocumentType, UploadedDocument } from "../../types/admission";

interface FileUploadProps {
  type: DocumentType;
  title: string;
  required?: boolean;
  acceptedFormats?: string; // e.g., ".pdf,.jpg,.jpeg,.png"
  maxSizeMB?: number;
  uploadedDoc?: UploadedDocument;
  onUpload: (doc: UploadedDocument) => void;
  onRemove: (type: DocumentType) => void;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  type,
  title,
  required = false,
  acceptedFormats = ".pdf,.jpg,.jpeg,.png",
  maxSizeMB = 5,
  uploadedDoc,
  onUpload,
  onRemove,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processFile = (file: File) => {
    setError(null);
    const sizeInMB = file.size / (1024 * 1024);
    if (sizeInMB > maxSizeMB) {
      setError(`File exceeds the maximum allowed size of ${maxSizeMB}MB.`);
      return;
    }

    const doc: UploadedDocument = {
      id: `doc-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      type,
      title,
      fileName: file.name,
      fileSize: `${sizeInMB < 1 ? Math.round(file.size / 1024) + " KB" : sizeInMB.toFixed(1) + " MB"}`,
      fileUrl: URL.createObjectURL(file),
      uploadedAt: new Date().toISOString().split("T")[0],
      status: "Pending",
      file,
    };
    onUpload(doc);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="file-upload-card">
      <div className="file-upload-header">
        <div className="file-upload-title-row">
          <span className="file-upload-title">{title}</span>
          {required ? (
            <span className="file-badge-required">Required</span>
          ) : (
            <span className="file-badge-optional">Optional</span>
          )}
        </div>
        <span className="file-format-hint">PDF, JPG or PNG (Max {maxSizeMB}MB)</span>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={acceptedFormats}
        style={{ display: "none" }}
        onChange={handleFileChange}
      />

      {uploadedDoc ? (
        <div className="uploaded-file-row">
          <div className="file-info-left">
            <div className="file-icon-box">
              <FileText size={22} className="text-primary" />
            </div>
            <div className="file-meta">
              <p className="file-name" title={uploadedDoc.fileName}>
                {uploadedDoc.fileName}
              </p>
              <div className="file-submeta">
                <span>{uploadedDoc.fileSize}</span>
                <span className="meta-sep">•</span>
                <span className="uploaded-check">
                  <CheckCircle2 size={13} className="text-emerald-600 inline mr-1" />
                  Ready
                </span>
              </div>
            </div>
          </div>

          <div className="file-actions-right">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              Replace
            </button>
            <button
              type="button"
              className="file-remove-btn"
              onClick={() => onRemove(type)}
              title="Remove document"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`upload-dropzone ${dragActive ? "drag-active" : ""}`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <UploadCloud size={28} className="upload-icon" />
          <p className="upload-prompt">
            <strong>Click to upload</strong> or drag and drop
          </p>
        </div>
      )}

      {error && <p className="form-error-msg mt-2">{error}</p>}
    </div>
  );
};

export default FileUpload;
