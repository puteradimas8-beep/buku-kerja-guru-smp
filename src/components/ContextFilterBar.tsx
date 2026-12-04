import { useSchoolData } from '@/src/contexts/SchoolDataContext';

interface ContextFilterBarProps {
  selectedClassId: string;
  onChangeClassId: (id: string) => void;
  selectedSubjectId: string;
  onChangeSubjectId: (id: string) => void;
  date?: string;
  onChangeDate?: (val: string) => void;
  periodSlot?: number;
  onChangePeriodSlot?: (slot: number) => void;
  extraContent?: React.ReactNode;
}

export function ContextFilterBar({
  selectedClassId,
  onChangeClassId,
  selectedSubjectId,
  onChangeSubjectId,
  date,
  onChangeDate,
  periodSlot,
  onChangePeriodSlot,
  extraContent,
}: ContextFilterBarProps) {
  const { classes, subjects, settings } = useSchoolData();

  const sortedClasses = [...classes].sort((a, b) => a.name.localeCompare(b.name));
  const sortedSubjects = [...subjects].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="no-print bg-white border border-slate-200 rounded-lg p-4 mb-6 flex flex-wrap items-end gap-4">
      <div className="min-w-[150px] flex-1 sm:flex-none">
        <label className="block text-xs font-medium text-slate-600 mb-1.5">
          Kelas
        </label>
        <select
          value={selectedClassId}
          onChange={(e) => onChangeClassId(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
        >
          {sortedClasses.length === 0 && <option value="">Belum ada kelas</option>}
          {sortedClasses.map((c) => (
            <option key={c.id} value={c.id}>
              Kelas {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="min-w-[200px] flex-1 sm:flex-none">
        <label className="block text-xs font-medium text-slate-600 mb-1.5">
          Mata Pelajaran
        </label>
        <select
          value={selectedSubjectId}
          onChange={(e) => onChangeSubjectId(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
        >
          {sortedSubjects.length === 0 && <option value="">Belum ada mapel</option>}
          {sortedSubjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.code})
            </option>
          ))}
        </select>
      </div>

      {typeof date === 'string' && onChangeDate && (
        <div className="min-w-[160px]">
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            Tanggal
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => onChangeDate(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
          />
        </div>
      )}

      {typeof periodSlot === 'number' && onChangePeriodSlot && (
        <div className="min-w-[180px]">
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            Jam Pelajaran
          </label>
          <select
            value={periodSlot}
            onChange={(e) => onChangePeriodSlot(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
          >
            {settings.periods.map((p) => (
              <option key={p.slot} value={p.slot}>
                {p.label} ({p.startTime}–{p.endTime})
              </option>
            ))}
          </select>
        </div>
      )}

      {extraContent && <div className="ml-auto flex items-center gap-2">{extraContent}</div>}
    </div>
  );
}
