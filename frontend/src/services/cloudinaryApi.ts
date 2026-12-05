import { validateAttachmentFile } from '../types/notice';

export interface CloudinaryUploadResult {
  fileName: string;
  fileUrl: string;
  fileSize: string;
  resourceType: string;
}

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined;

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
};

/**
 * Uploads an image or document (PDF/DOC) to Cloudinary using an unsigned upload preset
 * and returns the metadata needed to persist in the database.
 */
export const uploadToCloudinary = async (
  file: File,
  folder = 'school-notices'
): Promise<CloudinaryUploadResult> => {
  const validationError = validateAttachmentFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error(
      'Cloudinary is not configured. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in frontend/.env.'
    );
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', UPLOAD_PRESET);
  formData.append('folder', folder);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const message = errorBody?.error?.message || response.statusText;
    throw new Error(`Cloudinary upload failed: ${message}`);
  }

  const data = await response.json();

  return {
    fileName: file.name,
    fileUrl: data.secure_url,
    fileSize: formatFileSize(data.bytes ?? file.size),
    resourceType: data.resource_type ?? 'auto',
  };
};
