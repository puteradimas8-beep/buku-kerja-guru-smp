import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import {
  clampScore,
  clampStr,
  makeId,
  MAX_LENGTHS,
  normalizeTeacherName,
  SCHOOL_ID,
} from '@/src/lib/validation';
import {
  CLASS_8A_STUDENTS_FROM_IMAGE,
  CLASS_8B_STUDENTS_FROM_IMAGE,
  CLASS_8C_STUDENTS_FROM_IMAGE,
  CLASS_9C_STUDENTS_FROM_IMAGE,
  CLASS_9D_STUDENTS_FROM_IMAGE,
  DEFAULT_PERIODS,
  initializeDefaultSettingsIfNeeded,
} from '@/src/lib/seedData';
import { useAuth } from './AuthContext';
import type {
  AcademicEvent,
  AttendanceEntry,
  AttendanceRecord,
  CurriculumItem,
  CurriculumProgress,
  FormativeEntry,
  FormativeSession,
  Schedule,
  SchoolClass,
  SchoolSettings,
  Student,
  StudentGrade,
  Subject,
  Teacher,
  TeacherBinding,
  TeachingJournal,
  UserProfile,
} from '@/src/types';

const DEFAULT_SETTINGS: SchoolSettings = {
  id: 'default',
  schoolId: SCHOOL_ID,
  schoolName: 'UPT SMP NEGERI 2 AMBARAWA',
  academicYear: '2026/2027',
  semester: 'Ganjil',
  principalName: 'Drs. Hendra Wijaya, M.Pd.',
  principalNip: '19710412 199802 1 003',
  weightFormatif: 20,
  weightLatihan: 15,
  weightUH: 25,
  weightSTS: 20,
  weightSAS: 20,
  periods: DEFAULT_PERIODS,
  governmentName: 'PEMERINTAH KABUPATEN PRINGSEWU',
  departmentName: 'DINAS PENDIDIKAN DAN KEBUDAYAAN',
  npsn: '10810278',
  nss: '201120623099',
  schoolEmail: 'smpnduaambarawa@gmail.com',
  schoolAddress: 'Jl Soekarno Hatta No 1 Sumbersari Kresnomulyo Ambarawa Kode Pos 35376',
};

interface SchoolDataContextValue {
  loadingData: boolean;
  settings: SchoolSettings;
  teachers: Teacher[];
  teacherBindings: TeacherBinding[];
  userProfiles: UserProfile[];
  classes: SchoolClass[];
  students: Student[];
  subjects: Subject[];
  schedules: Schedule[];
  academicEvents: AcademicEvent[];
  curriculumItems: CurriculumItem[];
  curriculumProgress: CurriculumProgress[];
  attendanceRecords: AttendanceRecord[];
  journals: TeachingJournal[];
  formativeSessions: FormativeSession[];
  studentGrades: StudentGrade[];
  activeTeacherId: string;
  activeTeacherName: string;
  activeTeacherNip: string;
  selectedGuruClassId: string;
  setSelectedGuruClassId: (id: string) => void;
  selectedGuruSubjectId: string;
  setSelectedGuruSubjectId: (id: string) => void;
  formativeDate: string;
  setFormativeDate: (date: string) => void;
  formativeDrafts: Record<
    string,
    {
      topic: string;
      rows: Array<Omit<FormativeEntry, 'authorUid' | 'updatedAt'>>;
      dirty: boolean;
    }
  >;
  setFormativeDraft: (
    sessionId: string,
    draft: {
      topic: string;
      rows: Array<Omit<FormativeEntry, 'authorUid' | 'updatedAt'>>;
      dirty: boolean;
    }
  ) => void;
  clearFormativeDraft: (sessionId: string) => void;

  // Admin Operations
  saveSettings: (next: Omit<SchoolSettings, 'id' | 'schoolId' | 'updatedAt'>) => Promise<void>;
  saveTeacher: (data: Omit<Teacher, 'schoolId' | 'createdAt' | 'updatedAt'>, email?: string) => Promise<void>;
  deleteTeacher: (teacherId: string) => Promise<void>;
  updateUserRole: (uid: string, role: 'admin' | 'guru', teacherId: string, email: string) => Promise<void>;
  saveClass: (data: Omit<SchoolClass, 'schoolId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteClass: (classId: string) => Promise<void>;
  saveStudent: (data: Omit<Student, 'schoolId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteStudent: (studentId: string) => Promise<void>;
  saveSubject: (data: Omit<Subject, 'schoolId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  saveAllSubjectsKkmByGrade: (kkm7: number, kkm8: number, kkm9: number) => Promise<void>;
  deleteSubject: (subjectId: string) => Promise<void>;
  saveSchedule: (data: Omit<Schedule, 'schoolId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteSchedule: (scheduleId: string) => Promise<void>;
  saveAcademicEvent: (data: Omit<AcademicEvent, 'schoolId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteAcademicEvent: (eventId: string) => Promise<void>;

  // Guru & Curriculum Operations
  saveCurriculumItem: (data: Omit<CurriculumItem, 'schoolId' | 'createdByUid' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteCurriculumItem: (itemId: string) => Promise<void>;
  toggleCurriculumProgress: (params: {
    classId: string;
    subjectId: string;
    itemId: string;
    completed: boolean;
    completedDate: string;
    notes?: string;
  }) => Promise<void>;
  fetchAttendanceEntries: (recordId: string) => Promise<AttendanceEntry[]>;
  saveAttendanceSession: (params: {
    recordId: string;
    date: string;
    classId: string;
    className: string;
    subjectId: string;
    subjectName: string;
    periodSlot: number;
    entries: Array<{ studentId: string; studentName: string; nis: string; status: 'H' | 'S' | 'I' | 'A'; note: string }>;
  }) => Promise<void>;
  saveJournal: (data: Omit<TeachingJournal, 'schoolId' | 'teacherId' | 'teacherName' | 'authorUid' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteJournal: (journalId: string) => Promise<void>;
  fetchFormativeEntries: (sessionId: string) => Promise<FormativeEntry[]>;
  saveFormativeSession: (params: {
    sessionId: string;
    date: string;
    classId: string;
    className: string;
    subjectId: string;
    subjectName: string;
    topic: string;
    entries: Array<Omit<FormativeEntry, 'authorUid' | 'updatedAt'>>;
  }) => Promise<void>;
  saveStudentGrade: (data: Omit<StudentGrade, 'schoolId' | 'teacherId' | 'authorUid' | 'createdAt' | 'updatedAt'>) => Promise<void>;
}

const SchoolDataContext = createContext<SchoolDataContextValue | null>(null);

export function SchoolDataProvider({ children }: { children: React.ReactNode }) {
  const { firebaseUser, profile, isAuthReady, isAdmin } = useAuth();

  const [loadingData, setLoadingData] = useState(true);
  const [classesLoaded, setClassesLoaded] = useState(false);
  const [studentsLoaded, setStudentsLoaded] = useState(false);
  const [settings, setSettings] = useState<SchoolSettings>(DEFAULT_SETTINGS);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teacherBindings, setTeacherBindings] = useState<TeacherBinding[]>([]);
  const [userProfiles, setUserProfiles] = useState<UserProfile[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [academicEvents, setAcademicEvents] = useState<AcademicEvent[]>([]);
  const [curriculumItems, setCurriculumItems] = useState<CurriculumItem[]>([]);
  const [curriculumProgress, setCurriculumProgress] = useState<CurriculumProgress[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [journals, setJournals] = useState<TeachingJournal[]>([]);
  const [formativeSessions, setFormativeSessions] = useState<FormativeSession[]>([]);
  const [studentGrades, setStudentGrades] = useState<StudentGrade[]>([]);
  const [selectedGuruClassId, setSelectedGuruClassIdState] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return window.sessionStorage.getItem('bk_guru_class_id') || '';
  });
  const [selectedGuruSubjectId, setSelectedGuruSubjectIdState] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return window.sessionStorage.getItem('bk_guru_subject_id') || '';
  });
  const [formativeDate, setFormativeDateState] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return window.sessionStorage.getItem('bk_formative_date') || '';
  });
  const [formativeDrafts, setFormativeDrafts] = useState<
    Record<
      string,
      {
        topic: string;
        rows: Array<Omit<FormativeEntry, 'authorUid' | 'updatedAt'>>;
        dirty: boolean;
      }
    >
  >({});

  const setSelectedGuruClassId = useCallback((id: string) => {
    setSelectedGuruClassIdState(id);
    if (typeof window !== 'undefined') {
      if (id) window.sessionStorage.setItem('bk_guru_class_id', id);
      else window.sessionStorage.removeItem('bk_guru_class_id');
    }
  }, []);

  const setSelectedGuruSubjectId = useCallback((id: string) => {
    setSelectedGuruSubjectIdState(id);
    if (typeof window !== 'undefined') {
      if (id) window.sessionStorage.setItem('bk_guru_subject_id', id);
      else window.sessionStorage.removeItem('bk_guru_subject_id');
    }
  }, []);

  const setFormativeDate = useCallback((date: string) => {
    setFormativeDateState(date);
    if (typeof window !== 'undefined') {
      if (date) window.sessionStorage.setItem('bk_formative_date', date);
      else window.sessionStorage.removeItem('bk_formative_date');
    }
  }, []);

  const setFormativeDraft = useCallback(
    (
      sessionId: string,
      draft: {
        topic: string;
        rows: Array<Omit<FormativeEntry, 'authorUid' | 'updatedAt'>>;
        dirty: boolean;
      }
    ) => {
      setFormativeDrafts((prev) => ({ ...prev, [sessionId]: draft }));
    },
    []
  );

  const clearFormativeDraft = useCallback((sessionId: string) => {
    setFormativeDrafts((prev) => {
      if (!prev[sessionId]) return prev;
      const next = { ...prev };
      delete next[sessionId];
      return next;
    });
  }, []);

  useEffect(() => {
    if (!isAuthReady || !firebaseUser || !profile) {
      setLoadingData(false);
      setClassesLoaded(false);
      setStudentsLoaded(false);
      return;
    }

    setLoadingData(true);
    setClassesLoaded(false);
    setStudentsLoaded(false);
    const unsubs: Array<() => void> = [];
    const uid = firebaseUser.uid;

    // 1. School settings
    unsubs.push(
      onSnapshot(
        query(collection(db, 'schoolSettings'), where('schoolId', '==', SCHOOL_ID)),
        (snap) => {
          if (!snap.empty) {
            setSettings(snap.docs[0].data() as SchoolSettings);
          } else {
            setSettings(DEFAULT_SETTINGS);
            if (isAdmin) {
              void initializeDefaultSettingsIfNeeded();
            }
          }
          setLoadingData(false);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'schoolSettings')
      )
    );

    // 2. Shared school master data (all require schoolId == SCHOOL_ID to satisfy rule)
    const schoolCollections = [
      { name: 'teachers', setter: setTeachers },
      { name: 'classes', setter: setClasses },
      { name: 'students', setter: setStudents },
      { name: 'subjects', setter: setSubjects },
      { name: 'schedules', setter: setSchedules },
      { name: 'academicEvents', setter: setAcademicEvents },
      { name: 'curriculumItems', setter: setCurriculumItems },
      { name: 'curriculumProgress', setter: setCurriculumProgress },
    ] as const;

    for (const colDef of schoolCollections) {
      unsubs.push(
        onSnapshot(
          query(collection(db, colDef.name), where('schoolId', '==', SCHOOL_ID)),
          (snap) => {
            const list = snap.docs.map((d) => d.data());
            (colDef.setter as React.Dispatch<React.SetStateAction<unknown[]>>)(list);
            if (colDef.name === 'classes') setClassesLoaded(true);
            if (colDef.name === 'students') setStudentsLoaded(true);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, colDef.name)
        )
      );
    }

    // 3. Author-scoped operational collections (Admin sees all; Guru sees authorUid == uid)
    const authorCollections = [
      { name: 'attendanceRecords', setter: setAttendanceRecords },
      { name: 'journals', setter: setJournals },
      { name: 'formativeSessions', setter: setFormativeSessions },
      { name: 'studentGrades', setter: setStudentGrades },
    ] as const;

    for (const colDef of authorCollections) {
      const q = isAdmin
        ? collection(db, colDef.name)
        : query(collection(db, colDef.name), where('authorUid', '==', uid));
      unsubs.push(
        onSnapshot(
          q,
          (snap) => {
            const list = snap.docs.map((d) => d.data());
            (colDef.setter as React.Dispatch<React.SetStateAction<unknown[]>>)(list);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, colDef.name)
        )
      );
    }

    // 4. Admin-only PII collections
    if (isAdmin) {
      unsubs.push(
        onSnapshot(
          collection(db, 'teacherBindings'),
          (snap) => setTeacherBindings(snap.docs.map((d) => d.data() as TeacherBinding)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'teacherBindings')
        )
      );
      unsubs.push(
        onSnapshot(
          collection(db, 'users'),
          (snap) => setUserProfiles(snap.docs.map((d) => d.data() as UserProfile)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'users')
        )
      );
    }

    return () => {
      for (const u of unsubs) u();
    };
  }, [isAuthReady, firebaseUser, profile, isAdmin]);

  const activeTeacherRecord = useMemo(() => {
    const emailLower = (profile?.email || firebaseUser?.email || '').toLowerCase();
    const profileNormName = normalizeTeacherName(
      profile?.displayName || '',
      emailLower
    ).toLowerCase();

    const byProfileId = teachers.find((t) => t.id === profile?.teacherId);

    const bound = emailLower
      ? teacherBindings.find((b) => b.email.toLowerCase() === emailLower)
      : undefined;
    const byBinding = bound
      ? teachers.find((t) => t.id === bound.teacherId)
      : undefined;

    const byUid = firebaseUser
      ? teachers.find((t) => t.uid && t.uid === firebaseUser.uid)
      : undefined;

    const byName = profileNormName
      ? teachers.find(
          (t) =>
            normalizeTeacherName(t.name, emailLower).toLowerCase() ===
              profileNormName && Boolean(t.nip?.trim())
        ) ||
        teachers.find(
          (t) =>
            normalizeTeacherName(t.name, emailLower).toLowerCase() ===
            profileNormName
        )
      : undefined;

    if (
      byBinding &&
      (!byProfileId || (!byProfileId.nip?.trim() && Boolean(byBinding.nip?.trim())))
    ) {
      return byBinding;
    }
    if (byProfileId) {
      if (!byProfileId.nip?.trim()) {
        if (byUid?.nip?.trim()) return byUid;
        if (byName?.nip?.trim()) return byName;
      }
      return byProfileId;
    }
    return byUid || byBinding || byName;
  }, [teachers, teacherBindings, profile, firebaseUser]);

  const activeTeacherId = activeTeacherRecord?.id || profile?.teacherId || '';
  const activeTeacherName =
    normalizeTeacherName(
      activeTeacherRecord?.name || profile?.displayName || '',
      profile?.email
    ) || 'Guru SMP';
  const activeTeacherNip = activeTeacherRecord?.nip?.trim() || '';

  const syncedTeacherLinkRef = useRef<string>('');
  useEffect(() => {
    if (!firebaseUser || !profile || !activeTeacherRecord) return;
    if (
      activeTeacherRecord.id &&
      activeTeacherRecord.id !== profile.teacherId &&
      syncedTeacherLinkRef.current !== `${firebaseUser.uid}:${activeTeacherRecord.id}`
    ) {
      syncedTeacherLinkRef.current = `${firebaseUser.uid}:${activeTeacherRecord.id}`;
      void updateDoc(doc(db, 'users', firebaseUser.uid), {
        teacherId: activeTeacherRecord.id,
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // Non-blocking profile link repair
      });
    }
  }, [firebaseUser, profile, activeTeacherRecord]);

  const syncedTeacherNameRef = useRef<string>('');
  useEffect(() => {
    if (!isAdmin || !activeTeacherRecord) return;
    const normalized = normalizeTeacherName(activeTeacherRecord.name, profile?.email);
    if (
      normalized &&
      normalized !== activeTeacherRecord.name &&
      syncedTeacherNameRef.current !== `${activeTeacherRecord.id}:${normalized}`
    ) {
      syncedTeacherNameRef.current = `${activeTeacherRecord.id}:${normalized}`;
      void updateDoc(doc(db, 'teachers', activeTeacherRecord.id), {
        name: clampStr(normalized, MAX_LENGTHS.DISPLAY_NAME),
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // Non-blocking cleanup
      });
    }
  }, [isAdmin, activeTeacherRecord, profile?.email]);

  const synced8BStudentsRef = useRef(false);
  useEffect(() => {
    if (!isAdmin || !classesLoaded || !studentsLoaded || synced8BStudentsRef.current) {
      return;
    }
    const cls8B = classes.find(
      (c) => c.name.replace(/\./g, '').trim().toUpperCase() === '8B'
    );
    if (!cls8B) return;

    const alreadyHas8B = students.some((s) => s.classId === cls8B.id);
    if (alreadyHas8B) {
      synced8BStudentsRef.current = true;
      return;
    }
    if (typeof window !== 'undefined' && window.localStorage.getItem('bk_8b_image_seeded_v1')) {
      return;
    }

    synced8BStudentsRef.current = true;
    const batch = writeBatch(db);
    for (const st of CLASS_8B_STUDENTS_FROM_IMAGE) {
      batch.set(doc(db, 'students', st.id), {
        ...st,
        schoolId: SCHOOL_ID,
        classId: cls8B.id,
        className: cls8B.name,
        status: 'aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    void batch
      .commit()
      .then(() => {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('bk_8b_image_seeded_v1', '1');
        }
      })
      .catch((err) => handleFirestoreError(err, OperationType.WRITE, 'students_8b_seed'));
  }, [isAdmin, classesLoaded, studentsLoaded, classes, students]);

  const synced8AStudentsRef = useRef(false);
  useEffect(() => {
    if (!isAdmin || !classesLoaded || !studentsLoaded || synced8AStudentsRef.current) {
      return;
    }
    const cls8A = classes.find(
      (c) => c.name.replace(/\./g, '').trim().toUpperCase() === '8A'
    );
    if (!cls8A) return;

    const current8A = students.filter((s) => s.classId === cls8A.id);
    const alreadySynced8A = current8A.some((s) => s.id === 'std_8a_img_2484');
    if (alreadySynced8A) {
      synced8AStudentsRef.current = true;
      return;
    }
    if (typeof window !== 'undefined' && window.localStorage.getItem('bk_8a_image_synced_v1')) {
      return;
    }

    synced8AStudentsRef.current = true;
    const batch = writeBatch(db);
    // Remove initial placeholder dummy students for 8A if present
    for (const existing of current8A) {
      if (/^std_8a_0[1-6]$/.test(existing.id)) {
        batch.delete(doc(db, 'students', existing.id));
      }
    }
    for (const st of CLASS_8A_STUDENTS_FROM_IMAGE) {
      batch.set(doc(db, 'students', st.id), {
        ...st,
        schoolId: SCHOOL_ID,
        classId: cls8A.id,
        className: cls8A.name,
        status: 'aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    void batch
      .commit()
      .then(() => {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('bk_8a_image_synced_v1', '1');
        }
      })
      .catch((err) => handleFirestoreError(err, OperationType.WRITE, 'students_8a_sync'));
  }, [isAdmin, classesLoaded, studentsLoaded, classes, students]);

  const synced8CStudentsRef = useRef(false);
  useEffect(() => {
    if (!isAdmin || !classesLoaded || !studentsLoaded || synced8CStudentsRef.current) {
      return;
    }
    const cls8C = classes.find(
      (c) => c.name.replace(/\./g, '').trim().toUpperCase() === '8C'
    );
    const targetClassId = cls8C?.id || 'cls_8c';
    const targetClassName = cls8C?.name || '8C';

    const alreadyHas8C = students.some(
      (s) => s.classId === targetClassId || s.id === 'std_8c_img_2549'
    );
    if (alreadyHas8C) {
      synced8CStudentsRef.current = true;
      return;
    }
    if (typeof window !== 'undefined' && window.localStorage.getItem('bk_8c_image_synced_v1')) {
      return;
    }

    synced8CStudentsRef.current = true;
    const batch = writeBatch(db);
    if (!cls8C) {
      batch.set(doc(db, 'classes', targetClassId), {
        id: targetClassId,
        schoolId: SCHOOL_ID,
        name: '8C',
        grade: 8,
        homeroomTeacherName: 'Wali Kelas 8C',
        academicYear: clampStr(settings.academicYear || '2026/2027', MAX_LENGTHS.ACADEMIC_YEAR),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const st of CLASS_8C_STUDENTS_FROM_IMAGE) {
      batch.set(doc(db, 'students', st.id), {
        ...st,
        schoolId: SCHOOL_ID,
        classId: targetClassId,
        className: targetClassName,
        status: 'aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    void batch
      .commit()
      .then(() => {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('bk_8c_image_synced_v1', '1');
        }
      })
      .catch((err) => handleFirestoreError(err, OperationType.WRITE, 'students_8c_sync'));
  }, [isAdmin, classesLoaded, studentsLoaded, classes, students, settings.academicYear]);

  const synced9CStudentsRef = useRef(false);
  useEffect(() => {
    if (!isAdmin || !classesLoaded || !studentsLoaded || synced9CStudentsRef.current) {
      return;
    }
    const cls9C = classes.find(
      (c) => c.name.replace(/\./g, '').trim().toUpperCase() === '9C'
    );
    const targetClassId = cls9C?.id || 'cls_9c';
    const targetClassName = cls9C?.name || '9C';

    const alreadyHas9C = students.some(
      (s) => s.classId === targetClassId || s.id === 'std_9c_img_2416'
    );
    if (alreadyHas9C) {
      synced9CStudentsRef.current = true;
      return;
    }
    if (typeof window !== 'undefined' && window.localStorage.getItem('bk_9c_image_synced_v1')) {
      return;
    }

    synced9CStudentsRef.current = true;
    const batch = writeBatch(db);
    if (!cls9C) {
      batch.set(doc(db, 'classes', targetClassId), {
        id: targetClassId,
        schoolId: SCHOOL_ID,
        name: '9C',
        grade: 9,
        homeroomTeacherName: 'Wali Kelas 9C',
        academicYear: clampStr(settings.academicYear || '2026/2027', MAX_LENGTHS.ACADEMIC_YEAR),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const st of CLASS_9C_STUDENTS_FROM_IMAGE) {
      batch.set(doc(db, 'students', st.id), {
        ...st,
        schoolId: SCHOOL_ID,
        classId: targetClassId,
        className: targetClassName,
        status: 'aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    void batch
      .commit()
      .then(() => {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('bk_9c_image_synced_v1', '1');
        }
      })
      .catch((err) => handleFirestoreError(err, OperationType.WRITE, 'students_9c_sync'));
  }, [isAdmin, classesLoaded, studentsLoaded, classes, students, settings.academicYear]);

  const synced9DStudentsRef = useRef(false);
  useEffect(() => {
    if (!isAdmin || !classesLoaded || !studentsLoaded || synced9DStudentsRef.current) {
      return;
    }
    const cls9D = classes.find(
      (c) => c.name.replace(/\./g, '').trim().toUpperCase() === '9D'
    );
    const targetClassId = cls9D?.id || 'cls_9d';
    const targetClassName = cls9D?.name || '9D';

    const alreadyHas9D = students.some(
      (s) => s.classId === targetClassId || s.id === 'std_9d_img_2448'
    );
    if (alreadyHas9D) {
      synced9DStudentsRef.current = true;
      return;
    }
    if (typeof window !== 'undefined' && window.localStorage.getItem('bk_9d_image_synced_v1')) {
      return;
    }

    synced9DStudentsRef.current = true;
    const batch = writeBatch(db);
    if (!cls9D) {
      batch.set(doc(db, 'classes', targetClassId), {
        id: targetClassId,
        schoolId: SCHOOL_ID,
        name: '9D',
        grade: 9,
        homeroomTeacherName: 'Wali Kelas 9D',
        academicYear: clampStr(settings.academicYear || '2026/2027', MAX_LENGTHS.ACADEMIC_YEAR),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const st of CLASS_9D_STUDENTS_FROM_IMAGE) {
      batch.set(doc(db, 'students', st.id), {
        ...st,
        schoolId: SCHOOL_ID,
        classId: targetClassId,
        className: targetClassName,
        status: 'aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    void batch
      .commit()
      .then(() => {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('bk_9d_image_synced_v1', '1');
        }
      })
      .catch((err) => handleFirestoreError(err, OperationType.WRITE, 'students_9d_sync'));
  }, [isAdmin, classesLoaded, studentsLoaded, classes, students, settings.academicYear]);

  // ---------------------------------------------------------------------------
  // Admin Mutations
  // ---------------------------------------------------------------------------
  const saveSettings: SchoolDataContextValue['saveSettings'] = async (next) => {
    try {
      const payload = {
        id: 'default',
        schoolId: SCHOOL_ID,
        schoolName: clampStr(next.schoolName, MAX_LENGTHS.SCHOOL_NAME),
        academicYear: clampStr(next.academicYear, MAX_LENGTHS.ACADEMIC_YEAR),
        semester: next.semester,
        principalName: clampStr(next.principalName, MAX_LENGTHS.DISPLAY_NAME),
        principalNip: clampStr(next.principalNip, MAX_LENGTHS.NIP),
        weightFormatif: clampScore(next.weightFormatif),
        weightLatihan: clampScore(next.weightLatihan),
        weightUH: clampScore(next.weightUH),
        weightSTS: clampScore(next.weightSTS),
        weightSAS: clampScore(next.weightSAS),
        periods: next.periods.slice(0, MAX_LENGTHS.PERIOD_SLOTS),
        governmentName: clampStr(next.governmentName ?? '', 160),
        departmentName: clampStr(next.departmentName ?? '', 160),
        npsn: clampStr(next.npsn ?? '', 32),
        nss: clampStr(next.nss ?? '', 32),
        schoolEmail: clampStr(next.schoolEmail ?? '', MAX_LENGTHS.EMAIL),
        schoolAddress: clampStr(next.schoolAddress ?? '', 300),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'schoolSettings', 'default'), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'schoolSettings/default');
    }
  };

  const saveTeacher: SchoolDataContextValue['saveTeacher'] = async (data, email) => {
    try {
      const exists = teachers.some((t) => t.id === data.id);
      const ref = doc(db, 'teachers', data.id);
      const cleanEmail =
        email && email.trim()
          ? clampStr(email.toLowerCase(), MAX_LENGTHS.EMAIL)
          : '';
      const matchedUser = cleanEmail
        ? userProfiles.find((u) => u.email.toLowerCase() === cleanEmail)
        : data.uid
        ? userProfiles.find((u) => u.uid === data.uid)
        : undefined;
      const cleanNip = clampStr(
        data.nip.replace(/[^0-9\-\s]/g, ''),
        MAX_LENGTHS.NIP
      );

      const payload = {
        id: data.id,
        schoolId: SCHOOL_ID,
        name: clampStr(data.name, MAX_LENGTHS.DISPLAY_NAME),
        nip: cleanNip,
        role: data.role,
        subjectIds: data.subjectIds.slice(0, MAX_LENGTHS.TEACHER_SUBJECTS),
        status: data.status,
        uid: data.uid || matchedUser?.uid || '',
        updatedAt: serverTimestamp(),
      };
      if (exists) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }

      if (cleanEmail) {
        const existingBind = teacherBindings.find((b) => b.teacherId === data.id);
        const bindId = existingBind?.id || makeId('bind');
        const bindRef = doc(db, 'teacherBindings', bindId);
        if (existingBind) {
          await updateDoc(bindRef, {
            email: cleanEmail,
            role: data.role,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(bindRef, {
            id: bindId,
            email: cleanEmail,
            teacherId: data.id,
            role: data.role,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (matchedUser && matchedUser.teacherId !== data.id) {
        await updateDoc(doc(db, 'users', matchedUser.uid), {
          teacherId: data.id,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `teachers/${data.id}`);
    }
  };

  const deleteTeacher: SchoolDataContextValue['deleteTeacher'] = async (teacherId) => {
    try {
      await deleteDoc(doc(db, 'teachers', teacherId));
      const bind = teacherBindings.find((b) => b.teacherId === teacherId);
      if (bind) {
        await deleteDoc(doc(db, 'teacherBindings', bind.id));
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `teachers/${teacherId}`);
    }
  };

  const updateUserRole: SchoolDataContextValue['updateUserRole'] = async (
    uid,
    role,
    teacherId,
    email
  ) => {
    try {
      await updateDoc(doc(db, 'users', uid), {
        role,
        teacherId,
        updatedAt: serverTimestamp(),
      });
      if (role === 'admin') {
        await setDoc(doc(db, 'admins', uid), {
          uid,
          email: clampStr(email.toLowerCase(), MAX_LENGTHS.EMAIL),
          createdAt: serverTimestamp(),
        });
      } else if (uid !== firebaseUser?.uid) {
        await deleteDoc(doc(db, 'admins', uid));
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const saveClass: SchoolDataContextValue['saveClass'] = async (data) => {
    try {
      const exists = classes.some((c) => c.id === data.id);
      const ref = doc(db, 'classes', data.id);
      const payload = {
        id: data.id,
        schoolId: SCHOOL_ID,
        name: clampStr(data.name, MAX_LENGTHS.CLASS_NAME),
        grade: data.grade,
        homeroomTeacherName: clampStr(data.homeroomTeacherName, MAX_LENGTHS.DISPLAY_NAME),
        academicYear: clampStr(data.academicYear, MAX_LENGTHS.ACADEMIC_YEAR),
        updatedAt: serverTimestamp(),
      };
      if (exists) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `classes/${data.id}`);
    }
  };

  const deleteClass: SchoolDataContextValue['deleteClass'] = async (classId) => {
    try {
      await deleteDoc(doc(db, 'classes', classId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `classes/${classId}`);
    }
  };

  const saveStudent: SchoolDataContextValue['saveStudent'] = async (data) => {
    try {
      const exists = students.some((s) => s.id === data.id);
      const ref = doc(db, 'students', data.id);
      const payload = {
        id: data.id,
        schoolId: SCHOOL_ID,
        nis: clampStr(data.nis, MAX_LENGTHS.NIS),
        nisn: clampStr(data.nisn || '', MAX_LENGTHS.NIS),
        name: clampStr(data.name, MAX_LENGTHS.DISPLAY_NAME),
        gender: data.gender,
        classId: data.classId,
        className: clampStr(data.className, MAX_LENGTHS.CLASS_NAME),
        status: data.status,
        updatedAt: serverTimestamp(),
      };
      if (exists) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `students/${data.id}`);
    }
  };

  const deleteStudent: SchoolDataContextValue['deleteStudent'] = async (studentId) => {
    try {
      await deleteDoc(doc(db, 'students', studentId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `students/${studentId}`);
    }
  };

  const saveSubject: SchoolDataContextValue['saveSubject'] = async (data) => {
    try {
      const exists = subjects.some((s) => s.id === data.id);
      const ref = doc(db, 'subjects', data.id);
      const kkm7 = clampScore(data.kkmGrade7 ?? data.kkm);
      const kkm8 = clampScore(data.kkmGrade8 ?? data.kkm);
      const kkm9 = clampScore(data.kkmGrade9 ?? data.kkm);
      const payload = {
        id: data.id,
        schoolId: SCHOOL_ID,
        code: clampStr(data.code.toUpperCase(), MAX_LENGTHS.SUBJECT_CODE),
        name: clampStr(data.name, MAX_LENGTHS.SUBJECT_NAME),
        kkm: clampScore(data.kkm ?? kkm7),
        kkmGrade7: kkm7,
        kkmGrade8: kkm8,
        kkmGrade9: kkm9,
        hoursPerWeek: Math.max(1, Math.min(20, Number(data.hoursPerWeek) || 2)),
        updatedAt: serverTimestamp(),
      };
      if (exists) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `subjects/${data.id}`);
    }
  };

  const saveAllSubjectsKkmByGrade: SchoolDataContextValue['saveAllSubjectsKkmByGrade'] = async (
    kkm7,
    kkm8,
    kkm9
  ) => {
    if (subjects.length === 0) return;
    try {
      const batch = writeBatch(db);
      const c7 = clampScore(kkm7);
      const c8 = clampScore(kkm8);
      const c9 = clampScore(kkm9);
      for (const s of subjects) {
        batch.update(doc(db, 'subjects', s.id), {
          kkm: c7,
          kkmGrade7: c7,
          kkmGrade8: c8,
          kkmGrade9: c9,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'subjects/bulk_kkm');
    }
  };

  const deleteSubject: SchoolDataContextValue['deleteSubject'] = async (subjectId) => {
    try {
      await deleteDoc(doc(db, 'subjects', subjectId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `subjects/${subjectId}`);
    }
  };

  const saveSchedule: SchoolDataContextValue['saveSchedule'] = async (data) => {
    try {
      const exists = schedules.some((s) => s.id === data.id);
      const ref = doc(db, 'schedules', data.id);
      const payload = {
        id: data.id,
        schoolId: SCHOOL_ID,
        teacherId: data.teacherId,
        teacherName: clampStr(data.teacherName, MAX_LENGTHS.DISPLAY_NAME),
        day: data.day,
        periodSlot: Math.max(1, Math.min(12, Math.round(data.periodSlot))),
        timeRange: clampStr(data.timeRange, MAX_LENGTHS.TIME_RANGE),
        subjectId: data.subjectId,
        subjectName: clampStr(data.subjectName, MAX_LENGTHS.SUBJECT_NAME),
        classId: data.classId,
        className: clampStr(data.className, MAX_LENGTHS.CLASS_NAME),
        room: clampStr(data.room, MAX_LENGTHS.ROOM),
        updatedAt: serverTimestamp(),
      };
      if (exists) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `schedules/${data.id}`);
    }
  };

  const deleteSchedule: SchoolDataContextValue['deleteSchedule'] = async (scheduleId) => {
    try {
      await deleteDoc(doc(db, 'schedules', scheduleId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `schedules/${scheduleId}`);
    }
  };

  const saveAcademicEvent: SchoolDataContextValue['saveAcademicEvent'] = async (data) => {
    try {
      const exists = academicEvents.some((e) => e.id === data.id);
      const ref = doc(db, 'academicEvents', data.id);
      const payload = {
        id: data.id,
        schoolId: SCHOOL_ID,
        title: clampStr(data.title, MAX_LENGTHS.EVENT_TITLE),
        date: data.date,
        endDate: data.endDate || data.date,
        category: data.category,
        description: clampStr(data.description, MAX_LENGTHS.EVENT_DESC),
        updatedAt: serverTimestamp(),
      };
      if (exists) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `academicEvents/${data.id}`);
    }
  };

  const deleteAcademicEvent: SchoolDataContextValue['deleteAcademicEvent'] = async (eventId) => {
    try {
      await deleteDoc(doc(db, 'academicEvents', eventId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `academicEvents/${eventId}`);
    }
  };

  // ---------------------------------------------------------------------------
  // Guru & Curriculum Operations
  // ---------------------------------------------------------------------------
  const saveCurriculumItem: SchoolDataContextValue['saveCurriculumItem'] = async (data) => {
    if (!firebaseUser) return;
    try {
      const exists = curriculumItems.some((c) => c.id === data.id);
      const ref = doc(db, 'curriculumItems', data.id);
      if (exists) {
        await updateDoc(ref, {
          code: clampStr(data.code, MAX_LENGTHS.CURRICULUM_CODE),
          title: clampStr(data.title, MAX_LENGTHS.CURRICULUM_TITLE),
          order: Math.max(0, Math.min(999, Math.round(data.order))),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          id: data.id,
          schoolId: SCHOOL_ID,
          subjectId: data.subjectId,
          grade: data.grade,
          level: data.level,
          parentId: data.parentId || '',
          code: clampStr(data.code, MAX_LENGTHS.CURRICULUM_CODE),
          title: clampStr(data.title, MAX_LENGTHS.CURRICULUM_TITLE),
          order: Math.max(0, Math.min(999, Math.round(data.order))),
          createdByUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `curriculumItems/${data.id}`);
    }
  };

  const deleteCurriculumItem: SchoolDataContextValue['deleteCurriculumItem'] = async (itemId) => {
    try {
      await deleteDoc(doc(db, 'curriculumItems', itemId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `curriculumItems/${itemId}`);
    }
  };

  const toggleCurriculumProgress: SchoolDataContextValue['toggleCurriculumProgress'] = async ({
    classId,
    subjectId,
    itemId,
    completed,
    completedDate,
    notes = '',
  }) => {
    if (!firebaseUser) return;
    const progressId = `${classId}_${subjectId}_${itemId}`;
    try {
      const existing = curriculumProgress.find((p) => p.id === progressId);
      const ref = doc(db, 'curriculumProgress', progressId);
      if (existing) {
        await updateDoc(ref, {
          completed,
          completedDate: completed ? completedDate : '',
          notes: clampStr(notes, MAX_LENGTHS.NOTE),
          teacherId: activeTeacherId,
          updatedByUid: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          id: progressId,
          schoolId: SCHOOL_ID,
          classId,
          subjectId,
          itemId,
          completed,
          completedDate: completed ? completedDate : '',
          notes: clampStr(notes, MAX_LENGTHS.NOTE),
          teacherId: activeTeacherId,
          updatedByUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `curriculumProgress/${progressId}`);
    }
  };

  const fetchAttendanceEntries = useCallback<SchoolDataContextValue['fetchAttendanceEntries']>(
    async (recordId) => {
      if (!firebaseUser) return [];
      const path = `attendanceRecords/${recordId}/entries`;
      try {
        const q = isAdmin
          ? collection(db, path)
          : query(collection(db, path), where('authorUid', '==', firebaseUser.uid));
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data() as AttendanceEntry);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    },
    [firebaseUser, isAdmin]
  );

  const saveAttendanceSession: SchoolDataContextValue['saveAttendanceSession'] = async ({
    recordId,
    date,
    classId,
    className,
    subjectId,
    subjectName,
    periodSlot,
    entries,
  }) => {
    if (!firebaseUser) return;
    try {
      const batch = writeBatch(db);
      const totalPresent = entries.filter((e) => e.status === 'H').length;
      const totalSick = entries.filter((e) => e.status === 'S').length;
      const totalPermit = entries.filter((e) => e.status === 'I').length;
      const totalAbsent = entries.filter((e) => e.status === 'A').length;

      const existingHeader = attendanceRecords.find((r) => r.id === recordId);
      const headerRef = doc(db, 'attendanceRecords', recordId);

      if (existingHeader) {
        batch.update(headerRef, {
          totalPresent,
          totalSick,
          totalPermit,
          totalAbsent,
          totalStudents: entries.length,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(headerRef, {
          id: recordId,
          schoolId: SCHOOL_ID,
          date,
          classId,
          className: clampStr(className, MAX_LENGTHS.CLASS_NAME),
          subjectId,
          subjectName: clampStr(subjectName, MAX_LENGTHS.SUBJECT_NAME),
          periodSlot,
          teacherId: activeTeacherId,
          teacherName: clampStr(activeTeacherName, MAX_LENGTHS.DISPLAY_NAME),
          authorUid: firebaseUser.uid,
          totalPresent,
          totalSick,
          totalPermit,
          totalAbsent,
          totalStudents: entries.length,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const entry of entries) {
        const entryRef = doc(db, 'attendanceRecords', recordId, 'entries', entry.studentId);
        batch.set(entryRef, {
          studentId: entry.studentId,
          studentName: clampStr(entry.studentName, MAX_LENGTHS.DISPLAY_NAME),
          nis: clampStr(entry.nis, MAX_LENGTHS.NIS),
          status: entry.status,
          note: clampStr(entry.note || '', MAX_LENGTHS.ATTENDANCE_NOTE),
          authorUid: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `attendanceRecords/${recordId}`);
    }
  };

  const saveJournal: SchoolDataContextValue['saveJournal'] = async (data) => {
    if (!firebaseUser) return;
    const normalizeCount = (val?: number): number => {
      if (typeof val !== 'number' || !Number.isFinite(val)) return -1;
      return Math.max(-1, Math.min(100, Math.round(val)));
    };
    const periodLabel = clampStr(data.periodLabel || '', 16);
    const presentCount = normalizeCount(data.presentCount);
    const sickCount = normalizeCount(data.sickCount);
    const permitCount = normalizeCount(data.permitCount);
    const absentCount = normalizeCount(data.absentCount);

    try {
      const exists = journals.some((j) => j.id === data.id);
      const ref = doc(db, 'journals', data.id);
      if (exists) {
        await updateDoc(ref, {
          curriculumItemId: data.curriculumItemId || '',
          topic: clampStr(data.topic, MAX_LENGTHS.TOPIC),
          reflection: clampStr(data.reflection || '', MAX_LENGTHS.REFLECTION),
          status: data.status,
          periodLabel,
          presentCount,
          sickCount,
          permitCount,
          absentCount,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          id: data.id,
          schoolId: SCHOOL_ID,
          date: data.date,
          day: data.day,
          periodSlot: Math.max(1, Math.min(12, Math.round(data.periodSlot))),
          classId: data.classId,
          className: clampStr(data.className, MAX_LENGTHS.CLASS_NAME),
          subjectId: data.subjectId,
          subjectName: clampStr(data.subjectName, MAX_LENGTHS.SUBJECT_NAME),
          teacherId: activeTeacherId,
          teacherName: clampStr(activeTeacherName, MAX_LENGTHS.DISPLAY_NAME),
          authorUid: firebaseUser.uid,
          curriculumItemId: data.curriculumItemId || '',
          topic: clampStr(data.topic, MAX_LENGTHS.TOPIC),
          reflection: clampStr(data.reflection || '', MAX_LENGTHS.REFLECTION),
          status: data.status,
          periodLabel,
          presentCount,
          sickCount,
          permitCount,
          absentCount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `journals/${data.id}`);
    }
  };

  const deleteJournal: SchoolDataContextValue['deleteJournal'] = async (journalId) => {
    try {
      await deleteDoc(doc(db, 'journals', journalId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `journals/${journalId}`);
    }
  };

  const fetchFormativeEntries = useCallback<SchoolDataContextValue['fetchFormativeEntries']>(
    async (sessionId) => {
      if (!firebaseUser) return [];
      const path = `formativeSessions/${sessionId}/entries`;
      try {
        const q = isAdmin
          ? collection(db, path)
          : query(collection(db, path), where('authorUid', '==', firebaseUser.uid));
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data() as FormativeEntry);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    },
    [firebaseUser, isAdmin]
  );

  const saveFormativeSession: SchoolDataContextValue['saveFormativeSession'] = async ({
    sessionId,
    date,
    classId,
    className,
    subjectId,
    subjectName,
    topic,
    entries,
  }) => {
    if (!firebaseUser) return;
    try {
      const batch = writeBatch(db);
      const totalScore = entries.reduce((sum, e) => sum + e.score, 0);
      const averageScore = entries.length
        ? clampScore(totalScore / entries.length)
        : 0;

      const existingHeader = formativeSessions.find((f) => f.id === sessionId);
      const headerRef = doc(db, 'formativeSessions', sessionId);

      if (existingHeader) {
        batch.update(headerRef, {
          topic: clampStr(topic, MAX_LENGTHS.FORMATIVE_TOPIC),
          averageScore,
          participantCount: entries.length,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(headerRef, {
          id: sessionId,
          schoolId: SCHOOL_ID,
          date,
          classId,
          className: clampStr(className, MAX_LENGTHS.CLASS_NAME),
          subjectId,
          subjectName: clampStr(subjectName, MAX_LENGTHS.SUBJECT_NAME),
          topic: clampStr(topic, MAX_LENGTHS.FORMATIVE_TOPIC),
          teacherId: activeTeacherId,
          authorUid: firebaseUser.uid,
          averageScore,
          participantCount: entries.length,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const entry of entries) {
        const entryRef = doc(db, 'formativeSessions', sessionId, 'entries', entry.studentId);
        batch.set(entryRef, {
          studentId: entry.studentId,
          studentName: clampStr(entry.studentName, MAX_LENGTHS.DISPLAY_NAME),
          nis: clampStr(entry.nis, MAX_LENGTHS.NIS),
          askQuestion: Boolean(entry.askQuestion),
          answerQuestion: Boolean(entry.answerQuestion),
          expressOpinion: Boolean(entry.expressOpinion),
          groupCollab: Boolean(entry.groupCollab),
          completeTask: Boolean(entry.completeTask),
          score: clampScore(entry.score),
          note: clampStr(entry.note || '', MAX_LENGTHS.NOTE),
          authorUid: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      clearFormativeDraft(sessionId);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `formativeSessions/${sessionId}`);
    }
  };

  const saveStudentGrade: SchoolDataContextValue['saveStudentGrade'] = async (data) => {
    if (!firebaseUser) return;
    try {
      const exists = studentGrades.some((g) => g.id === data.id);
      const ref = doc(db, 'studentGrades', data.id);
      const latihanScores = data.latihanScores
        .slice(0, MAX_LENGTHS.SCORE_LIST_ITEMS)
        .map(clampScore);
      const uhScores = data.uhScores
        .slice(0, MAX_LENGTHS.SCORE_LIST_ITEMS)
        .map(clampScore);

      if (exists) {
        await updateDoc(ref, {
          latihanScores,
          uhScores,
          formatifScore: clampScore(data.formatifScore),
          stsScore: clampScore(data.stsScore),
          sasScore: clampScore(data.sasScore),
          finalScore: clampScore(data.finalScore),
          notes: clampStr(data.notes || '', MAX_LENGTHS.NOTE),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          id: data.id,
          schoolId: SCHOOL_ID,
          classId: data.classId,
          className: clampStr(data.className, MAX_LENGTHS.CLASS_NAME),
          subjectId: data.subjectId,
          subjectName: clampStr(data.subjectName, MAX_LENGTHS.SUBJECT_NAME),
          studentId: data.studentId,
          studentName: clampStr(data.studentName, MAX_LENGTHS.DISPLAY_NAME),
          nis: clampStr(data.nis, MAX_LENGTHS.NIS),
          teacherId: activeTeacherId,
          authorUid: firebaseUser.uid,
          latihanScores,
          uhScores,
          formatifScore: clampScore(data.formatifScore),
          stsScore: clampScore(data.stsScore),
          sasScore: clampScore(data.sasScore),
          finalScore: clampScore(data.finalScore),
          notes: clampStr(data.notes || '', MAX_LENGTHS.NOTE),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `studentGrades/${data.id}`);
    }
  };

  return (
    <SchoolDataContext.Provider
      value={{
        loadingData,
        settings,
        teachers,
        teacherBindings,
        userProfiles,
        classes,
        students,
        subjects,
        schedules,
        academicEvents,
        curriculumItems,
        curriculumProgress,
        attendanceRecords,
        journals,
        formativeSessions,
        studentGrades,
        activeTeacherId,
        activeTeacherName,
        activeTeacherNip,
        selectedGuruClassId,
        setSelectedGuruClassId,
        selectedGuruSubjectId,
        setSelectedGuruSubjectId,
        formativeDate,
        setFormativeDate,
        formativeDrafts,
        setFormativeDraft,
        clearFormativeDraft,
        saveSettings,
        saveTeacher,
        deleteTeacher,
        updateUserRole,
        saveClass,
        deleteClass,
        saveStudent,
        deleteStudent,
        saveSubject,
        saveAllSubjectsKkmByGrade,
        deleteSubject,
        saveSchedule,
        deleteSchedule,
        saveAcademicEvent,
        deleteAcademicEvent,
        saveCurriculumItem,
        deleteCurriculumItem,
        toggleCurriculumProgress,
        fetchAttendanceEntries,
        saveAttendanceSession,
        saveJournal,
        deleteJournal,
        fetchFormativeEntries,
        saveFormativeSession,
        saveStudentGrade,
      }}
    >
      {children}
    </SchoolDataContext.Provider>
  );
}

export function useSchoolData(): SchoolDataContextValue {
  const ctx = useContext(SchoolDataContext);
  if (!ctx) throw new Error('useSchoolData must be used inside SchoolDataProvider');
  return ctx;
}
