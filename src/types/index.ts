export type UserRole = 'admin' | 'guru';
export type ViewMode = 'admin' | 'guru';

export type DayName = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';
export type AttendanceStatus = 'H' | 'S' | 'I' | 'A';
export type JournalStatus = 'terlaksana' | 'penugasan' | 'ditunda';
export type CurriculumLevel = 'bab' | 'sub_bab' | 'sub_sub_bab';
export type AcademicEventCategory = 'efektif' | 'ujian' | 'libur' | 'kegiatan';
export type Gender = 'L' | 'P';
export type StudentStatus = 'aktif' | 'pindah' | 'nonaktif';
export type TeacherStatus = 'aktif' | 'nonaktif';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  teacherId: string;
  schoolId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Teacher {
  id: string;
  schoolId: string;
  name: string;
  nip: string;
  role: UserRole;
  subjectIds: string[];
  status: TeacherStatus;
  uid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeacherBinding {
  id: string;
  email: string;
  teacherId: string;
  role: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PeriodSlot {
  slot: number;
  label: string;
  startTime: string;
  endTime: string;
}

export interface SchoolSettings {
  id: string;
  schoolId: string;
  schoolName: string;
  academicYear: string;
  semester: 'Ganjil' | 'Genap';
  principalName: string;
  principalNip: string;
  weightFormatif: number;
  weightLatihan: number;
  weightUH: number;
  weightSTS: number;
  weightSAS: number;
  periods: PeriodSlot[];
  governmentName?: string;
  departmentName?: string;
  npsn?: string;
  nss?: string;
  schoolEmail?: string;
  schoolAddress?: string;
  updatedAt?: unknown;
}

export interface AcademicEvent {
  id: string;
  schoolId: string;
  title: string;
  date: string;
  endDate: string;
  category: AcademicEventCategory;
  description: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SchoolClass {
  id: string;
  schoolId: string;
  name: string;
  grade: 7 | 8 | 9;
  homeroomTeacherName: string;
  academicYear: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Student {
  id: string;
  schoolId: string;
  nis: string;
  nisn?: string;
  name: string;
  gender: Gender;
  classId: string;
  className: string;
  status: StudentStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Subject {
  id: string;
  schoolId: string;
  code: string;
  name: string;
  kkm: number;
  kkmGrade7?: number;
  kkmGrade8?: number;
  kkmGrade9?: number;
  hoursPerWeek: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Schedule {
  id: string;
  schoolId: string;
  teacherId: string;
  teacherName: string;
  day: DayName;
  periodSlot: number;
  timeRange: string;
  subjectId: string;
  subjectName: string;
  classId: string;
  className: string;
  room: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CurriculumItem {
  id: string;
  schoolId: string;
  subjectId: string;
  grade: 7 | 8 | 9;
  level: CurriculumLevel;
  parentId: string;
  code: string;
  title: string;
  order: number;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CurriculumProgress {
  id: string;
  schoolId: string;
  classId: string;
  subjectId: string;
  itemId: string;
  completed: boolean;
  completedDate: string;
  notes: string;
  teacherId: string;
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AttendanceRecord {
  id: string;
  schoolId: string;
  date: string;
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  periodSlot: number;
  teacherId: string;
  teacherName: string;
  authorUid: string;
  totalPresent: number;
  totalSick: number;
  totalPermit: number;
  totalAbsent: number;
  totalStudents: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AttendanceEntry {
  studentId: string;
  studentName: string;
  nis: string;
  status: AttendanceStatus;
  note: string;
  authorUid: string;
  updatedAt?: unknown;
}

export interface TeachingJournal {
  id: string;
  schoolId: string;
  date: string;
  day: DayName;
  periodSlot: number;
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  teacherId: string;
  teacherName: string;
  authorUid: string;
  curriculumItemId: string;
  topic: string;
  reflection: string;
  status: JournalStatus;
  periodLabel?: string;
  presentCount?: number;
  sickCount?: number;
  permitCount?: number;
  absentCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FormativeSession {
  id: string;
  schoolId: string;
  date: string;
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  topic: string;
  teacherId: string;
  authorUid: string;
  averageScore: number;
  participantCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FormativeEntry {
  studentId: string;
  studentName: string;
  nis: string;
  askQuestion: boolean;
  answerQuestion: boolean;
  expressOpinion: boolean;
  groupCollab: boolean;
  completeTask: boolean;
  score: number;
  note: string;
  authorUid: string;
  updatedAt?: unknown;
}

export interface StudentGrade {
  id: string;
  schoolId: string;
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  studentId: string;
  studentName: string;
  nis: string;
  teacherId: string;
  authorUid: string;
  latihanScores: number[];
  uhScores: number[];
  formatifScore: number;
  stsScore: number;
  sasScore: number;
  finalScore: number;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type GuruNavSection =
  | 'dashboard'
  | 'schedule'
  | 'attendance'
  | 'journal'
  | 'progress'
  | 'formative'
  | 'grades';

export type AdminNavSection =
  | 'monitoring'
  | 'users'
  | 'master'
  | 'curriculum';

export interface QuickContextIntent {
  classId?: string;
  subjectId?: string;
  date?: string;
  periodSlot?: number;
  day?: DayName;
}
