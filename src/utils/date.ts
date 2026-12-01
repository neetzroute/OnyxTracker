/**
 * Format date to full format: ДД.ММ.ГГГГ, ЧЧ:ММ
 */
export function formatFullDateTime(dateInput: string | number | Date | null | undefined): string {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '—';

  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');

  return `${day}.${month}.${year}, ${hours}:${minutes}`;
}

/**
 * Format date to compact time: ЧЧ:ММ
 */
export function formatTimeOnly(dateInput: string | number | Date | null | undefined): string {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '—';

  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Format relative time in Russian (e.g., 'только что', '5 мин назад', '2 ч назад', '3 дн назад')
 */
export function formatRelativeTime(dateInput: string | number | Date | null | undefined): string {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '—';

  const now = Date.now();
  const diffMs = now - d.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHours = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSec < 45) return 'только что';
  if (diffMin < 60) return `${diffMin} мин назад`;
  if (diffHours < 24) return `${diffHours} ч назад`;
  if (diffDays === 1) return 'вчера';
  if (diffDays < 7) return `${diffDays} дн назад`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} нед назад`;

  return formatFullDateTime(d);
}

/**
 * Format short date: ДД.ММ.ГГГГ
 */
export function formatShortDate(dateInput: string | number | Date | null | undefined): string {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '—';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}.${month}.${year}`;
}

/**
 * Convert ISO date string to YYYY-MM-DD for <input type="date">
 */
export function toDateInputValue(dateInput: string | null | undefined): string {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Convert YYYY-MM-DD from <input type="date"> to end-of-day ISO string
 */
export function fromDateInputValue(value: string): string | null {
  if (!value.trim()) return null;
  const parts = value.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  const d = new Date(parts[0], parts[1] - 1, parts[2], 23, 59, 59, 999);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

export type DeadlineUrgency = 'overdue' | 'soon' | 'normal';

export interface DeadlineInfo {
  urgency: DeadlineUrgency;
  label: string;
  shortDate: string;
}

/**
 * Compute deadline badge label & urgency for a task
 */
export function getDeadlineInfo(
  dueDate: string | null | undefined,
  isDone: boolean = false
): DeadlineInfo | null {
  if (!dueDate) return null;
  const due = new Date(dueDate);
  if (isNaN(due.getTime())) return null;

  const shortDate = formatShortDate(due);
  if (isDone) {
    return { urgency: 'normal', label: shortDate, shortDate };
  }

  const now = new Date();
  const diffMs = due.getTime() - now.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);

  if (diffMs < 0) {
    const overdueDays = Math.floor(Math.abs(diffMs) / (1000 * 60 * 60 * 24));
    const label = overdueDays === 0 ? `Просрочено (${shortDate})` : `Просрочено ${overdueDays}д`;
    return { urgency: 'overdue', label, shortDate };
  }

  if (diffHours <= 24) {
    const isSameDay =
      due.getFullYear() === now.getFullYear() &&
      due.getMonth() === now.getMonth() &&
      due.getDate() === now.getDate();
    return {
      urgency: 'soon',
      label: isSameDay ? 'Сегодня' : 'Завтра',
      shortDate,
    };
  }

  const daysLeft = Math.ceil(diffHours / 24);
  if (daysLeft <= 3) {
    return { urgency: 'normal', label: `Через ${daysLeft}д (${shortDate})`, shortDate };
  }

  return { urgency: 'normal', label: shortDate, shortDate };
}
