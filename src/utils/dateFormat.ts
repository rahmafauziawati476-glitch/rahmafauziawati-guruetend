const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const DAYS_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

/**
 * Parse YYYY-MM-DD strictly in local time to prevent UTC offset date shifting.
 */
export function parseLocalDate(dateStr: string): Date {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return new Date();
  }
  const [year, month, day] = parts;
  return new Date(year, month - 1, day);
}

/**
 * Format Date object to YYYY-MM-DD in local time.
 */
export function toISODateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayISO(): string {
  return toISODateString(new Date());
}

export function shiftDateISO(baseDateISO: string, offsetDays: number): string {
  const d = parseLocalDate(baseDateISO);
  d.setDate(d.getDate() + offsetDays);
  return toISODateString(d);
}

/**
 * Format YYYY-MM-DD -> "07 Desember 2026"
 */
export function formatDateID(dateStr: string): string {
  if (!dateStr) return '—';
  const d = parseLocalDate(dateStr);
  const day = String(d.getDate()).padStart(2, '0');
  const month = MONTHS_ID[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * Format YYYY-MM-DD -> "Senin, 07 Desember 2026"
 */
export function formatFullDateID(dateStr: string): string {
  if (!dateStr) return '—';
  const d = parseLocalDate(dateStr);
  const dayName = DAYS_ID[d.getDay()];
  return `${dayName}, ${formatDateID(dateStr)}`;
}

/**
 * Format YYYY-MM-DD -> "07 Des 2026"
 */
export function formatShortDateID(dateStr: string): string {
  if (!dateStr) return '—';
  const d = parseLocalDate(dateStr);
  const day = String(d.getDate()).padStart(2, '0');
  const month = MONTHS_SHORT_ID[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * Format YYYY-MM-DD -> "Sen, 07/12"
 */
export function formatAxisDateID(dateStr: string): string {
  if (!dateStr) return '';
  const d = parseLocalDate(dateStr);
  const dayNameShort = DAYS_ID[d.getDay()].slice(0, 3);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${dayNameShort}, ${day}/${month}`;
}

/**
 * Format YYYY-MM -> "Desember 2026"
 */
export function formatMonthYearID(monthStr: string): string {
  const [yearStr, mStr] = monthStr.split('-');
  const monthIdx = Number(mStr) - 1;
  if (!yearStr || Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) {
    return monthStr;
  }
  return `${MONTHS_ID[monthIdx]} ${yearStr}`;
}

/**
 * Returns Monday..Sunday ISO boundaries for the week containing `dateStr`.
 */
export function getWeekRangeISO(dateStr: string): { start: string; end: string } {
  const d = parseLocalDate(dateStr);
  const dayOfWeek = d.getDay(); // 0 = Sun, 1 = Mon ...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return {
    start: toISODateString(monday),
    end: toISODateString(sunday),
  };
}

/**
 * Returns first and last day of YYYY-MM.
 */
export function getMonthRangeISO(monthStr: string): { start: string; end: string } {
  const [year, month] = monthStr.split('-').map(Number);
  const first = new Date(year, month - 1, 1);
  const last = new Date(year, month, 0);
  return {
    start: toISODateString(first),
    end: toISODateString(last),
  };
}

/**
 * Validate 24-hour HH:mm string.
 */
export function isValidTime24(time: string): boolean {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(time);
}

/**
 * Format time in 24-hour notation or dash when empty.
 */
export function formatTime24(time: string): string {
  if (!time || !time.trim()) return '—';
  return time.trim();
}

/**
 * Get current local time as 24-hour HH:mm string.
 */
export function getCurrentTime24(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Get current local time as 24-hour HH:mm:ss string for live clock display.
 */
export function getCurrentTimeWithSeconds24(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}
