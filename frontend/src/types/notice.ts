export type Priority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

export type Category =
  | 'ACADEMIC'
  | 'EXAM'
  | 'HOLIDAY'
  | 'EVENT'
  | 'SPORTS'
  | 'FEES'
  | 'GENERAL';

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
  priority?: Priority;
  isPinned?: boolean;
  publishedDate: string;
  attachments?: Attachment[];
}

export type CreateNoticeInput = Omit<Notice, 'id' | 'publishedDate'>;
