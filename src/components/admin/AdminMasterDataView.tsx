import { useMemo, useRef, useState } from 'react';
import { Download, Pencil, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useSchoolData } from '@/src/contexts/SchoolDataContext';
import {
  exportFullBackupJson,
  importFullBackupJson,
  type BackupSummaryCounts,
} from '@/src/lib/backupUtils';
import { makeId, normalizeTeacherName, todayIsoDate } from '@/src/lib/validation';
import type { AcademicEventCategory, Gender, SchoolClass, Student } from '@/src/types';

type MasterTab = 'classes' | 'students' | 'calendar' | 'backup';

export function AdminMasterDataView() {
  const { firebaseUser } = useAuth();
  const {
    classes,
    students,
    academicEvents,
    settings,
    saveClass,
    deleteClass,
    saveStudent,
    deleteStudent,
    saveAcademicEvent,
    deleteAcademicEvent,
  } = useSchoolData();

  const [tab, setTab] = useState<MasterTab>('classes');

  // Class form
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [clsName, setClsName] = useState('');
  const [clsGrade, setClsGrade] = useState<7 | 8 | 9>(7);
  const [clsHomeroom, setClsHomeroom] = useState('');

  // Student form
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [stdClassFilter, setStdClassFilter] = useState(classes[0]?.id || 'all');
  const [stdNis, setStdNis] = useState('');
  const [stdNisn, setStdNisn] = useState('');
  const [stdName, setStdName] = useState('');
  const [stdGender, setStdGender] = useState<Gender>('L');
  const [stdClassId, setStdClassId] = useState(classes[0]?.id || '');

  // Calendar form
  const [evtTitle, setEvtTitle] = useState('');
  const [evtDate, setEvtDate] = useState(todayIsoDate());
  const [evtEndDate, setEvtEndDate] = useState(todayIsoDate());
  const [evtCategory, setEvtCategory] = useState<AcademicEventCategory>('kegiatan');
  const [evtDesc, setEvtDesc] = useState('');

  // Backup & Restore state
  const backupFileRef = useRef<HTMLInputElement | null>(null);
  const [backingUp, setBackingUp] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [backupMessage, setBackupMessage] = useState<{
    type: 'success' | 'error';
    text: string;
    counts?: BackupSummaryCounts;
  } | null>(null);

  const sortedClasses = useMemo(
    () => [...classes].sort((a, b) => a.name.localeCompare(b.name)),
    [classes]
  );

  const filteredStudents = useMemo(
    () =>
      [...students]
        .filter((s) => stdClassFilter === 'all' || s.classId === stdClassFilter)
        .sort((a, b) => a.className.localeCompare(b.className) || a.name.localeCompare(b.name)),
    [students, stdClassFilter]
  );

  const sortedEvents = useMemo(
    () => [...academicEvents].sort((a, b) => a.date.localeCompare(b.date)),
    [academicEvents]
  );

  const resetClassForm = () => {
    setEditingClassId(null);
    setClsName('');
    setClsGrade(7);
    setClsHomeroom('');
  };

  const startEditClass = (cls: SchoolClass) => {
    setEditingClassId(cls.id);
    setClsName(cls.name);
    setClsGrade(cls.grade);
    setClsHomeroom(cls.homeroomTeacherName || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clsName.trim()) return;
    const editingClass = editingClassId
      ? classes.find((c) => c.id === editingClassId)
      : undefined;
    await saveClass({
      id: editingClassId || makeId('cls'),
      name: clsName.trim(),
      grade: clsGrade,
      homeroomTeacherName: clsHomeroom.trim(),
      academicYear: editingClass?.academicYear || settings.academicYear,
    });
    resetClassForm();
  };

  const resetStudentForm = () => {
    setEditingStudentId(null);
    setStdNis('');
    setStdNisn('');
    setStdName('');
    setStdGender('L');
  };

  const startEditStudent = (st: Student) => {
    setEditingStudentId(st.id);
    setStdClassId(st.classId);
    setStdNis(st.nis);
    setStdNisn(st.nisn || '');
    setStdName(st.name);
    setStdGender(st.gender);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetClassId = stdClassId || sortedClasses[0]?.id;
    const targetCls = classes.find((c) => c.id === targetClassId);
    if (!targetCls || !stdNis.trim() || !stdName.trim()) return;
    await saveStudent({
      id: editingStudentId || makeId('std'),
      nis: stdNis.trim(),
      nisn: stdNisn.trim(),
      name: stdName.trim(),
      gender: stdGender,
      classId: targetCls.id,
      className: targetCls.name,
      status: 'aktif',
    });
    resetStudentForm();
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evtTitle.trim()) return;
    await saveAcademicEvent({
      id: makeId('evt'),
      title: evtTitle.trim(),
      date: evtDate,
      endDate: evtEndDate || evtDate,
      category: evtCategory,
      description: evtDesc.trim(),
    });
    setEvtTitle('');
    setEvtDesc('');
  };

  const formatBackupError = (err: unknown, fallback: string) => {
    const raw = err instanceof Error ? err.message : fallback;
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.error) {
        const who = parsed?.authInfo?.email ? ` (akun: ${parsed.authInfo.email})` : '';
        return `Operasi database (${parsed.operationType} pada ${parsed.path})${who} ditolak: ${parsed.error}`;
      }
    } catch {
      // Not JSON
    }
    return raw;
  };

  const handleExportBackup = async () => {
    setBackingUp(true);
    setBackupMessage(null);
    try {
      const counts = await exportFullBackupJson();
      setBackupMessage({
        type: 'success',
        text: 'File cadangan (.json) berhasil diunduh. Simpan file ini untuk dipulihkan di akun Google baru.',
        counts,
      });
    } catch (err) {
      setBackupMessage({
        type: 'error',
        text: formatBackupError(err, 'Gagal mengekspor cadangan data.'),
      });
    } finally {
      setBackingUp(false);
    }
  };

  const handleRestoreFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    setRestoring(true);
    setBackupMessage(null);
    try {
      const text = await file.text();
      const counts = await importFullBackupJson(text, firebaseUser.uid);
      setBackupMessage({
        type: 'success',
        text: 'Seluruh data dari file cadangan berhasil dipulihkan ke database.',
        counts,
      });
    } catch (err) {
      setBackupMessage({
        type: 'error',
        text: formatBackupError(err, 'Gagal memulihkan file cadangan.'),
      });
    } finally {
      setRestoring(false);
      if (backupFileRef.current) backupFileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Manajemen Data Master</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Kelola data induk kelas (rombel), daftar siswa per kelas, kalender akademik, serta cadangan &amp; migrasi data.
        </p>
      </div>

      {/* Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
        {(
          [
            { id: 'classes', label: `Data Kelas (${classes.length})` },
            { id: 'students', label: `Daftar Siswa (${students.length})` },
            { id: 'calendar', label: `Kalender Akademik (${academicEvents.length})` },
            { id: 'backup', label: 'Backup & Migrasi Data' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: CLASSES */}
      {tab === 'classes' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => void handleAddClass(e)}
            className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
          >
            {editingClassId && (
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-xs font-semibold text-teal-800">
                  Mode Edit Data Kelas
                </span>
                <button
                  type="button"
                  onClick={resetClassForm}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  Batal
                </button>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Kelas *
                </label>
                <input
                  type="text"
                  required
                  maxLength={20}
                  value={clsName}
                  onChange={(e) => setClsName(e.target.value)}
                  placeholder="Contoh: 7D"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tingkat
                </label>
                <select
                  value={clsGrade}
                  onChange={(e) => setClsGrade(Number(e.target.value) as 7 | 8 | 9)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value={7}>Kelas 7</option>
                  <option value={8}>Kelas 8</option>
                  <option value={9}>Kelas 9</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Wali Kelas
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={clsHomeroom}
                  onChange={(e) => setClsHomeroom(e.target.value)}
                  placeholder="Nama wali kelas..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md cursor-pointer"
              >
                {editingClassId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {editingClassId ? 'Simpan Kelas' : 'Tambah Kelas'}
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 px-4">Tingkat</th>
                  <th className="py-3 px-4">Wali Kelas</th>
                  <th className="py-3 px-4">Tahun Ajaran</th>
                  <th className="py-3 px-4 text-right">Jumlah Siswa</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {sortedClasses.map((c) => {
                  const count = students.filter((s) => s.classId === c.id).length;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900 text-sm">
                        Kelas {c.name}
                      </td>
                      <td className="py-3 px-4 text-slate-600">Tingkat {c.grade}</td>
                      <td className="py-3 px-4 text-slate-700">
                        {normalizeTeacherName(c.homeroomTeacherName || '') || '-'}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                        {c.academicYear}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {count}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => startEditClass(c)}
                          title="Edit kelas"
                          className="p-1.5 text-slate-400 hover:text-teal-700 cursor-pointer mr-1"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteClass(c.id)}
                          title="Hapus kelas"
                          className="p-1.5 text-slate-400 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: STUDENTS */}
      {tab === 'students' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => void handleAddStudent(e)}
            className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
          >
            {editingStudentId && (
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-xs font-semibold text-teal-800">
                  Mode Edit Data Siswa
                </span>
                <button
                  type="button"
                  onClick={resetStudentForm}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  Batal
                </button>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-6 gap-4 items-end">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Kelas *
                </label>
                <select
                  value={stdClassId || sortedClasses[0]?.id || ''}
                  onChange={(e) => setStdClassId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  {sortedClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      Kelas {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  NIS *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={30}
                  value={stdNis}
                  onChange={(e) => setStdNis(e.target.value)}
                  placeholder="2190"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  NISN
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={stdNisn}
                  onChange={(e) => setStdNisn(e.target.value)}
                  placeholder="0117578506"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Lengkap Siswa *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={stdName}
                  onChange={(e) => setStdName(e.target.value)}
                  placeholder="Nama lengkap siswa..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={stdGender}
                  onChange={(e) => setStdGender(e.target.value as Gender)}
                  className="px-2.5 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="L">L</option>
                  <option value="P">P</option>
                </select>
                <button
                  type="submit"
                  disabled={sortedClasses.length === 0}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md cursor-pointer"
                >
                  {editingStudentId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  {editingStudentId ? 'Simpan' : 'Tambah'}
                </button>
              </div>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-6 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Daftar Siswa ({filteredStudents.length})
              </h2>
              <select
                value={stdClassFilter}
                onChange={(e) => setStdClassFilter(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value="all">Semua Kelas</option>
                {sortedClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    Kelas {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                    <th className="py-2.5 px-4">NIS</th>
                    <th className="py-2.5 px-4">NISN</th>
                    <th className="py-2.5 px-4">Nama Lengkap</th>
                    <th className="py-2.5 px-4">L/P</th>
                    <th className="py-2.5 px-4">Kelas</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredStudents.map((st) => (
                    <tr key={st.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600">
                        {st.nis}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600">
                        {st.nisn || '-'}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900 text-sm">
                        {st.name}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{st.gender}</td>
                      <td className="py-2.5 px-4 text-slate-800 font-medium">
                        Kelas {st.className}
                      </td>
                      <td className="py-2.5 px-4 text-emerald-700 font-medium">
                        {st.status}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => startEditStudent(st)}
                          title="Edit siswa"
                          className="p-1 text-slate-400 hover:text-teal-700 cursor-pointer mr-1"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteStudent(st.id)}
                          title="Hapus siswa"
                          className="p-1 text-slate-400 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ACADEMIC CALENDAR */}
      {tab === 'calendar' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => void handleAddEvent(e)}
            className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Agenda / Kegiatan *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={160}
                  value={evtTitle}
                  onChange={(e) => setEvtTitle(e.target.value)}
                  placeholder="Contoh: Sumatif Tengah Semester Ganjil"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tanggal Mulai
                </label>
                <input
                  type="date"
                  required
                  value={evtDate}
                  onChange={(e) => setEvtDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Kategori
                </label>
                <select
                  value={evtCategory}
                  onChange={(e) => setEvtCategory(e.target.value as AcademicEventCategory)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="efektif">Hari Efektif</option>
                  <option value="ujian">Jadwal Ujian (STS/SAS)</option>
                  <option value="libur">Hari Libur</option>
                  <option value="kegiatan">Kegiatan Sekolah</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tanggal Selesai
                </label>
                <input
                  type="date"
                  value={evtEndDate}
                  onChange={(e) => setEvtEndDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Keterangan
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={evtDesc}
                  onChange={(e) => setEvtDesc(e.target.value)}
                  placeholder="Catatan pelaksanaan..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Simpan Agenda
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {sortedEvents.map((ev) => (
              <div
                key={ev.id}
                className="px-6 py-4 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-mono tabular-nums text-slate-500">
                    {ev.date}
                    {ev.endDate && ev.endDate !== ev.date ? ` s.d. ${ev.endDate}` : ''} ·{' '}
                    <span className="capitalize font-sans font-medium text-teal-800">
                      {ev.category}
                    </span>
                  </p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">
                    {ev.title}
                  </p>
                  {ev.description && (
                    <p className="text-xs text-slate-600 mt-0.5">{ev.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void deleteAcademicEvent(ev.id)}
                  className="p-1.5 text-slate-400 hover:text-red-700 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: BACKUP & MIGRATION */}
      {tab === 'backup' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Export Backup */}
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  1. Ekspor Cadangan Data Lengkap (.json)
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Unduh seluruh data sekolah dalam satu file: pengaturan sekolah, kelas, seluruh siswa (NIS/NISN), guru, mapel, jadwal mengajar, agenda mengajar, daftar hadir, dan nilai siswa.
                </p>
              </div>
              <button
                type="button"
                disabled={backingUp || restoring}
                onClick={() => void handleExportBackup()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-md transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {backingUp ? 'Menyiapkan Backup...' : 'Unduh Backup Lengkap (.json)'}
              </button>
            </div>

            {/* Restore Backup */}
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  2. Pulihkan Data di Akun Google Baru
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Setelah project dibuka/di-Remix pada akun Gmail baru dan login sebagai Admin, unggah file <span className="font-mono">.json</span> hasil backup untuk memulihkan semua data.
                </p>
              </div>
              <input
                ref={backupFileRef}
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleRestoreFileChange(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={restoring || backingUp}
                onClick={() => backupFileRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-300 disabled:opacity-50 rounded-md transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                {restoring ? 'Memulihkan Data...' : 'Unggah & Pulihkan File Backup (.json)'}
              </button>
            </div>
          </div>

          {backupMessage && (
            <div
              className={`p-4 border rounded-lg text-xs space-y-2 ${
                backupMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              <p className="font-semibold">{backupMessage.text}</p>
              {backupMessage.counts && (
                <p className="text-emerald-800 tabular-nums">
                  Ringkasan: {backupMessage.counts.classes} kelas · {backupMessage.counts.students} siswa · {backupMessage.counts.teachers} guru · {backupMessage.counts.subjects} mapel · {backupMessage.counts.schedules} jadwal · {backupMessage.counts.journals} agenda mengajar · {backupMessage.counts.attendanceRecords} sesi absensi · {backupMessage.counts.studentGrades} data nilai.
                </p>
              )}
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-2.5 text-xs text-slate-700 leading-relaxed">
            <h3 className="text-sm font-semibold text-slate-900">
              Langkah Memindahkan Project ke Akun Gmail Lain:
            </h3>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>
                Klik <strong>Unduh Backup Lengkap (.json)</strong> pada panel di atas untuk menyimpan seluruh data yang sudah diisikan.
              </li>
              <li>
                Buka project ini di Google AI Studio menggunakan akun <strong>Gmail</strong> baru Anda lalu klik <strong>Remix</strong> untuk membuat salinan project di akun Gmail tersebut (atau aktifkan Firebase pada salinan baru bila diminta).
              </li>
              <li>
                Buka aplikasi salinan baru tersebut dan login dengan akun <strong>Gmail</strong> baru Anda (akun pertama yang masuk pada database baru otomatis menjadi <strong>Admin</strong>).
              </li>
              <li>
                Masuk ke menu <strong>Data Master → Backup &amp; Migrasi Data</strong>, lalu klik <strong>Unggah &amp; Pulihkan File Backup (.json)</strong> dan pilih file backup tadi.
              </li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
