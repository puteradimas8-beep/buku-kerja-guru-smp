import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  FileText,
  ArrowRight,
} from 'lucide-react';
import { useSchoolData } from '@/src/contexts/SchoolDataContext';
import { getIndonesianDayName, todayIsoDate } from '@/src/lib/validation';
import type { GuruNavSection, QuickContextIntent } from '@/src/types';

interface GuruDashboardProps {
  onNavigate: (section: GuruNavSection, intent?: QuickContextIntent) => void;
}

export function GuruDashboard({ onNavigate }: GuruDashboardProps) {
  const {
    schedules,
    journals,
    attendanceRecords,
    curriculumItems,
    curriculumProgress,
    classes,
    subjects,
    activeTeacherId,
    activeTeacherName,
    settings,
  } = useSchoolData();

  const today = todayIsoDate();
  const todayDay = getIndonesianDayName(today);

  // Teacher's schedules (fallback to all if teacher has no explicitly assigned rows yet)
  const mySchedules = schedules.filter(
    (s) => !activeTeacherId || s.teacherId === activeTeacherId
  );
  const displayedSchedules = mySchedules.length > 0 ? mySchedules : schedules;

  const todaySchedules = displayedSchedules
    .filter((s) => s.day === todayDay)
    .sort((a, b) => a.periodSlot - b.periodSlot);

  // Unfilled journals for today's schedule
  const todayJournals = journals.filter((j) => j.date === today);
  const unfilledToday = todaySchedules.filter(
    (sch) =>
      !todayJournals.some(
        (j) =>
          j.classId === sch.classId &&
          j.subjectId === sch.subjectId &&
          j.periodSlot === sch.periodSlot
      )
  );

  // Progress summary across classes & subjects taught
  const leafNodes = curriculumItems.filter((item) => item.level === 'sub_sub_bab');
  const classSubjectPairs = Array.from(
    new Map(
      displayedSchedules.map((s) => [`${s.classId}_${s.subjectId}`, s])
    ).values()
  );

  const progressCards = classSubjectPairs.map((pair) => {
    const cls = classes.find((c) => c.id === pair.classId);
    const subj = subjects.find((s) => s.id === pair.subjectId);
    const relevantLeaves = leafNodes.filter(
      (n) => n.subjectId === pair.subjectId && n.grade === (cls?.grade ?? 7)
    );
    const completedCount = relevantLeaves.filter((leaf) =>
      curriculumProgress.some(
        (p) =>
          p.classId === pair.classId &&
          p.subjectId === pair.subjectId &&
          p.itemId === leaf.id &&
          p.completed
      )
    ).length;
    const pct =
      relevantLeaves.length > 0
        ? Math.round((completedCount / relevantLeaves.length) * 100)
        : 0;
    return {
      key: `${pair.classId}_${pair.subjectId}`,
      classId: pair.classId,
      className: cls?.name || pair.className,
      subjectId: pair.subjectId,
      subjectName: subj?.name || pair.subjectName,
      completedCount,
      totalCount: relevantLeaves.length,
      pct,
    };
  });

  const todayAttendanceCount = attendanceRecords.filter(
    (a) => a.date === today
  ).length;

  return (
    <div className="space-y-8">
      {/* Greeting & Summary Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {todayDay}, {today} · Semester {settings.semester} ({settings.academicYear})
          </p>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            Selamat bertugas, {activeTeacherName}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('schedule')}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <CalendarClock className="w-4 h-4" />
          Lihat Jadwal Mingguan
        </button>
      </div>

      {/* 4-Column Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Jadwal Hari Ini</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {todaySchedules.length} Sesi
          </p>
          <p className="text-xs text-slate-500 mt-1">Hari {todayDay}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">
            Agenda Belum Diisi
          </p>
          <p
            className={`text-2xl font-bold tabular-nums mt-2 ${
              unfilledToday.length > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {unfilledToday.length} Sesi
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {unfilledToday.length > 0
              ? 'Perlu dilengkapi hari ini'
              : 'Semua agenda hari ini lengkap'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">
            Absensi Tersimpan
          </p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {todayAttendanceCount} / {todaySchedules.length || 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">Sesi hari ini</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">
            Total Arsip Jurnal
          </p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {journals.length} Entri
          </p>
          <p className="text-xs text-slate-500 mt-1">Tersimpan di server</p>
        </div>
      </div>

      {/* Main Split: Today Schedule + Pending Agenda Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 cols: Today's Schedule */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Jadwal Mengajar Hari Ini ({todayDay})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Gunakan tombol pintas untuk langsung mengisi absensi atau jurnal
              </p>
            </div>
          </div>

          {todaySchedules.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-600">
                Tidak ada jadwal mengajar yang tercatat pada hari {todayDay}.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('schedule')}
                className="mt-3 text-sm font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
              >
                Buka Jadwal Mingguan →
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {todaySchedules.map((sch) => {
                const hasAtt = attendanceRecords.some(
                  (a) =>
                    a.date === today &&
                    a.classId === sch.classId &&
                    a.subjectId === sch.subjectId &&
                    a.periodSlot === sch.periodSlot
                );
                const hasJrn = todayJournals.some(
                  (j) =>
                    j.classId === sch.classId &&
                    j.subjectId === sch.subjectId &&
                    j.periodSlot === sch.periodSlot
                );

                return (
                  <div
                    key={sch.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                        <span>Jam ke-{sch.periodSlot}</span>
                        <span aria-hidden="true">·</span>
                        <span>{sch.timeRange}</span>
                        <span aria-hidden="true">·</span>
                        <span>{sch.room || 'Ruang Kelas'}</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 mt-1">
                        Kelas {sch.className} — {sch.subjectName}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Presensi: {hasAtt ? 'Sudah direkap' : 'Belum diisi'} · Jurnal:{' '}
                        {hasJrn ? 'Sudah dicatat' : 'Belum dicatat'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate('attendance', {
                            classId: sch.classId,
                            subjectId: sch.subjectId,
                            date: today,
                            periodSlot: sch.periodSlot,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5 text-teal-700" />
                        Daftar Hadir
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate('journal', {
                            classId: sch.classId,
                            subjectId: sch.subjectId,
                            date: today,
                            periodSlot: sch.periodSlot,
                            day: sch.day,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Catat Agenda
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right col: Notifications + Progress */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-center gap-2 mb-3">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900">
                Notifikasi Agenda Mengajar
              </h2>
            </div>

            {unfilledToday.length === 0 ? (
              <p className="text-xs text-slate-600 leading-relaxed">
                Seluruh agenda mengajar pada jadwal hari ini sudah tercatat di
                jurnal kelas.
              </p>
            ) : (
              <div className="space-y-3">
                {unfilledToday.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 bg-amber-50/70 border border-amber-200 rounded-md flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        Kelas {item.className} · {item.subjectName}
                      </p>
                      <p className="text-xs text-amber-800 mt-0.5 tabular-nums">
                        Jam ke-{item.periodSlot} ({item.timeRange}) belum diisi
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate('journal', {
                          classId: item.classId,
                          subjectId: item.subjectId,
                          date: today,
                          periodSlot: item.periodSlot,
                          day: item.day,
                        })
                      }
                      className="text-xs font-semibold text-teal-800 hover:text-teal-900 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Isi <ArrowRight className="w-3 h-3 inline" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-teal-700 shrink-0" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Status Progres Materi
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('progress')}
                className="text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
              >
                Kelola
              </button>
            </div>

            {progressCards.length === 0 ? (
              <p className="text-xs text-slate-500">
                Belum ada pemetaan kelas dan mata pelajaran.
              </p>
            ) : (
              <div className="space-y-4">
                {progressCards.map((pc) => (
                  <div key={pc.key}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-800">
                        Kelas {pc.className} · {pc.subjectName}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600">
                        {pc.pct}% ({pc.completedCount}/{pc.totalCount})
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-teal-700 transition-all duration-200"
                        style={{ width: `${pc.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
