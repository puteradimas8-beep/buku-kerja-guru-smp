/**
 * Validation constraints synchronized verbatim with firebase-blueprint.json and firestore.rules.
 */
export const SCHOOL_ID = 'smp_default';

export const PATTERNS = {
  ID: /^[a-zA-Z0-9_-]+$/,
  ACADEMIC_YEAR: /^[0-9]{4}\/[0-9]{4}$/,
  DATE_ISO: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  NIP: /^[0-9\-\s]*$/,
};

export const MAX_LENGTHS = {
  ID: 128,
  EMAIL: 200,
  DISPLAY_NAME: 120,
  NIP: 32,
  SCHOOL_NAME: 160,
  ACADEMIC_YEAR: 20,
  CLASS_NAME: 20,
  NIS: 30,
  SUBJECT_CODE: 16,
  SUBJECT_NAME: 100,
  ROOM: 40,
  TIME_RANGE: 32,
  CURRICULUM_CODE: 24,
  CURRICULUM_TITLE: 240,
  TOPIC: 300,
  FORMATIVE_TOPIC: 240,
  REFLECTION: 1000,
  EVENT_TITLE: 160,
  EVENT_DESC: 500,
  NOTE: 300,
  ATTENDANCE_NOTE: 240,
  SCORE_LIST_ITEMS: 10,
  TEACHER_SUBJECTS: 10,
  PERIOD_SLOTS: 12,
};

export function clampStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function clampScore(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(100, Math.round(val * 100) / 100));
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, MAX_LENGTHS.ID);
  return cleaned.length > 0 ? cleaned : `id_${Date.now()}`;
}

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return sanitizeId(`${prefix}_${Date.now().toString(36)}_${rand}`);
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getIndonesianDayName(dateIso: string): 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu' {
  const parsed = new Date(`${dateIso}T08:00:00`);
  const dayIndex = parsed.getDay();
  const map: Record<number, 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu'> = {
    0: 'Senin',
    1: 'Senin',
    2: 'Selasa',
    3: 'Rabu',
    4: 'Kamis',
    5: 'Jumat',
    6: 'Sabtu',
  };
  return map[dayIndex] ?? 'Senin';
}

export function computeAverage(nums: number[]): number {
  if (!nums.length) return 0;
  const sum = nums.reduce((acc, n) => acc + (Number.isFinite(n) ? n : 0), 0);
  return Math.round((sum / nums.length) * 100) / 100;
}

export function getPredikat(score: number, kkm: number): { label: string; tuntas: boolean } {
  if (score >= 90) return { label: 'A (Sangat Baik)', tuntas: score >= kkm };
  if (score >= 80) return { label: 'B (Baik)', tuntas: score >= kkm };
  if (score >= kkm) return { label: 'C (Cukup)', tuntas: true };
  return { label: 'D (Perlu Bimbingan)', tuntas: false };
}

export function getSubjectKkmForGrade(
  subject:
    | { kkm?: number; kkmGrade7?: number; kkmGrade8?: number; kkmGrade9?: number }
    | undefined,
  grade?: 7 | 8 | 9
): number {
  if (!subject) return 75;
  if (grade === 7) return clampScore(subject.kkmGrade7 ?? subject.kkm ?? 75);
  if (grade === 8) return clampScore(subject.kkmGrade8 ?? subject.kkm ?? 75);
  if (grade === 9) return clampScore(subject.kkmGrade9 ?? subject.kkm ?? 75);
  return clampScore(subject.kkm ?? 75);
}

const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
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

export function formatIndonesianFullDate(dateIso: string): string {
  const parts = dateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return dateIso;
  const [y, m, d] = parts;
  const parsed = new Date(y, m - 1, d);
  const dayName = DAYS_ID[parsed.getDay()] ?? '';
  const monthName = MONTHS_ID[m - 1] ?? '';
  return `${dayName}, ${d} ${monthName} ${y}`;
}

export function normalizeTeacherName(rawName: string, email?: string): string {
  const collapsed = rawName.replace(/\s+/g, ' ').trim();
  if (!collapsed) {
    if (email?.toLowerCase() === 'istanto60@guru.smp.belajar.id') {
      return 'ISTANTO, S.Pd.';
    }
    return '';
  }

  const tokens = collapsed.split(' ');
  const deduped = tokens.filter(
    (tok, idx) => idx === 0 || tok.toLowerCase() !== tokens[idx - 1].toLowerCase()
  );
  const single = deduped.join(' ');

  if (/^istanto$/i.test(single) || /^istanto,\s*s\.?pd\.?$/i.test(single)) {
    return 'ISTANTO, S.Pd.';
  }

  return single;
}

export function normalizeClassLabel(className?: string): string {
  return (className || '').replace(/^kelas\s+/i, '').trim();
}

export function normalizeRoomLabel(room?: string, fallbackClassName?: string): string {
  const cleaned = (room || '').replace(/^(?:ruang|r\.?)\s+/i, '').trim();
  if (cleaned) return cleaned;
  return normalizeClassLabel(fallbackClassName);
}
