import { useEffect, useState } from 'react';
import { Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { useSchoolData } from '@/src/contexts/SchoolDataContext';
import { getSubjectKkmForGrade, makeId, normalizeClassLabel, normalizeRoomLabel, normalizeTeacherName } from '@/src/lib/validation';
import type { DayName, PeriodSlot, Schedule, Subject } from '@/src/types';

type CurriculumTab = 'subjects_weights' | 'periods' | 'schedules';

export function AdminCurriculumSettingsView() {
  const {
    settings,
    subjects,
    teachers,
    classes,
    schedules,
    saveSettings,
    saveSubject,
    saveAllSubjectsKkmByGrade,
    deleteSubject,
    saveSchedule,
    deleteSchedule,
  } = useSchoolData();

  const [tab, setTab] = useState<CurriculumTab>('subjects_weights');

  // School & Weights state
  const [schoolName, setSchoolName] = useState(settings.schoolName);
  const [governmentName, setGovernmentName] = useState(settings.governmentName || '');
  const [departmentName, setDepartmentName] = useState(settings.departmentName || '');
  const [npsn, setNpsn] = useState(settings.npsn || '');
  const [nss, setNss] = useState(settings.nss || '');
  const [schoolEmail, setSchoolEmail] = useState(settings.schoolEmail || '');
  const [schoolAddress, setSchoolAddress] = useState(settings.schoolAddress || '');
  const [academicYear, setAcademicYear] = useState(settings.academicYear);
  const [semester, setSemester] = useState<'Ganjil' | 'Genap'>(settings.semester);
  const [principalName, setPrincipalName] = useState(settings.principalName);
  const [principalNip, setPrincipalNip] = useState(settings.principalNip);
  const [wFormatif, setWFormatif] = useState(settings.weightFormatif);
  const [wLatihan, setWLatihan] = useState(settings.weightLatihan);
  const [wUH, setWUH] = useState(settings.weightUH);
  const [wSTS, setWSTS] = useState(settings.weightSTS);
  const [wSAS, setWSAS] = useState(settings.weightSAS);
  const [periods, setPeriods] = useState<PeriodSlot[]>(settings.periods);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);

  // Subject form
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [subCode, setSubCode] = useState('');
  const [subName, setSubName] = useState('');
  const [subKkm7, setSubKkm7] = useState(75);
  const [subKkm8, setSubKkm8] = useState(75);
  const [subKkm9, setSubKkm9] = useState(75);
  const [subHours, setSubHours] = useState(4);

  // Bulk grade KKM helper
  const [bulkKkm7, setBulkKkm7] = useState(() =>
    subjects[0] ? getSubjectKkmForGrade(subjects[0], 7) : 72
  );
  const [bulkKkm8, setBulkKkm8] = useState(() =>
    subjects[0] ? getSubjectKkmForGrade(subjects[0], 8) : 73
  );
  const [bulkKkm9, setBulkKkm9] = useState(() =>
    subjects[0] ? getSubjectKkmForGrade(subjects[0], 9) : 75
  );
  const [savingBulkKkm, setSavingBulkKkm] = useState(false);

  // Schedule form
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [schTeacherId, setSchTeacherId] = useState(teachers[0]?.id || '');
  const [schDay, setSchDay] = useState<DayName>('Senin');
  const [schSlot, setSchSlot] = useState(1);
  const [schSubjectId, setSchSubjectId] = useState(subjects[0]?.id || '');
  const [schClassId, setSchClassId] = useState(classes[0]?.id || '');
  const [schRoom, setSchRoom] = useState('');

  useEffect(() => {
    setSchoolName(settings.schoolName);
    setGovernmentName(settings.governmentName || '');
    setDepartmentName(settings.departmentName || '');
    setNpsn(settings.npsn || '');
    setNss(settings.nss || '');
    setSchoolEmail(settings.schoolEmail || '');
    setSchoolAddress(settings.schoolAddress || '');
    setAcademicYear(settings.academicYear);
    setSemester(settings.semester);
    setPrincipalName(settings.principalName);
    setPrincipalNip(settings.principalNip);
    setWFormatif(settings.weightFormatif);
    setWLatihan(settings.weightLatihan);
    setWUH(settings.weightUH);
    setWSTS(settings.weightSTS);
    setWSAS(settings.weightSAS);
    setPeriods(settings.periods);
  }, [settings]);

  useEffect(() => {
    if (!schTeacherId && teachers.length > 0) setSchTeacherId(teachers[0].id);
  }, [teachers, schTeacherId]);

  useEffect(() => {
    if (!schSubjectId && subjects.length > 0) setSchSubjectId(subjects[0].id);
  }, [subjects, schSubjectId]);

  useEffect(() => {
    if (!schClassId && classes.length > 0) setSchClassId(classes[0].id);
  }, [classes, schClassId]);

  const totalWeight = wFormatif + wLatihan + wUH + wSTS + wSAS;

  const handleSaveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (totalWeight !== 100) {
      setSettingsMsg('Total bobot komponen penilaian harus tepat 100%.');
      return;
    }
    setSavingSettings(true);
    setSettingsMsg(null);
    try {
      await saveSettings({
        schoolName,
        governmentName,
        departmentName,
        npsn,
        nss,
        schoolEmail,
        schoolAddress,
        academicYear,
        semester,
        principalName,
        principalNip,
        weightFormatif: wFormatif,
        weightLatihan: wLatihan,
        weightUH: wUH,
        weightSTS: wSTS,
        weightSAS: wSAS,
        periods,
      });
      setSettingsMsg('Pengaturan sekolah, bobot rapor, dan jam pelajaran tersimpan.');
    } finally {
      setSavingSettings(false);
    }
  };

  const startEditSubject = (subj: Subject) => {
    setEditingSubjectId(subj.id);
    setSubCode(subj.code);
    setSubName(subj.name);
    setSubKkm7(getSubjectKkmForGrade(subj, 7));
    setSubKkm8(getSubjectKkmForGrade(subj, 8));
    setSubKkm9(getSubjectKkmForGrade(subj, 9));
    setSubHours(subj.hoursPerWeek);
  };

  const cancelEditSubject = () => {
    setEditingSubjectId(null);
    setSubCode('');
    setSubName('');
    setSubKkm7(75);
    setSubKkm8(75);
    setSubKkm9(75);
    setSubHours(4);
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subCode.trim() || !subName.trim()) return;
    await saveSubject({
      id: editingSubjectId || makeId('subj'),
      code: subCode.trim().toUpperCase(),
      name: subName.trim(),
      kkm: subKkm7,
      kkmGrade7: subKkm7,
      kkmGrade8: subKkm8,
      kkmGrade9: subKkm9,
      hoursPerWeek: subHours,
    });
    setSettingsMsg(
      editingSubjectId
        ? `Mata pelajaran ${subName.trim()} dan KKM/KKTP per tingkat berhasil diperbarui.`
        : `Mata pelajaran ${subName.trim()} berhasil ditambahkan.`
    );
    cancelEditSubject();
  };

  const handleBulkApplyKkm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subjects.length === 0) return;
    setSavingBulkKkm(true);
    setSettingsMsg(null);
    try {
      await saveAllSubjectsKkmByGrade(bulkKkm7, bulkKkm8, bulkKkm9);
      setSettingsMsg(
        `KKM/KKTP serentak (Kelas 7: ${bulkKkm7}, Kelas 8: ${bulkKkm8}, Kelas 9: ${bulkKkm9}) berhasil diterapkan ke seluruh mata pelajaran.`
      );
    } finally {
      setSavingBulkKkm(false);
    }
  };

  const startEditSchedule = (sch: Schedule) => {
    setEditingScheduleId(sch.id);
    setSchTeacherId(sch.teacherId);
    setSchDay(sch.day);
    setSchSlot(sch.periodSlot);
    setSchSubjectId(sch.subjectId);
    setSchClassId(sch.classId);
    setSchRoom(normalizeRoomLabel(sch.room, sch.className));
  };

  const cancelEditSchedule = () => {
    setEditingScheduleId(null);
    setSchRoom('');
  };

  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    const tch = teachers.find((t) => t.id === schTeacherId);
    const subj = subjects.find((s) => s.id === schSubjectId);
    const cls = classes.find((c) => c.id === schClassId);
    const periodObj = periods.find((p) => p.slot === schSlot);
    if (!tch || !subj || !cls) return;

    await saveSchedule({
      id: editingScheduleId || makeId('sch'),
      teacherId: tch.id,
      teacherName: normalizeTeacherName(tch.name) || tch.name,
      day: schDay,
      periodSlot: schSlot,
      timeRange: periodObj
        ? `${periodObj.startTime} - ${periodObj.endTime}`
        : `Jam ${schSlot}`,
      subjectId: subj.id,
      subjectName: subj.name,
      classId: cls.id,
      className: cls.name,
      room: normalizeRoomLabel(schRoom, cls.name) || cls.name,
    });
    setEditingScheduleId(null);
    setSchRoom('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          Pengaturan Struktur Kurikulum &amp; Jadwal
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Atur daftar mata pelajaran, KKM, bobot komponen penilaian rapor, sesi jam pelajaran, dan jadwal guru.
        </p>
      </div>

      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
        {(
          [
            { id: 'subjects_weights', label: 'Mapel & Bobot Rapor' },
            { id: 'periods', label: 'Jam Pelajaran (Sesi)' },
            { id: 'schedules', label: `Jadwal Mengajar (${schedules.length})` },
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

      {settingsMsg && (
        <div
          className={`p-3 border rounded-md text-xs font-medium ${
            totalWeight === 100
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {settingsMsg}
        </div>
      )}

      {/* TAB 1: SUBJECTS & GRADING WEIGHTS */}
      {tab === 'subjects_weights' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => void handleSaveSettings(e)}
            className="bg-white border border-slate-200 rounded-lg p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Identitas Sekolah &amp; Bobot Komponen Rapor
              </h2>
              <span
                className={`text-xs font-mono tabular-nums font-semibold ${
                  totalWeight === 100 ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                Total Bobot: {totalWeight}% (Harus 100%)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Sekolah (Kop Surat)
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tahun Ajaran (YYYY/YYYY)
                </label>
                <input
                  type="text"
                  required
                  pattern="[0-9]{4}/[0-9]{4}"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Semester Aktif
                </label>
                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value as 'Ganjil' | 'Genap')}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Pemerintah Daerah (Kop Baris 1)
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={governmentName}
                  onChange={(e) => setGovernmentName(e.target.value)}
                  placeholder="PEMERINTAH KABUPATEN PRINGSEWU"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Dinas Pendidikan (Kop Baris 2)
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={departmentName}
                  onChange={(e) => setDepartmentName(e.target.value)}
                  placeholder="DINAS PENDIDIKAN DAN KEBUDAYAAN"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  NPSN
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={npsn}
                  onChange={(e) => setNpsn(e.target.value)}
                  placeholder="10810278"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  NSS
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={nss}
                  onChange={(e) => setNss(e.target.value)}
                  placeholder="201120623099"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Email Sekolah
                </label>
                <input
                  type="email"
                  maxLength={200}
                  value={schoolEmail}
                  onChange={(e) => setSchoolEmail(e.target.value)}
                  placeholder="smpnduaambarawa@gmail.com"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Alamat Lengkap Sekolah (Kop Surat)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={schoolAddress}
                  onChange={(e) => setSchoolAddress(e.target.value)}
                  placeholder="Jl Soekarno Hatta No 1 Sumbersari Kresnomulyo Ambarawa Kode Pos 35376"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Kepala Sekolah
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={principalName}
                  onChange={(e) => setPrincipalName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  NIP Kepala Sekolah
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={principalNip}
                  onChange={(e) => setPrincipalNip(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Formatif (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={wFormatif}
                  onChange={(e) => setWFormatif(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Latihan (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={wLatihan}
                  onChange={(e) => setWLatihan(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Ulangan Harian (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={wUH}
                  onChange={(e) => setWUH(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  STS (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={wSTS}
                  onChange={(e) => setWSTS(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  SAS (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={wSAS}
                  onChange={(e) => setWSAS(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingSettings || totalWeight !== 100}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-md cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan Bobot'}
              </button>
            </div>
          </form>

          {/* Bulk KKM per Grade Level */}
          <form
            onSubmit={(e) => void handleBulkApplyKkm(e)}
            className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4"
          >
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Pengaturan KKM/KKTP per Tingkat Kelas
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tetapkan KKM/KKTP untuk Kelas 7, 8, dan 9 ke seluruh mapel sekaligus, atau ubah per mapel pada tabel di bawah.
              </p>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  KKM Kelas 7
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={bulkKkm7}
                  onChange={(e) => setBulkKkm7(Number(e.target.value))}
                  className="w-20 px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  KKM Kelas 8
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={bulkKkm8}
                  onChange={(e) => setBulkKkm8(Number(e.target.value))}
                  className="w-20 px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  KKM Kelas 9
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={bulkKkm9}
                  onChange={(e) => setBulkKkm9(Number(e.target.value))}
                  className="w-20 px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <button
                type="submit"
                disabled={savingBulkKkm || subjects.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-md cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {savingBulkKkm ? 'Menerapkan...' : 'Terapkan ke Semua Mapel'}
              </button>
            </div>
          </form>

          {/* Subjects Master */}
          <form
            onSubmit={(e) => void handleAddSubject(e)}
            className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-8 gap-3 items-end"
          >
            {editingSubjectId && (
              <div className="sm:col-span-2 lg:col-span-8 flex items-center justify-between border-b border-slate-200 pb-2.5 mb-1">
                <span className="text-xs font-semibold text-teal-800">
                  Mode Edit Mata Pelajaran &amp; KKM/KKTP
                </span>
                <button
                  type="button"
                  onClick={cancelEditSubject}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Batal Edit
                </button>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Kode Mapel *
              </label>
              <input
                type="text"
                required
                maxLength={16}
                value={subCode}
                onChange={(e) => setSubCode(e.target.value)}
                placeholder="PKN"
                className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-md"
              />
            </div>
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Nama Mata Pelajaran *
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                placeholder="Pendidikan Pancasila"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                KKM Kls 7
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={subKkm7}
                onChange={(e) => setSubKkm7(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                KKM Kls 8
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={subKkm8}
                onChange={(e) => setSubKkm8(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                KKM Kls 9
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={subKkm9}
                onChange={(e) => setSubKkm9(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                JP/Mg
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={subHours}
                onChange={(e) => setSubHours(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md cursor-pointer"
            >
              {editingSubjectId ? (
                <Save className="w-4 h-4" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              {editingSubjectId ? 'Simpan Mapel' : 'Tambah Mapel'}
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                  <th className="py-3 px-4">Kode</th>
                  <th className="py-3 px-4">Mata Pelajaran</th>
                  <th className="py-3 px-3 text-right">KKM Kls 7</th>
                  <th className="py-3 px-3 text-right">KKM Kls 8</th>
                  <th className="py-3 px-3 text-right">KKM Kls 9</th>
                  <th className="py-3 px-4 text-right">Alokasi JP/Minggu</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {subjects.map((s) => (
                  <tr
                    key={s.id}
                    className={
                      editingSubjectId === s.id
                        ? 'bg-teal-50/60'
                        : 'hover:bg-slate-50/70'
                    }
                  >
                    <td className="py-3 px-4 font-mono font-semibold text-slate-700">
                      {s.code}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 text-sm">
                      {s.name}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {getSubjectKkmForGrade(s, 7)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {getSubjectKkmForGrade(s, 8)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {getSubjectKkmForGrade(s, 9)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {s.hoursPerWeek} JP
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEditSubject(s)}
                          title="Edit mapel & KKM"
                          className="p-1 text-slate-400 hover:text-teal-700 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingSubjectId === s.id) cancelEditSubject();
                            void deleteSubject(s.id);
                          }}
                          title="Hapus mapel"
                          className="p-1 text-slate-400 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: PERIOD SLOTS */}
      {tab === 'periods' && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Pengaturan Jam Pelajaran per Sesi
            </h2>
            <div className="flex items-center gap-2">
              {periods.length < 12 && (
                <button
                  type="button"
                  onClick={() =>
                    setPeriods((prev) => [
                      ...prev,
                      {
                        slot: prev.length + 1,
                        label: `Jam ke-${prev.length + 1}`,
                        startTime: '13:00',
                        endTime: '13:40',
                      },
                    ])
                  }
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                >
                  + Tambah Sesi
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleSaveSettings()}
                disabled={savingSettings}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Simpan Jam Pelajaran
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-200">
            {periods.map((p, idx) => (
              <div
                key={p.slot}
                className="py-3 grid grid-cols-1 sm:grid-cols-4 gap-3 items-center"
              >
                <span className="text-xs font-mono tabular-nums font-semibold text-slate-800">
                  Sesi {p.slot}
                </span>
                <input
                  type="text"
                  value={p.label}
                  onChange={(e) =>
                    setPeriods((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, label: e.target.value } : item
                      )
                    )
                  }
                  className="px-3 py-1.5 text-sm border border-slate-300 rounded-md"
                />
                <input
                  type="time"
                  value={p.startTime}
                  onChange={(e) =>
                    setPeriods((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, startTime: e.target.value } : item
                      )
                    )
                  }
                  className="px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
                <input
                  type="time"
                  value={p.endTime}
                  onChange={(e) =>
                    setPeriods((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, endTime: e.target.value } : item
                      )
                    )
                  }
                  className="px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: TEACHING SCHEDULES */}
      {tab === 'schedules' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => void handleAddSchedule(e)}
            className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end"
          >
            {editingScheduleId && (
              <div className="sm:col-span-3 lg:col-span-6 flex items-center justify-between border-b border-slate-200 pb-2.5 mb-1">
                <span className="text-xs font-semibold text-teal-800">
                  Mode Edit Jadwal Mengajar
                </span>
                <button
                  type="button"
                  onClick={cancelEditSchedule}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Batal Edit
                </button>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Guru
              </label>
              <select
                value={schTeacherId}
                onChange={(e) => setSchTeacherId(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Hari
              </label>
              <select
                value={schDay}
                onChange={(e) => setSchDay(e.target.value as DayName)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
              >
                {(['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as DayName[]).map(
                  (d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  )
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Jam Ke-
              </label>
              <select
                value={schSlot}
                onChange={(e) => setSchSlot(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
              >
                {periods.map((p) => (
                  <option key={p.slot} value={p.slot}>
                    {p.label} ({p.startTime})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Mata Pelajaran
              </label>
              <select
                value={schSubjectId}
                onChange={(e) => setSchSubjectId(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Kelas &amp; Ruang
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={schClassId}
                  onChange={(e) => setSchClassId(e.target.value)}
                  className="px-2 py-2 text-xs border border-slate-300 rounded-md bg-white"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  maxLength={40}
                  value={schRoom}
                  onChange={(e) => setSchRoom(e.target.value)}
                  placeholder="7A"
                  className="px-2 py-2 text-xs border border-slate-300 rounded-md"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={!schTeacherId || !schSubjectId || !schClassId}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md cursor-pointer"
            >
              {editingScheduleId ? (
                <Save className="w-3.5 h-3.5" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              {editingScheduleId ? 'Simpan Jadwal' : 'Tambah Jadwal'}
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                    <th className="py-3 px-4">Hari</th>
                    <th className="py-3 px-4">Jam</th>
                    <th className="py-3 px-4">Guru</th>
                    <th className="py-3 px-4">Mata Pelajaran</th>
                    <th className="py-3 px-4">Kelas</th>
                    <th className="py-3 px-4">Ruang</th>
                    <th className="py-3 px-3 text-center">Edit</th>
                    <th className="py-3 px-4 text-right">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {schedules.map((sch) => (
                    <tr
                      key={sch.id}
                      className={
                        editingScheduleId === sch.id
                          ? 'bg-teal-50/60'
                          : 'hover:bg-slate-50/70'
                      }
                    >
                      <td className="py-2.5 px-4 font-semibold text-slate-900">
                        {sch.day}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600">
                        Ke-{sch.periodSlot} ({sch.timeRange})
                      </td>
                      <td className="py-2.5 px-4 text-slate-800">
                        {normalizeTeacherName(sch.teacherName) || sch.teacherName}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {sch.subjectName}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700">
                        {normalizeClassLabel(sch.className)}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">
                        {normalizeRoomLabel(sch.room, sch.className)}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => startEditSchedule(sch)}
                          title="Edit jadwal"
                          className="p-1 text-slate-400 hover:text-teal-700 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            if (editingScheduleId === sch.id) cancelEditSchedule();
                            void deleteSchedule(sch.id);
                          }}
                          title="Hapus jadwal"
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
    </div>
  );
}
