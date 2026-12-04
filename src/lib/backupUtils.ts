import {
  collection,
  doc,
  getDocs,
  serverTimestamp,
  writeBatch,
  type WriteBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { clampScore, clampStr, MAX_LENGTHS, SCHOOL_ID } from './validation';

export interface BackupSummaryCounts {
  classes: number;
  students: number;
  teachers: number;
  subjects: number;
  schedules: number;
  academicEvents: number;
  curriculumItems: number;
  curriculumProgress: number;
  journals: number;
  attendanceRecords: number;
  formativeSessions: number;
  studentGrades: number;
}

export interface SchoolBackupPayload {
  backupVersion: 1;
  exportedAt: string;
  schoolId: string;
  collections: {
    schoolSettings: Array<Record<string, unknown>>;
    classes: Array<Record<string, unknown>>;
    subjects: Array<Record<string, unknown>>;
    teachers: Array<Record<string, unknown>>;
    teacherBindings: Array<Record<string, unknown>>;
    students: Array<Record<string, unknown>>;
    schedules: Array<Record<string, unknown>>;
    academicEvents: Array<Record<string, unknown>>;
    curriculumItems: Array<Record<string, unknown>>;
    curriculumProgress: Array<Record<string, unknown>>;
    journals: Array<Record<string, unknown>>;
    studentGrades: Array<Record<string, unknown>>;
    attendanceRecords: Array<{
      record: Record<string, unknown>;
      entries: Array<Record<string, unknown>>;
    }>;
    formativeSessions: Array<{
      session: Record<string, unknown>;
      entries: Array<Record<string, unknown>>;
    }>;
  };
}

function stripTimestamps(data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(data)) {
    if (key === 'createdAt' || key === 'updatedAt') continue;
    out[key] = val;
  }
  return out;
}

export async function exportFullBackupJson(): Promise<BackupSummaryCounts> {
  const [
    settingsSnap,
    classesSnap,
    subjectsSnap,
    teachersSnap,
    bindingsSnap,
    studentsSnap,
    schedulesSnap,
    eventsSnap,
    currItemsSnap,
    currProgSnap,
    journalsSnap,
    gradesSnap,
    attSnap,
    formSnap,
  ] = await Promise.all([
    getDocs(collection(db, 'schoolSettings')),
    getDocs(collection(db, 'classes')),
    getDocs(collection(db, 'subjects')),
    getDocs(collection(db, 'teachers')),
    getDocs(collection(db, 'teacherBindings')),
    getDocs(collection(db, 'students')),
    getDocs(collection(db, 'schedules')),
    getDocs(collection(db, 'academicEvents')),
    getDocs(collection(db, 'curriculumItems')),
    getDocs(collection(db, 'curriculumProgress')),
    getDocs(collection(db, 'journals')),
    getDocs(collection(db, 'studentGrades')),
    getDocs(collection(db, 'attendanceRecords')),
    getDocs(collection(db, 'formativeSessions')),
  ]);

  const attendanceRecords = await Promise.all(
    attSnap.docs.map(async (d) => {
      const entriesSnap = await getDocs(
        collection(db, 'attendanceRecords', d.id, 'entries')
      );
      return {
        record: stripTimestamps(d.data()),
        entries: entriesSnap.docs.map((e) => stripTimestamps(e.data())),
      };
    })
  );

  const formativeSessions = await Promise.all(
    formSnap.docs.map(async (d) => {
      const entriesSnap = await getDocs(
        collection(db, 'formativeSessions', d.id, 'entries')
      );
      return {
        session: stripTimestamps(d.data()),
        entries: entriesSnap.docs.map((e) => stripTimestamps(e.data())),
      };
    })
  );

  const payload: SchoolBackupPayload = {
    backupVersion: 1,
    exportedAt: new Date().toISOString(),
    schoolId: SCHOOL_ID,
    collections: {
      schoolSettings: settingsSnap.docs.map((d) => stripTimestamps(d.data())),
      classes: classesSnap.docs.map((d) => stripTimestamps(d.data())),
      subjects: subjectsSnap.docs.map((d) => stripTimestamps(d.data())),
      teachers: teachersSnap.docs.map((d) => stripTimestamps(d.data())),
      teacherBindings: bindingsSnap.docs.map((d) => stripTimestamps(d.data())),
      students: studentsSnap.docs.map((d) => stripTimestamps(d.data())),
      schedules: schedulesSnap.docs.map((d) => stripTimestamps(d.data())),
      academicEvents: eventsSnap.docs.map((d) => stripTimestamps(d.data())),
      curriculumItems: currItemsSnap.docs.map((d) => stripTimestamps(d.data())),
      curriculumProgress: currProgSnap.docs.map((d) => stripTimestamps(d.data())),
      journals: journalsSnap.docs.map((d) => stripTimestamps(d.data())),
      studentGrades: gradesSnap.docs.map((d) => stripTimestamps(d.data())),
      attendanceRecords,
      formativeSessions,
    },
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Backup_Buku_Kerja_Guru_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return {
    classes: payload.collections.classes.length,
    students: payload.collections.students.length,
    teachers: payload.collections.teachers.length,
    subjects: payload.collections.subjects.length,
    schedules: payload.collections.schedules.length,
    academicEvents: payload.collections.academicEvents.length,
    curriculumItems: payload.collections.curriculumItems.length,
    curriculumProgress: payload.collections.curriculumProgress.length,
    journals: payload.collections.journals.length,
    attendanceRecords: payload.collections.attendanceRecords.length,
    formativeSessions: payload.collections.formativeSessions.length,
    studentGrades: payload.collections.studentGrades.length,
  };
}

class BatchQueue {
  private batch: WriteBatch = writeBatch(db);
  private count = 0;

  set(ref: ReturnType<typeof doc>, data: Record<string, unknown>, merge = false) {
    if (merge) {
      this.batch.set(ref, data, { merge: true });
    } else {
      this.batch.set(ref, data);
    }
    this.count += 1;
  }

  update(ref: ReturnType<typeof doc>, data: Record<string, unknown>) {
    this.batch.update(ref, data);
    this.count += 1;
  }

  async flushIfNeeded(threshold = 320): Promise<void> {
    if (this.count >= threshold) {
      await this.flush();
    }
  }

  async flush(): Promise<void> {
    if (this.count === 0) return;
    await this.batch.commit();
    this.batch = writeBatch(db);
    this.count = 0;
  }
}

export async function importFullBackupJson(
  rawJsonText: string,
  currentUid: string
): Promise<BackupSummaryCounts> {
  const parsed = JSON.parse(rawJsonText) as Partial<SchoolBackupPayload>;
  if (!parsed || parsed.backupVersion !== 1 || !parsed.collections) {
    throw new Error('Format file backup tidak valid. Pastikan file berasal dari Ekspor Backup aplikasi ini.');
  }

  const cols = parsed.collections;

  // Read existing documents on target database to preserve createdAt / authorUid on updates
  const [
    existingClassesSnap,
    existingSubjectsSnap,
    existingTeachersSnap,
    existingBindingsSnap,
    existingStudentsSnap,
    existingSchedulesSnap,
    existingEventsSnap,
    existingCurrItemsSnap,
    existingCurrProgSnap,
    existingJournalsSnap,
    existingGradesSnap,
    existingAttSnap,
    existingFormSnap,
  ] = await Promise.all([
    getDocs(collection(db, 'classes')),
    getDocs(collection(db, 'subjects')),
    getDocs(collection(db, 'teachers')),
    getDocs(collection(db, 'teacherBindings')),
    getDocs(collection(db, 'students')),
    getDocs(collection(db, 'schedules')),
    getDocs(collection(db, 'academicEvents')),
    getDocs(collection(db, 'curriculumItems')),
    getDocs(collection(db, 'curriculumProgress')),
    getDocs(collection(db, 'journals')),
    getDocs(collection(db, 'studentGrades')),
    getDocs(collection(db, 'attendanceRecords')),
    getDocs(collection(db, 'formativeSessions')),
  ]);

  const toMap = (snap: typeof existingClassesSnap) => {
    const m = new Map<string, Record<string, unknown>>();
    for (const d of snap.docs) m.set(d.id, d.data());
    return m;
  };

  const existingClasses = toMap(existingClassesSnap);
  const existingSubjects = toMap(existingSubjectsSnap);
  const existingTeachers = toMap(existingTeachersSnap);
  const existingBindings = toMap(existingBindingsSnap);
  const existingStudents = toMap(existingStudentsSnap);
  const existingSchedules = toMap(existingSchedulesSnap);
  const existingEvents = toMap(existingEventsSnap);
  const existingCurrItems = toMap(existingCurrItemsSnap);
  const existingCurrProg = toMap(existingCurrProgSnap);
  const existingJournals = toMap(existingJournalsSnap);
  const existingGrades = toMap(existingGradesSnap);
  const existingAtt = toMap(existingAttSnap);
  const existingForm = toMap(existingFormSnap);

  // Stage 1: Independent master collections (schoolSettings, classes, subjects, teachers, academicEvents)
  const stage1 = new BatchQueue();

  for (const raw of cols.schoolSettings || []) {
    const docId = typeof raw.id === 'string' && raw.id ? raw.id : 'default';
    const wF = clampScore(Number(raw.weightFormatif ?? 20));
    const wL = clampScore(Number(raw.weightLatihan ?? 15));
    const wU = clampScore(Number(raw.weightUH ?? 25));
    const wSTS = clampScore(Number(raw.weightSTS ?? 20));
    const wSAS = clampScore(Number(raw.weightSAS ?? 20));
    const sumOk = wF + wL + wU + wSTS + wSAS === 100;

    stage1.set(doc(db, 'schoolSettings', docId), {
      id: docId,
      schoolId: SCHOOL_ID,
      schoolName: clampStr(String(raw.schoolName || 'UPT SMP NEGERI 2 AMBARAWA'), MAX_LENGTHS.SCHOOL_NAME),
      academicYear: clampStr(String(raw.academicYear || '2026/2027'), MAX_LENGTHS.ACADEMIC_YEAR),
      semester: raw.semester === 'Genap' ? 'Genap' : 'Ganjil',
      principalName: clampStr(String(raw.principalName || ''), MAX_LENGTHS.DISPLAY_NAME),
      principalNip: clampStr(String(raw.principalNip || ''), MAX_LENGTHS.NIP),
      weightFormatif: sumOk ? wF : 20,
      weightLatihan: sumOk ? wL : 15,
      weightUH: sumOk ? wU : 25,
      weightSTS: sumOk ? wSTS : 20,
      weightSAS: sumOk ? wSAS : 20,
      periods: Array.isArray(raw.periods) ? raw.periods.slice(0, MAX_LENGTHS.PERIOD_SLOTS) : [],
      governmentName: clampStr(String(raw.governmentName || ''), 160),
      departmentName: clampStr(String(raw.departmentName || ''), 160),
      npsn: clampStr(String(raw.npsn || ''), 32),
      nss: clampStr(String(raw.nss || ''), 32),
      schoolEmail: clampStr(String(raw.schoolEmail || ''), MAX_LENGTHS.EMAIL),
      schoolAddress: clampStr(String(raw.schoolAddress || ''), 300),
      updatedAt: serverTimestamp(),
    });
  }

  const validClassIds = new Set<string>(existingClasses.keys());
  for (const raw of cols.classes || []) {
    const id = String(raw.id || '');
    if (!id) continue;
    validClassIds.add(id);
    const prev = existingClasses.get(id);
    const payload: Record<string, unknown> = {
      id,
      schoolId: SCHOOL_ID,
      name: clampStr(String(raw.name || ''), MAX_LENGTHS.CLASS_NAME),
      grade: raw.grade === 7 || raw.grade === 8 || raw.grade === 9 ? raw.grade : 7,
      homeroomTeacherName: clampStr(String(raw.homeroomTeacherName || ''), MAX_LENGTHS.DISPLAY_NAME),
      academicYear: clampStr(String(raw.academicYear || '2026/2027'), MAX_LENGTHS.ACADEMIC_YEAR),
      updatedAt: serverTimestamp(),
    };
    if (prev) {
      stage1.update(doc(db, 'classes', id), payload);
    } else {
      stage1.set(doc(db, 'classes', id), { ...payload, createdAt: serverTimestamp() });
    }
    await stage1.flushIfNeeded();
  }

  const validSubjectIds = new Set<string>(existingSubjects.keys());
  for (const raw of cols.subjects || []) {
    const id = String(raw.id || '');
    if (!id) continue;
    validSubjectIds.add(id);
    const prev = existingSubjects.get(id);
    const payload: Record<string, unknown> = {
      id,
      schoolId: SCHOOL_ID,
      code: clampStr(String(raw.code || 'MP').toUpperCase(), MAX_LENGTHS.SUBJECT_CODE),
      name: clampStr(String(raw.name || 'Mata Pelajaran'), MAX_LENGTHS.SUBJECT_NAME),
      kkm: clampScore(Number(raw.kkm ?? 75)),
      hoursPerWeek: Math.max(1, Math.min(20, Number(raw.hoursPerWeek ?? 2))),
      updatedAt: serverTimestamp(),
    };
    if (prev) {
      stage1.update(doc(db, 'subjects', id), payload);
    } else {
      stage1.set(doc(db, 'subjects', id), { ...payload, createdAt: serverTimestamp() });
    }
    await stage1.flushIfNeeded();
  }

  const validTeacherIds = new Set<string>(existingTeachers.keys());
  for (const raw of cols.teachers || []) {
    const id = String(raw.id || '');
    if (!id) continue;
    validTeacherIds.add(id);
    const prev = existingTeachers.get(id);
    const payload: Record<string, unknown> = {
      id,
      schoolId: SCHOOL_ID,
      name: clampStr(String(raw.name || 'Guru SMP'), MAX_LENGTHS.DISPLAY_NAME),
      nip: clampStr(String(raw.nip || '').replace(/[^0-9\-\s]/g, ''), MAX_LENGTHS.NIP),
      role: raw.role === 'admin' ? 'admin' : 'guru',
      subjectIds: Array.isArray(raw.subjectIds)
        ? raw.subjectIds.slice(0, MAX_LENGTHS.TEACHER_SUBJECTS)
        : [],
      status: raw.status === 'nonaktif' ? 'nonaktif' : 'aktif',
      uid: prev ? String(prev.uid || '') : '',
      updatedAt: serverTimestamp(),
    };
    if (prev) {
      stage1.update(doc(db, 'teachers', id), payload);
    } else {
      stage1.set(doc(db, 'teachers', id), { ...payload, createdAt: serverTimestamp() });
    }
    await stage1.flushIfNeeded();
  }

  for (const raw of cols.academicEvents || []) {
    const id = String(raw.id || '');
    if (!id) continue;
    const prev = existingEvents.get(id);
    const cat =
      raw.category === 'efektif' ||
      raw.category === 'ujian' ||
      raw.category === 'libur' ||
      raw.category === 'kegiatan'
        ? raw.category
        : 'kegiatan';
    const payload: Record<string, unknown> = {
      id,
      schoolId: SCHOOL_ID,
      title: clampStr(String(raw.title || 'Kegiatan'), MAX_LENGTHS.EVENT_TITLE),
      date: String(raw.date || ''),
      endDate: String(raw.endDate || raw.date || ''),
      category: cat,
      description: clampStr(String(raw.description || ''), MAX_LENGTHS.EVENT_DESC),
      updatedAt: serverTimestamp(),
    };
    if (prev) {
      stage1.update(doc(db, 'academicEvents', id), payload);
    } else {
      stage1.set(doc(db, 'academicEvents', id), { ...payload, createdAt: serverTimestamp() });
    }
    await stage1.flushIfNeeded();
  }

  await stage1.flush();

  // Stage 2: Dependent master collections (teacherBindings, students, schedules, curriculumItems)
  const stage2 = new BatchQueue();

  for (const raw of cols.teacherBindings || []) {
    const id = String(raw.id || '');
    const teacherId = String(raw.teacherId || '');
    if (!id || !validTeacherIds.has(teacherId)) continue;
    const prev = existingBindings.get(id);
    const payload: Record<string, unknown> = {
      id,
      email: clampStr(String(raw.email || '').toLowerCase(), MAX_LENGTHS.EMAIL),
      teacherId,
      role: raw.role === 'admin' ? 'admin' : 'guru',
      updatedAt: serverTimestamp(),
    };
    if (prev) {
      stage2.update(doc(db, 'teacherBindings', id), payload);
    } else {
      stage2.set(doc(db, 'teacherBindings', id), { ...payload, createdAt: serverTimestamp() });
    }
    await stage2.flushIfNeeded();
  }

  const validStudentIds = new Set<string>(existingStudents.keys());
  let restoredStudentsCount = 0;
  for (const raw of cols.students || []) {
    const id = String(raw.id || '');
    const classId = String(raw.classId || '');
    if (!id || !validClassIds.has(classId)) continue;
    validStudentIds.add(id);
    restoredStudentsCount += 1;
    const prev = existingStudents.get(id);
    const payload: Record<string, unknown> = {
      id,
      schoolId: SCHOOL_ID,
      nis: clampStr(String(raw.nis || ''), MAX_LENGTHS.NIS),
      nisn: clampStr(String(raw.nisn || ''), MAX_LENGTHS.NIS),
      name: clampStr(String(raw.name || ''), MAX_LENGTHS.DISPLAY_NAME),
      gender: raw.gender === 'P' ? 'P' : 'L',
      classId,
      className: clampStr(String(raw.className || ''), MAX_LENGTHS.CLASS_NAME),
      status:
        raw.status === 'pindah' || raw.status === 'nonaktif' ? raw.status : 'aktif',
      updatedAt: serverTimestamp(),
    };
    if (prev) {
      stage2.update(doc(db, 'students', id), payload);
    } else {
      stage2.set(doc(db, 'students', id), { ...payload, createdAt: serverTimestamp() });
    }
    await stage2.flushIfNeeded();
  }

  let restoredSchedulesCount = 0;
  for (const raw of cols.schedules || []) {
    const id = String(raw.id || '');
    const classId = String(raw.classId || '');
    const subjectId = String(raw.subjectId || '');
    const teacherId = String(raw.teacherId || '');
    if (
      !id ||
      !validClassIds.has(classId) ||
      !validSubjectIds.has(subjectId) ||
      !validTeacherIds.has(teacherId)
    ) {
      continue;
    }
    restoredSchedulesCount += 1;
    const prev = existingSchedules.get(id);
    const payload: Record<string, unknown> = {
      id,
      schoolId: SCHOOL_ID,
      teacherId,
      teacherName: clampStr(String(raw.teacherName || ''), MAX_LENGTHS.DISPLAY_NAME),
      day: String(raw.day || 'Senin'),
      periodSlot: Math.max(1, Math.min(12, Math.round(Number(raw.periodSlot ?? 1)))),
      timeRange: clampStr(String(raw.timeRange || '07:00 - 07:40'), MAX_LENGTHS.TIME_RANGE),
      subjectId,
      subjectName: clampStr(String(raw.subjectName || ''), MAX_LENGTHS.SUBJECT_NAME),
      classId,
      className: clampStr(String(raw.className || ''), MAX_LENGTHS.CLASS_NAME),
      room: clampStr(String(raw.room || ''), MAX_LENGTHS.ROOM),
      updatedAt: serverTimestamp(),
    };
    if (prev) {
      stage2.update(doc(db, 'schedules', id), payload);
    } else {
      stage2.set(doc(db, 'schedules', id), { ...payload, createdAt: serverTimestamp() });
    }
    await stage2.flushIfNeeded();
  }

  let restoredCurrItemsCount = 0;
  for (const raw of cols.curriculumItems || []) {
    const id = String(raw.id || '');
    const subjectId = String(raw.subjectId || '');
    if (!id || !validSubjectIds.has(subjectId)) continue;
    restoredCurrItemsCount += 1;
    const prev = existingCurrItems.get(id);
    const payload: Record<string, unknown> = {
      id,
      schoolId: SCHOOL_ID,
      subjectId,
      grade: raw.grade === 7 || raw.grade === 8 || raw.grade === 9 ? raw.grade : 7,
      level:
        raw.level === 'bab' || raw.level === 'sub_bab' || raw.level === 'sub_sub_bab'
          ? raw.level
          : 'bab',
      parentId: String(raw.parentId || ''),
      code: clampStr(String(raw.code || ''), MAX_LENGTHS.CURRICULUM_CODE),
      title: clampStr(String(raw.title || ''), MAX_LENGTHS.CURRICULUM_TITLE),
      order: Math.max(0, Math.min(999, Math.round(Number(raw.order ?? 0)))),
      createdByUid: prev ? String(prev.createdByUid || currentUid) : currentUid,
      updatedAt: serverTimestamp(),
    };
    if (prev) {
      stage2.update(doc(db, 'curriculumItems', id), payload);
    } else {
      stage2.set(doc(db, 'curriculumItems', id), { ...payload, createdAt: serverTimestamp() });
    }
    await stage2.flushIfNeeded();
  }

  await stage2.flush();

  // Stage 3: Progress, Journals, StudentGrades
  const stage3 = new BatchQueue();

  let restoredCurrProgCount = 0;
  for (const raw of cols.curriculumProgress || []) {
    const id = String(raw.id || '');
    const classId = String(raw.classId || '');
    const subjectId = String(raw.subjectId || '');
    if (!id || !validClassIds.has(classId) || !validSubjectIds.has(subjectId)) continue;
    restoredCurrProgCount += 1;
    const prev = existingCurrProg.get(id);
    const payload: Record<string, unknown> = {
      id,
      schoolId: SCHOOL_ID,
      classId,
      subjectId,
      itemId: String(raw.itemId || ''),
      completed: Boolean(raw.completed),
      completedDate: String(raw.completedDate || '').slice(0, 10),
      notes: clampStr(String(raw.notes || ''), MAX_LENGTHS.NOTE),
      teacherId: String(raw.teacherId || ''),
      updatedByUid: currentUid,
      updatedAt: serverTimestamp(),
    };
    if (prev) {
      stage3.update(doc(db, 'curriculumProgress', id), payload);
    } else {
      stage3.set(doc(db, 'curriculumProgress', id), { ...payload, createdAt: serverTimestamp() });
    }
    await stage3.flushIfNeeded();
  }

  let restoredJournalsCount = 0;
  for (const raw of cols.journals || []) {
    const id = String(raw.id || '');
    const classId = String(raw.classId || '');
    const subjectId = String(raw.subjectId || '');
    if (!id || !validClassIds.has(classId) || !validSubjectIds.has(subjectId)) continue;
    restoredJournalsCount += 1;
    const prev = existingJournals.get(id);
    const normCount = (v: unknown) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(-1, Math.min(100, Math.round(n))) : -1;
    };
    const payload: Record<string, unknown> = {
      id,
      schoolId: SCHOOL_ID,
      date: String(raw.date || ''),
      day: String(raw.day || 'Senin'),
      periodSlot: Math.max(1, Math.min(12, Math.round(Number(raw.periodSlot ?? 1)))),
      classId,
      className: clampStr(String(raw.className || ''), MAX_LENGTHS.CLASS_NAME),
      subjectId,
      subjectName: clampStr(String(raw.subjectName || ''), MAX_LENGTHS.SUBJECT_NAME),
      teacherId: String(raw.teacherId || ''),
      teacherName: clampStr(String(raw.teacherName || ''), MAX_LENGTHS.DISPLAY_NAME),
      authorUid: prev ? String(prev.authorUid || currentUid) : currentUid,
      curriculumItemId: String(raw.curriculumItemId || ''),
      topic: clampStr(String(raw.topic || ''), MAX_LENGTHS.TOPIC),
      reflection: clampStr(String(raw.reflection || ''), MAX_LENGTHS.REFLECTION),
      status:
        raw.status === 'penugasan' || raw.status === 'ditunda' ? raw.status : 'terlaksana',
      periodLabel: clampStr(String(raw.periodLabel || ''), 16),
      presentCount: normCount(raw.presentCount),
      sickCount: normCount(raw.sickCount),
      permitCount: normCount(raw.permitCount),
      absentCount: normCount(raw.absentCount),
      updatedAt: serverTimestamp(),
    };
    if (prev) {
      stage3.update(doc(db, 'journals', id), payload);
    } else {
      stage3.set(doc(db, 'journals', id), { ...payload, createdAt: serverTimestamp() });
    }
    await stage3.flushIfNeeded();
  }

  let restoredGradesCount = 0;
  for (const raw of cols.studentGrades || []) {
    const id = String(raw.id || '');
    const classId = String(raw.classId || '');
    const subjectId = String(raw.subjectId || '');
    const studentId = String(raw.studentId || '');
    if (
      !id ||
      !validClassIds.has(classId) ||
      !validSubjectIds.has(subjectId) ||
      !validStudentIds.has(studentId)
    ) {
      continue;
    }
    restoredGradesCount += 1;
    const prev = existingGrades.get(id);
    const payload: Record<string, unknown> = {
      id,
      schoolId: SCHOOL_ID,
      classId,
      className: clampStr(String(raw.className || ''), MAX_LENGTHS.CLASS_NAME),
      subjectId,
      subjectName: clampStr(String(raw.subjectName || ''), MAX_LENGTHS.SUBJECT_NAME),
      studentId,
      studentName: clampStr(String(raw.studentName || ''), MAX_LENGTHS.DISPLAY_NAME),
      nis: clampStr(String(raw.nis || ''), MAX_LENGTHS.NIS),
      teacherId: String(raw.teacherId || ''),
      authorUid: prev ? String(prev.authorUid || currentUid) : currentUid,
      latihanScores: Array.isArray(raw.latihanScores)
        ? raw.latihanScores.slice(0, MAX_LENGTHS.SCORE_LIST_ITEMS).map((s) => clampScore(Number(s)))
        : [],
      uhScores: Array.isArray(raw.uhScores)
        ? raw.uhScores.slice(0, MAX_LENGTHS.SCORE_LIST_ITEMS).map((s) => clampScore(Number(s)))
        : [],
      formatifScore: clampScore(Number(raw.formatifScore ?? 0)),
      stsScore: clampScore(Number(raw.stsScore ?? 0)),
      sasScore: clampScore(Number(raw.sasScore ?? 0)),
      finalScore: clampScore(Number(raw.finalScore ?? 0)),
      notes: clampStr(String(raw.notes || ''), MAX_LENGTHS.NOTE),
      updatedAt: serverTimestamp(),
    };
    if (prev) {
      stage3.update(doc(db, 'studentGrades', id), payload);
    } else {
      stage3.set(doc(db, 'studentGrades', id), { ...payload, createdAt: serverTimestamp() });
    }
    await stage3.flushIfNeeded();
  }

  await stage3.flush();

  // Stage 4: Attendance records + atomic entries
  const stage4 = new BatchQueue();
  let restoredAttCount = 0;

  for (const item of cols.attendanceRecords || []) {
    const rec = item.record;
    const entries = item.entries || [];
    const id = String(rec?.id || '');
    const classId = String(rec?.classId || '');
    const subjectId = String(rec?.subjectId || '');
    if (!id || !validClassIds.has(classId) || !validSubjectIds.has(subjectId)) continue;
    restoredAttCount += 1;
    const prev = existingAtt.get(id);
    const authorUid = prev ? String(prev.authorUid || currentUid) : currentUid;

    const payload: Record<string, unknown> = {
      id,
      schoolId: SCHOOL_ID,
      date: String(rec.date || ''),
      classId,
      className: clampStr(String(rec.className || ''), MAX_LENGTHS.CLASS_NAME),
      subjectId,
      subjectName: clampStr(String(rec.subjectName || ''), MAX_LENGTHS.SUBJECT_NAME),
      periodSlot: Math.max(1, Math.min(12, Math.round(Number(rec.periodSlot ?? 1)))),
      teacherId: String(rec.teacherId || ''),
      teacherName: clampStr(String(rec.teacherName || ''), MAX_LENGTHS.DISPLAY_NAME),
      authorUid,
      totalPresent: Math.max(0, Math.min(100, Math.round(Number(rec.totalPresent ?? 0)))),
      totalSick: Math.max(0, Math.min(100, Math.round(Number(rec.totalSick ?? 0)))),
      totalPermit: Math.max(0, Math.min(100, Math.round(Number(rec.totalPermit ?? 0)))),
      totalAbsent: Math.max(0, Math.min(100, Math.round(Number(rec.totalAbsent ?? 0)))),
      totalStudents: Math.max(0, Math.min(100, Math.round(Number(rec.totalStudents ?? entries.length)))),
      updatedAt: serverTimestamp(),
    };

    if (prev) {
      stage4.update(doc(db, 'attendanceRecords', id), payload);
    } else {
      stage4.set(doc(db, 'attendanceRecords', id), { ...payload, createdAt: serverTimestamp() });
    }

    for (const ent of entries) {
      const studentId = String(ent.studentId || '');
      if (!studentId) continue;
      stage4.set(doc(db, 'attendanceRecords', id, 'entries', studentId), {
        studentId,
        studentName: clampStr(String(ent.studentName || ''), MAX_LENGTHS.DISPLAY_NAME),
        nis: clampStr(String(ent.nis || ''), MAX_LENGTHS.NIS),
        status:
          ent.status === 'S' || ent.status === 'I' || ent.status === 'A' ? ent.status : 'H',
        note: clampStr(String(ent.note || ''), MAX_LENGTHS.ATTENDANCE_NOTE),
        authorUid,
        updatedAt: serverTimestamp(),
      });
    }

    await stage4.flushIfNeeded(250);
  }
  await stage4.flush();

  // Stage 5: Formative sessions + atomic entries
  const stage5 = new BatchQueue();
  let restoredFormCount = 0;

  for (const item of cols.formativeSessions || []) {
    const sess = item.session;
    const entries = item.entries || [];
    const id = String(sess?.id || '');
    const classId = String(sess?.classId || '');
    const subjectId = String(sess?.subjectId || '');
    if (!id || !validClassIds.has(classId) || !validSubjectIds.has(subjectId)) continue;
    restoredFormCount += 1;
    const prev = existingForm.get(id);
    const authorUid = prev ? String(prev.authorUid || currentUid) : currentUid;

    const payload: Record<string, unknown> = {
      id,
      schoolId: SCHOOL_ID,
      date: String(sess.date || ''),
      classId,
      className: clampStr(String(sess.className || ''), MAX_LENGTHS.CLASS_NAME),
      subjectId,
      subjectName: clampStr(String(sess.subjectName || ''), MAX_LENGTHS.SUBJECT_NAME),
      topic: clampStr(String(sess.topic || ''), MAX_LENGTHS.FORMATIVE_TOPIC),
      teacherId: String(sess.teacherId || ''),
      authorUid,
      averageScore: clampScore(Number(sess.averageScore ?? 0)),
      participantCount: Math.max(0, Math.min(100, Math.round(Number(sess.participantCount ?? entries.length)))),
      updatedAt: serverTimestamp(),
    };

    if (prev) {
      stage5.update(doc(db, 'formativeSessions', id), payload);
    } else {
      stage5.set(doc(db, 'formativeSessions', id), { ...payload, createdAt: serverTimestamp() });
    }

    for (const ent of entries) {
      const studentId = String(ent.studentId || '');
      if (!studentId) continue;
      stage5.set(doc(db, 'formativeSessions', id, 'entries', studentId), {
        studentId,
        studentName: clampStr(String(ent.studentName || ''), MAX_LENGTHS.DISPLAY_NAME),
        nis: clampStr(String(ent.nis || ''), MAX_LENGTHS.NIS),
        askQuestion: Boolean(ent.askQuestion),
        answerQuestion: Boolean(ent.answerQuestion),
        expressOpinion: Boolean(ent.expressOpinion),
        groupCollab: Boolean(ent.groupCollab),
        completeTask: Boolean(ent.completeTask),
        score: clampScore(Number(ent.score ?? 0)),
        note: clampStr(String(ent.note || ''), MAX_LENGTHS.NOTE),
        authorUid,
        updatedAt: serverTimestamp(),
      });
    }

    await stage5.flushIfNeeded(250);
  }
  await stage5.flush();

  if (typeof window !== 'undefined' && restoredStudentsCount > 0) {
    window.localStorage.setItem('bk_8b_image_seeded_v1', '1');
    window.localStorage.setItem('bk_8a_image_synced_v1', '1');
    window.localStorage.setItem('bk_8c_image_synced_v1', '1');
    window.localStorage.setItem('bk_9c_image_synced_v1', '1');
    window.localStorage.setItem('bk_9d_image_synced_v1', '1');
  }

  return {
    classes: (cols.classes || []).length,
    students: restoredStudentsCount,
    teachers: (cols.teachers || []).length,
    subjects: (cols.subjects || []).length,
    schedules: restoredSchedulesCount,
    academicEvents: (cols.academicEvents || []).length,
    curriculumItems: restoredCurrItemsCount,
    curriculumProgress: restoredCurrProgCount,
    journals: restoredJournalsCount,
    attendanceRecords: restoredAttCount,
    formativeSessions: restoredFormCount,
    studentGrades: restoredGradesCount,
  };
}
