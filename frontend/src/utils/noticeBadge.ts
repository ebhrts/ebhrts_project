import type { Notice } from '../types/notice';

export type NoticeViewerRole = 'STUDENT' | 'TEACHER';

function getCurrentUsernameForRole(role: NoticeViewerRole): string | null {
  try {
    const activeRole = localStorage.getItem('userRole')?.toUpperCase();
    if (activeRole && activeRole !== role) {
      return null;
    }
    const rawUser = localStorage.getItem('user');
    if (!rawUser) return null;
    const parsed = JSON.parse(rawUser) as { username?: unknown };
    return typeof parsed.username === 'string' && parsed.username.trim()
      ? parsed.username.trim()
      : null;
  } catch {
    return null;
  }
}

export function getSeenNoticesStorageKey(role: NoticeViewerRole): string {
  const username = getCurrentUsernameForRole(role);
  return username ? `seenNoticeIds_${role}_${username}` : `seenNoticeIds_${role}`;
}

export function getSeenNoticeIds(role: NoticeViewerRole): number[] {
  try {
    const raw = localStorage.getItem(getSeenNoticesStorageKey(role));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is number => typeof id === 'number');
  } catch {
    return [];
  }
}

export function saveSeenNoticeIds(role: NoticeViewerRole, ids: number[]): void {
  try {
    const uniqueIds = Array.from(new Set(ids));
    localStorage.setItem(getSeenNoticesStorageKey(role), JSON.stringify(uniqueIds));
  } catch {
    // Ignore storage quota or serialization errors
  }
}

export function countUnreadNotices(notices: Notice[], role: NoticeViewerRole): number {
  if (!notices.length) return 0;
  const seenSet = new Set(getSeenNoticeIds(role));
  return notices.filter((notice) => {
    const audience = notice.targetAudience ?? 'BOTH';
    const isForRole = audience === 'BOTH' || audience === role;
    return isForRole && !seenSet.has(notice.id);
  }).length;
}
