import { useState } from 'react';
import { ClipboardCheck, FileText, Calendar } from 'lucide-react';
import { useSchoolData } from '@/src/contexts/SchoolDataContext';
import {
  normalizeClassLabel,
  normalizeRoomLabel,
  normalizeTeacherName,
  todayIsoDate,
} from '@/src/lib/validation';
import type { DayName, GuruNavSection, QuickContextIntent } from '@/src/types';

interface ScheduleViewProps {
  onNavigate: (section: GuruNavSection, intent?: QuickContextIntent) => void;
}

const DAYS: Array<'Semua' | DayName> = [
  'Semua',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

const DAY_ORDER: Record<DayName, number> = {
  Senin: 1,
  Selasa: 2,
  Rabu: 3,
  Kamis: 4,
  Jumat: 5,
  Sabtu: 6,
};

export function ScheduleView({ onNavigate }: ScheduleViewProps) {
  const { schedules, activeTeacherId } = useSchoolData();
  const [selectedDay, setSelectedDay] = useState<'Semua' | DayName>('Semua');
  const [showAllSchool, setShowAllSchool] = useState(false);

  const today = todayIsoDate();

  const baseList = showAllSchool
    ? schedules
    : schedules.filter((s) => !activeTeacherId || s.teacherId === activeTeacherId);

  const effectiveList = baseList.length > 0 ? baseList : schedules;

  const filtered = effectiveList
    .filter((s) => selectedDay === 'Semua' || s.day === selectedDay)
    .sort((a, b) => {
      const dayDiff = (DAY_ORDER[a.day] ?? 9) - (DAY_ORDER[b.day] ?? 9);
      if (dayDiff !== 0) return dayDiff;
      return a.periodSlot - b.periodSlot;
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Jadwal Mengajar</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Pilih baris jadwal untuk langsung mencatat Daftar Hadir atau Agenda Mengajar.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAllSchool((v) => !v)}
          className="px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showAllSchool ? 'Tampilkan Jadwal Saya' : 'Tampilkan Semua Guru'}
        </button>
      </div>

      {/* Day Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
        {DAYS.map((day) => (
          <button
            key={day}
            type="button"
            onClick={() => setSelectedDay(day)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedDay === day
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {day}
          </button>
        ))}
      </div>

      {/* Schedule Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-700">
              Belum ada jadwal mengajar pada filter ini
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Admin Kurikulum dapat menambahkan jadwal pada menu Pengaturan Kurikulum.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Hari</th>
                  <th className="py-3 px-4">Jam Ke &amp; Pukul</th>
                  <th className="py-3 px-4">Mata Pelajaran</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 px-4">Ruang</th>
                  {showAllSchool && <th className="py-3 px-4">Guru</th>}
                  <th className="py-3 px-4 text-right">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((sch) => (
                  <tr key={sch.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {sch.day}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      Jam ke-{sch.periodSlot} · {sch.timeRange}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {sch.subjectName}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {normalizeClassLabel(sch.className)}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {normalizeRoomLabel(sch.room, sch.className) || '-'}
                    </td>
                    {showAllSchool && (
                      <td className="py-3 px-4 text-slate-600">
                        {normalizeTeacherName(sch.teacherName) || sch.teacherName}
                      </td>
                    )}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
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
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors cursor-pointer"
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
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md transition-colors cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Agenda Mengajar
                        </button>
                      </div>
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
