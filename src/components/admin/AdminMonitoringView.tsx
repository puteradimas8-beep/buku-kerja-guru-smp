import { useMemo, useState } from 'react';
import { Database, Download, Printer } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useSchoolData } from '@/src/contexts/SchoolDataContext';
import { PrintHeader } from '@/src/components/PrintHeader';
import {
  exportMonitoringSummaryToExcel,
  triggerOfficialPrint,
} from '@/src/lib/exportUtils';
import { seedSampleSchoolData } from '@/src/lib/seedData';
import { makeId, normalizeTeacherName } from '@/src/lib/validation';

export function AdminMonitoringView() {
  const { firebaseUser, profile } = useAuth();
  const {
    teachers,
    classes,
    students,
    schedules,
    journals,
    attendanceRecords,
    studentGrades,
    curriculumItems,
    curriculumProgress,
    settings,
  } = useSchoolData();

  const [seeding, setSeeding] = useState(false);
  const [seedSuccess, setSeedSuccess] = useState<string | null>(null);

  const handleSeedSample = async () => {
    if (!firebaseUser) return;
    setSeeding(true);
    setSeedSuccess(null);
    try {
      const targetTeacherId = profile?.teacherId || makeId('tch');
      await seedSampleSchoolData({
        adminUid: firebaseUser.uid,
        adminName:
          normalizeTeacherName(
            profile?.displayName || 'ISTANTO, S.Pd.',
            firebaseUser.email || undefined
          ) || 'ISTANTO, S.Pd.',
        adminEmail: firebaseUser.email || 'istanto60@guru.smp.belajar.id',
        teacherId: targetTeacherId,
      });
      setSeedSuccess(
        'Data master SMP (Kelas, Siswa, Mapel, Jadwal, Pohon Kurikulum, dan Contoh Jurnal/Nilai) berhasil dimuat ke Firestore.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const leafCount = curriculumItems.filter((i) => i.level === 'sub_sub_bab').length;

  const teacherSummaries = useMemo(() => {
    return teachers.map((t) => {
      const schCount = schedules.filter((s) => s.teacherId === t.id).length;
      const jrnCount = journals.filter((j) => j.teacherId === t.id).length;
      const attCount = attendanceRecords.filter((a) => a.teacherId === t.id).length;
      const grdCount = studentGrades.filter((g) => g.teacherId === t.id).length;
      const doneProgress = curriculumProgress.filter(
        (p) => p.teacherId === t.id && p.completed
      ).length;

      const tPairs = new Set(
        schedules
          .filter((s) => s.teacherId === t.id)
          .map((s) => `${s.classId}_${s.subjectId}`)
      );
      const denominator = Math.max(1, tPairs.size * Math.max(1, leafCount));
      const avgProgress =
        leafCount > 0 && tPairs.size > 0
          ? Math.min(100, Math.round((doneProgress / denominator) * 100))
          : 0;

      return {
        id: t.id,
        teacherName: normalizeTeacherName(t.name) || t.name,
        nip: t.nip,
        totalSchedules: schCount,
        totalJournals: jrnCount,
        totalAttendance: attCount,
        totalGradedStudents: grdCount,
        averageProgressPct: avgProgress,
      };
    });
  }, [
    teachers,
    schedules,
    journals,
    attendanceRecords,
    studentGrades,
    curriculumProgress,
    leafCount,
  ]);

  const activeStudents = students.filter((s) => s.status === 'aktif').length;

  return (
    <div className="space-y-6">
      <PrintHeader
        title="Laporan Monitoring & Rekapitulasi Kurikulum"
        subtitle={`Total ${teachers.length} Guru · ${classes.length} Rombel · ${activeStudents} Siswa Aktif`}
      />

      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Monitoring &amp; Rekapitulasi Sekolah
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Pantau kelengkapan jurnal mengajar, rekap kehadiran, progres kurikulum, dan input nilai seluruh guru.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {classes.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedSample()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-md transition-colors cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              {seeding ? 'Memuat Data...' : 'Muat Data Contoh SMP'}
            </button>
          )}
          <button
            type="button"
            onClick={() => exportMonitoringSummaryToExcel(teacherSummaries)}
            disabled={teacherSummaries.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor Excel
          </button>
          <button
            type="button"
            onClick={triggerOfficialPrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak / PDF
          </button>
        </div>
      </div>

      {classes.length === 0 && !seedSuccess && (
        <div className="no-print bg-teal-50/70 border border-teal-200 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Basis Data Sekolah Masih Kosong
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
              Anda dapat langsung menginput Kelas, Siswa, Mata Pelajaran, dan Guru
              secara manual melalui menu di samping, atau klik tombol untuk memuat
              paket data awal SMP Kurikulum Merdeka (Kelas 7A–9A, daftar siswa,
              jadwal, pohon materi, serta contoh jurnal &amp; nilai).
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeedSample()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            {seeding ? 'Memuat Data...' : 'Inisialisasi Data Contoh SMP'}
          </button>
        </div>
      )}

      {seedSuccess && (
        <div className="no-print p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs font-medium text-emerald-800">
          {seedSuccess}
        </div>
      )}

      {/* 4-Col KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Guru &amp; Rombel</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {teachers.length} / {classes.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {activeStudents} siswa aktif terdaftar
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Total Jurnal Masuk</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {journals.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Catatan pelaksanaan pembelajaran
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Rekap Sesi Absensi</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {attendanceRecords.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Sesi presensi kelas tersimpan
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Nilai Siswa Tersimpan</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {studentGrades.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            TA {settings.academicYear} · {settings.semester}
          </p>
        </div>
      </div>

      {/* Per-Teacher Monitoring Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Rekapitulasi Kelengkapan Administrasi Guru
          </h2>
          {classes.length > 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedSample()}
              className="no-print text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
            >
              {seeding ? 'Memuat...' : 'Reset / Muat Ulang Data Contoh'}
            </button>
          )}
        </div>

        {teacherSummaries.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Belum ada data guru yang terdaftar.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Nama Guru</th>
                  <th className="py-3 px-4">NIP</th>
                  <th className="py-3 px-4 text-right">Jadwal/Mg</th>
                  <th className="py-3 px-4 text-right">Jurnal Terisi</th>
                  <th className="py-3 px-4 text-right">Sesi Absensi</th>
                  <th className="py-3 px-4 text-right">Siswa Dinilai</th>
                  <th className="py-3 px-4 text-right">Progres Materi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 tabular-nums">
                {teacherSummaries.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {row.teacherName}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">
                      {row.nip || '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-700">
                      {row.totalSchedules}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900">
                      {row.totalJournals}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-700">
                      {row.totalAttendance}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-700">
                      {row.totalGradedStudents}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-teal-800">
                      {row.averageProgressPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
