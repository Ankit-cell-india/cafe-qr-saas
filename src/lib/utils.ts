export function normalizeIndianPhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  let digits = cleaned;
  if (digits.startsWith('+91')) {
    digits = digits.slice(3);
  } else if (digits.startsWith('91') && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length === 11) {
    digits = digits.slice(1);
  }
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return null;
  }
  return digits;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const cleaned = phone.replace(/\D/g, '');
  const digits = cleaned.length === 10 ? `91${cleaned}` : cleaned;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function personalizeGuestMessage(
  template: string,
  guestName: string,
  sampleName?: string
): string {
  const firstName = guestName.trim().split(/\s+/)[0] || 'friend';
  if (/\{name\}/i.test(template)) {
    return template.replace(/\{name\}/gi, firstName);
  }
  if (sampleName) {
    const sampleFirst = sampleName.trim().split(/\s+/)[0];
    if (sampleFirst && sampleFirst.toLowerCase() !== firstName.toLowerCase()) {
      const escaped = sampleFirst.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
      if (regex.test(template)) {
        return template.replace(regex, firstName);
      }
    }
  }
  return template;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function generateRedemptionCode(cafeSlug: string): string {
  const prefix = cafeSlug
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4) || 'CAFE';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${suffix}`;
}

export function formatSqliteDate(date: Date): string {
  return date.toISOString().replace('T', ' ').slice(0, 19);
}

export function getCurrentMonthStartSqlite(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}-01 00:00:00`;
}

export function daysSince(sqliteDate: string): number {
  const normalized = sqliteDate.includes('T')
    ? sqliteDate
    : sqliteDate.replace(' ', 'T') + 'Z';
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return 0;
  const diffMs = Date.now() - parsed.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function getUpcomingBirthdayInfo(
  dobDay: number,
  dobMonth: number,
  windowDays = 3,
  referenceDate = new Date()
): { isMatch: boolean; daysUntil: number } {
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  for (let offset = 0; offset <= windowDays; offset++) {
    const check = new Date(today);
    check.setDate(today.getDate() + offset);
    const checkDay = check.getDate();
    const checkMonth = check.getMonth() + 1;

    if (checkDay === dobDay && checkMonth === dobMonth) {
      return { isMatch: true, daysUntil: offset };
    }

    // Handle Feb 29 birthdays on non-leap years on Feb 28
    const isLeapYear =
      (check.getFullYear() % 4 === 0 && check.getFullYear() % 100 !== 0) ||
      check.getFullYear() % 400 === 0;
    if (!isLeapYear && dobMonth === 2 && dobDay === 29 && checkMonth === 2 && checkDay === 28) {
      return { isMatch: true, daysUntil: offset };
    }
  }

  return { isMatch: false, daysUntil: -1 };
}

export function formatShortDate(sqliteDate: string): string {
  const normalized = sqliteDate.includes('T')
    ? sqliteDate
    : sqliteDate.replace(' ', 'T') + 'Z';
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return sqliteDate;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
