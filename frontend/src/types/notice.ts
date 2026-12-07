export type Category =
  | 'ACADEMIC'
  | 'EXAM'
  | 'BOARD_EXAM'
  | 'RESULTS'
  | 'HOLIDAY'
  | 'EVENT'
  | 'WORKSHOP'
  | 'CULTURAL'
  | 'ANNUAL_DAY'
  | 'SCIENCE_EXHIBITION'
  | 'SPORTS'
  | 'FEES'
  | 'GENERAL';

export type AttachmentMediaType = 'image' | 'document';

export type TargetAudience = 'STUDENT' | 'TEACHER' | 'BOTH';

export interface Attachment {
  id: number;
  fileName: string;
  fileUrl: string;
  fileSize: string;
}

export interface Notice {
  id: number;
  title: string;
  content: string;
  category: Category;
  venue?: string;
  targetAudience?: TargetAudience;
  publishedDate: string;
  expiryDate?: string;
  attachments?: Attachment[];
}

export const NOTICE_VALIDATION = {
  TITLE_MIN_LENGTH: 3,
  TITLE_MAX_LENGTH: 150,
  CONTENT_MIN_LENGTH: 10,
  CONTENT_MAX_LENGTH: 5000,
  VENUE_MAX_LENGTH: 255,
  MAX_IMAGE_SIZE_MB: 10,
  MAX_DOCUMENT_SIZE_MB: 10,
  IMAGE_EXTENSIONS: ['png', 'jpg', 'jpeg', 'webp', 'gif'] as readonly string[],
  DOCUMENT_EXTENSIONS: ['pdf', 'doc', 'docx'] as readonly string[],
};

const getExtension = (value: string): string => {
  const clean = value.split('?')[0].split('#')[0];
  const parts = clean.split('.');
  return parts.length > 1 ? parts.pop()!.toLowerCase() : '';
};

export const getAttachmentMediaType = (
  fileName: string,
  fileUrl?: string
): AttachmentMediaType => {
  const ext = getExtension(fileName) || (fileUrl ? getExtension(fileUrl) : '');
  if (NOTICE_VALIDATION.IMAGE_EXTENSIONS.includes(ext)) return 'image';
  if (NOTICE_VALIDATION.DOCUMENT_EXTENSIONS.includes(ext)) return 'document';
  if (fileUrl && fileUrl.includes('/image/upload/')) return 'image';
  return 'document';
};

export const validateAttachmentFile = (file: File): string | null => {
  if (file.size === 0) {
    return 'Selected file is empty.';
  }

  const ext = getExtension(file.name);
  const allAllowed = [
    ...NOTICE_VALIDATION.IMAGE_EXTENSIONS,
    ...NOTICE_VALIDATION.DOCUMENT_EXTENSIONS,
  ];

  if (!allAllowed.includes(ext)) {
    return `Unsupported file format (.${ext || 'unknown'}). Allowed: PNG, JPG, WEBP, GIF, PDF, DOC, DOCX.`;
  }

  const sizeInMB = file.size / (1024 * 1024);
  if (NOTICE_VALIDATION.IMAGE_EXTENSIONS.includes(ext)) {
    if (sizeInMB > NOTICE_VALIDATION.MAX_IMAGE_SIZE_MB) {
      return `Image size exceeds ${NOTICE_VALIDATION.MAX_IMAGE_SIZE_MB}MB limit.`;
    }
  } else if (sizeInMB > NOTICE_VALIDATION.MAX_DOCUMENT_SIZE_MB) {
    return `Document size exceeds ${NOTICE_VALIDATION.MAX_DOCUMENT_SIZE_MB}MB limit.`;
  }

  return null;
};

export const validateNoticeInput = (input: {
  title: string;
  content: string;
  category: Category;
  venue?: string;
}): string | null => {
  const title = input.title.trim();
  const content = input.content.trim();
  const venue = input.venue?.trim() ?? '';

  if (title.length < NOTICE_VALIDATION.TITLE_MIN_LENGTH) {
    return `Notice title must be at least ${NOTICE_VALIDATION.TITLE_MIN_LENGTH} characters.`;
  }
  if (title.length > NOTICE_VALIDATION.TITLE_MAX_LENGTH) {
    return `Notice title cannot exceed ${NOTICE_VALIDATION.TITLE_MAX_LENGTH} characters.`;
  }
  if (content.length < NOTICE_VALIDATION.CONTENT_MIN_LENGTH) {
    return `Announcement details must be at least ${NOTICE_VALIDATION.CONTENT_MIN_LENGTH} characters.`;
  }
  if (content.length > NOTICE_VALIDATION.CONTENT_MAX_LENGTH) {
    return `Announcement details cannot exceed ${NOTICE_VALIDATION.CONTENT_MAX_LENGTH} characters.`;
  }
  if (input.category === 'EVENT' && venue.length > NOTICE_VALIDATION.VENUE_MAX_LENGTH) {
    return `Event venue cannot exceed ${NOTICE_VALIDATION.VENUE_MAX_LENGTH} characters.`;
  }

  return null;
};
