
function parseDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  const normalized = String(value).replace(' ', 'T');
  const d = new Date(normalized);
  return isNaN(d.getTime()) ? null : d;
}

export function formatDate(value: string | Date | null | undefined, fallback = '—'): string {
  const d = parseDate(value);
  if (!d) return fallback;
  return d.toLocaleDateString('ru-RU');
}

export function formatDateTime(value: string | Date | null | undefined, fallback = '—'): string {
  const d = parseDate(value);
  if (!d) return fallback;
  return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export function formatTime(value: string | Date | null | undefined, fallback = '—'): string {
  const d = parseDate(value);
  if (!d) return fallback;
  return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

export function isSameDate(value1: string | Date | null | undefined, value2: string | Date | null | undefined): boolean {
  const d1 = parseDate(value1);
  const d2 = parseDate(value2);
  if (!d1 || !d2) return false;
  return d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();
}

export function formatRelativeDate(value: string | Date | null | undefined, fallback = '—'): string {
  const d = parseDate(value);
  if (!d) return fallback;
  const today = new Date();
  const diffDays = Math.floor(Math.abs(today.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Сегодня';
  if (diffDays === 1) return 'Вчера';
  if (diffDays < 7) return `${diffDays} дн. назад`;
  return d.toLocaleDateString('ru-RU');
}
