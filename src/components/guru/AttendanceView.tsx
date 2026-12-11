import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Printer,
  Save,
  Users,
} from 'lucide-react';
import { useSchoolData } from '@/src/contexts/SchoolDataContext';
import { ContextFilterBar } from '@/src/components/ContextFilterBar';
import {
  exportAttendanceToExcel,
  exportAttendanceToPdf,
  type MonthlyAttendanceExportRow,
} from '@/src/lib/exportUtils';
import { todayIsoDate } from '@/src/lib/validation';
import type { AttendanceEntry, AttendanceStatus, QuickContextIntent } from '@/src/types';

interface AttendanceViewProps {
  initialIntent?: QuickContextIntent | null;
}

interface DraftRow {
  studentId: string;
  studentName: string;
  nis: string;
  status: AttendanceStatus;
  note: string;
}

interface ColumnSession {
  colIndex: number; // 1..N (1..31 on sheet 1, 32..62 on sheet 2, etc.)
  recordId: string;
  date: string;
  periodSlot: number;
  dayMonthLabel: string;
  isSaved: boolean;
  isActive: boolean;
}

const COLUMNS_PER_SHEET = 31;

const STATUS_OPTIONS: Array<{ code: AttendanceStatus; label: string; activeCls: string }> = [
  { code: 'H', label: 'Hadir', activeCls: 'bg-emerald-700 text-white border-emerald-700' },
  { code: 'S', label: 'Sakit', activeCls: 'bg-sky-700 text-white border-sky-700' },
  { code: 'I', label: 'Izin', activeCls: 'bg-amber-600 text-white border-amber-600' },
  { code: 'A', label: 'Alpa', activeCls: 'bg-red-700 text-white border-red-700' },
];

const MONTHS_SHORT_ID = [
  { num: 1, label: '1 - Januari' },
  { num: 2, label: '2 - Februari' },
  { num: 3, label: '3 - Maret' },
  { num: 4, label: '4 - April' },
  { num: 5, label: '5 - Mei' },
  { num: 6, label: '6 - Juni' },
  { num: 7, label: '7 - Juli' },
  { num: 8, label: '8 - Agustus' },
  { num: 9, label: '9 - September' },
  { num: 10, label: '10 - Oktober' },
  { num: 11, label: '11 - November' },
  { num: 12, label: '12 - Desember' },
];

function formatDayMonthShort(dateIso: string): string {
  const parts = dateIso.split('-');
  if (parts.length !== 3) return '';
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!month || !day) return '';
  return `${day}/${month}`;
}

function getDaysInYearMonth(year: number, month: number): number {
  if (!year || !month) return 31;
  return new Date(year, month, 0).getDate();
}

export function AttendanceView({ initialIntent }: AttendanceViewProps) {
  const {
    settings,
    classes,
    subjects,
    students,
    attendanceRecords,
    activeTeacherName,
    activeTeacherNip,
    fetchAttendanceEntries,
    saveAttendanceSession,
  } = useSchoolData();

  const initialDate = initialIntent?.date || todayIsoDate();
  const [classId, setClassId] = useState(initialIntent?.classId || classes[0]?.id || '');
  const [subjectId, setSubjectId] = useState(
    initialIntent?.subjectId || subjects[0]?.id || ''
  );
  const [date, setDate] = useState(initialDate);
  const [periodSlot, setPeriodSlot] = useState(initialIntent?.periodSlot || 1);

  const [showDailyInput, setShowDailyInput] = useState(true);
  const [rows, setRows] = useState<DraftRow[]>([]);
  const [draftDirty, setDraftDirty] = useState(false);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [entriesByRecord, setEntriesByRecord] = useState<
    Record<string, AttendanceEntry[]>
  >({});

  useEffect(() => {
    if (initialIntent?.classId) setClassId(initialIntent.classId);
    if (initialIntent?.subjectId) setSubjectId(initialIntent.subjectId);
    if (initialIntent?.date) setDate(initialIntent.date);
    if (initialIntent?.periodSlot) setPeriodSlot(initialIntent.periodSlot);
  }, [initialIntent]);

  useEffect(() => {
    if (!classId && classes.length > 0) setClassId(classes[0].id);
  }, [classes, classId]);

  useEffect(() => {
    if (!subjectId && subjects.length > 0) setSubjectId(subjects[0].id);
  }, [subjects, subjectId]);

  const parsedYear = Number(date.slice(0, 4)) || new Date().getFullYear();
  const parsedMonth = Number(date.slice(5, 7)) || 1;
  const parsedDay = Number(date.slice(8, 10)) || 1;
  const maxDaysInInputMonth = getDaysInYearMonth(parsedYear, parsedMonth);

  const handleUpdateDayMonth = (nextDay: number, nextMonth: number) => {
    const safeMonth = Math.max(1, Math.min(12, nextMonth));
    const maxDay = getDaysInYearMonth(parsedYear, safeMonth);
    const safeDay = Math.max(1, Math.min(maxDay, nextDay));
    setDate(
      `${parsedYear}-${String(safeMonth).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`
    );
  };

  const sortedClasses = useMemo(
    () => [...classes].sort((a, b) => a.name.localeCompare(b.name)),
    [classes]
  );

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === classId && s.status === 'aktif')
        .sort((a, b) => a.name.localeCompare(b.name)),
    [students, classId]
  );

  const recordId =
    classId && subjectId && date
      ? `${date}_${classId}_${subjectId}_${periodSlot}`
      : '';

  const existingHeader = useMemo(
    () => attendanceRecords.find((r) => r.id === recordId),
    [attendanceRecords, recordId]
  );

  // Load daily session draft entries
  useEffect(() => {
    let active = true;
    async function load() {
      if (!recordId || classStudents.length === 0) {
        setRows([]);
        setDraftDirty(false);
        return;
      }
      setLoadingEntries(true);
      setSavedMsg(null);
      try {
        const existingEntries = existingHeader
          ? await fetchAttendanceEntries(recordId)
          : [];
        if (!active) return;
        const entryMap = new Map(existingEntries.map((e) => [e.studentId, e]));
        setRows(
          classStudents.map((st) => {
            const saved = entryMap.get(st.id);
            return {
              studentId: st.id,
              studentName: st.name,
              nis: st.nis,
              status: saved?.status || 'H',
              note: saved?.note || '',
            };
          })
        );
        setDraftDirty(false);
      } finally {
        if (active) setLoadingEntries(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [recordId, classStudents, existingHeader, fetchAttendanceEntries]);

  // All saved sessions for selected class and subject
  const savedSubjectSessions = useMemo(
    () =>
      attendanceRecords
        .filter((r) => r.classId === classId && r.subjectId === subjectId)
        .sort((a, b) => a.date.localeCompare(b.date) || a.periodSlot - b.periodSlot),
    [attendanceRecords, classId, subjectId]
  );

  // Fetch subcollection entries for saved sessions
  useEffect(() => {
    let active = true;
    async function loadSheetEntries() {
      if (savedSubjectSessions.length === 0) {
        setEntriesByRecord({});
        return;
      }
      setLoadingSheet(true);
      try {
        const results = await Promise.all(
          savedSubjectSessions.map(async (hdr) => ({
            id: hdr.id,
            entries: await fetchAttendanceEntries(hdr.id),
          }))
        );
        if (!active) return;
        const nextMap: Record<string, AttendanceEntry[]> = {};
        for (const res of results) {
          nextMap[res.id] = res.entries;
        }
        setEntriesByRecord(nextMap);
      } finally {
        if (active) setLoadingSheet(false);
      }
    }
    void loadSheetEntries();
    return () => {
      active = false;
    };
  }, [savedSubjectSessions, fetchAttendanceEntries]);

  const currentClass = classes.find((c) => c.id === classId);
  const currentSubject = subjects.find((s) => s.id === subjectId);

  const summary = useMemo(() => {
    return {
      H: rows.filter((r) => r.status === 'H').length,
      S: rows.filter((r) => r.status === 'S').length,
      I: rows.filter((r) => r.status === 'I').length,
      A: rows.filter((r) => r.status === 'A').length,
    };
  }, [rows]);

  const handleMarkAllPresent = () => {
    setRows((prev) => prev.map((r) => ({ ...r, status: 'H' })));
    setDraftDirty(true);
  };

  const handleSave = async () => {
    if (!recordId || !currentClass || !currentSubject || rows.length === 0) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      await saveAttendanceSession({
        recordId,
        date,
        classId,
        className: currentClass.name,
        subjectId,
        subjectName: currentSubject.name,
        periodSlot,
        entries: rows,
      });
      setEntriesByRecord((prev) => ({
        ...prev,
        [recordId]: rows.map((r) => ({ ...r, authorUid: '' })),
      }));
      setDraftDirty(false);
      setSavedMsg(
        `Daftar hadir tanggal ${formatDayMonthShort(date)} berhasil disimpan dan direkap.`
      );
    } finally {
      setSaving(false);
    }
  };

  // Determine how many 31-column sheets are needed.
  // When a sheet is completely filled (e.g. 31, 62 saved meetings), automatically open the next sheet (32..62, etc.).
  const totalColumnsCount = useMemo(() => {
    const savedCount = savedSubjectSessions.length;
    const hasActiveInSaved = savedSubjectSessions.some((s) => s.id === recordId);
    const mergedCount = recordId && date && !hasActiveInSaved ? savedCount + 1 : savedCount;
    const minForFullSheet =
      savedCount > 0 && savedCount % COLUMNS_PER_SHEET === 0 ? savedCount + 1 : savedCount;
    const needed = Math.max(COLUMNS_PER_SHEET, mergedCount, minForFullSheet);
    return Math.ceil(needed / COLUMNS_PER_SHEET) * COLUMNS_PER_SHEET;
  }, [savedSubjectSessions, recordId, date]);

  const allColumnNumbers = useMemo(
    () => Array.from({ length: totalColumnsCount }, (_, i) => i + 1),
    [totalColumnsCount]
  );

  // Build chronological session columns across all sheets (saved + live preview for current input date)
  const allColumnSessions = useMemo<Array<ColumnSession | null>>(() => {
    const merged: Array<{
      recordId: string;
      date: string;
      periodSlot: number;
      isSaved: boolean;
    }> = savedSubjectSessions.map((s) => ({
      recordId: s.id,
      date: s.date,
      periodSlot: s.periodSlot,
      isSaved: true,
    }));

    const hasActiveInSaved = merged.some((m) => m.recordId === recordId);
    if (recordId && date && !hasActiveInSaved) {
      merged.push({
        recordId,
        date,
        periodSlot,
        isSaved: false,
      });
    }

    merged.sort((a, b) => a.date.localeCompare(b.date) || a.periodSlot - b.periodSlot);

    return allColumnNumbers.map((colNum) => {
      const item = merged[colNum - 1];
      if (!item) return null;
      return {
        colIndex: colNum,
        recordId: item.recordId,
        date: item.date,
        periodSlot: item.periodSlot,
        dayMonthLabel: formatDayMonthShort(item.date),
        isSaved: item.isSaved,
        isActive: item.recordId === recordId,
      };
    });
  }, [savedSubjectSessions, recordId, date, periodSlot, allColumnNumbers]);

  // Split into 31-column register sheets: Sheet 1 (1-31), Sheet 2 (32-62), Sheet 3 (63-93), etc.
  const attendanceSheets = useMemo(() => {
    const draftMap = new Map(rows.map((r) => [r.studentId, r]));
    const sheetCount = Math.max(1, Math.ceil(allColumnNumbers.length / COLUMNS_PER_SHEET));

    return Array.from({ length: sheetCount }, (_, sheetIdx) => {
      const startOffset = sheetIdx * COLUMNS_PER_SHEET;
      const colStart = startOffset + 1;
      const colEnd = startOffset + COLUMNS_PER_SHEET;
      const colNumbers = allColumnNumbers.slice(startOffset, startOffset + COLUMNS_PER_SHEET);
      const colSessions = allColumnSessions.slice(startOffset, startOffset + COLUMNS_PER_SHEET);
      const columnDates = colSessions.map((col) => col?.dayMonthLabel || '');

      const sheetRows: MonthlyAttendanceExportRow[] = classStudents.map((st) => {
        const days: Record<number, string> = {};
        const notesList: string[] = [];

        for (const col of colSessions) {
          if (!col) continue;
          let status: AttendanceStatus | '' = '';
          let note = '';

          if (col.isActive && (col.isSaved || draftDirty)) {
            const draft = draftMap.get(st.id);
            if (draft) {
              status = draft.status;
              note = draft.note.trim();
            }
          } else if (col.isSaved) {
            const savedEntry = (entriesByRecord[col.recordId] || []).find(
              (e) => e.studentId === st.id
            );
            if (savedEntry) {
              status = savedEntry.status;
              note = (savedEntry.note || '').trim();
            }
          }

          if (status) {
            days[col.colIndex] = status;
          }
          if (note) {
            notesList.push(`${col.dayMonthLabel}: ${note}`);
          }
        }

        let totalS = 0;
        let totalI = 0;
        let totalA = 0;
        for (let c = colStart; c <= colEnd; c++) {
          if (days[c] === 'S') totalS += 1;
          else if (days[c] === 'I') totalI += 1;
          else if (days[c] === 'A') totalA += 1;
        }

        return {
          nis: st.nis,
          nisn: st.nisn || '',
          name: st.name,
          gender: st.gender,
          days,
          totalS,
          totalI,
          totalA,
          note: notesList.join('; '),
        };
      });

      return {
        sheetNumber: sheetIdx + 1,
        colStart,
        colEnd,
        colNumbers,
        colSessions,
        columnDates,
        sheetRows,
      };
    });
  }, [allColumnNumbers, allColumnSessions, classStudents, entriesByRecord, rows, draftDirty]);

  const recentSessions = useMemo(
    () =>
      [...attendanceRecords]
        .filter((r) => !classId || r.classId === classId)
        .sort((a, b) => b.date.localeCompare(a.date) || b.periodSlot - a.periodSlot)
        .slice(0, 6),
    [attendanceRecords, classId]
  );

  const handleClickColumn = (col: ColumnSession | null) => {
    if (col) {
      setDate(col.date);
      setPeriodSlot(col.periodSlot);
    }
    setShowDailyInput(true);
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar (Hidden on Print) */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Daftar Hadir Siswa (Absensi Per Kelas)
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Isi tanggal & bulan pertemuan pada bagian input untuk mencatat presensi dan mengisi header tanggal/bulan otomatis.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowDailyInput((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md transition-colors cursor-pointer"
          >
            {showDailyInput ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
            {showDailyInput ? 'Tutup Input Harian' : 'Input Absensi Harian'}
          </button>
          <button
            type="button"
            onClick={() =>
              exportAttendanceToExcel({
                date,
                className: currentClass?.name || 'Kelas',
                subjectName: currentSubject?.name || 'Mapel',
                semester: settings.semester,
                schoolName: settings.schoolName,
                academicYear: settings.academicYear,
                sheets: attendanceSheets.map((s) => ({
                  colStart: s.colStart,
                  columnDates: s.columnDates,
                  monthlyRows: s.sheetRows,
                })),
              })
            }
            disabled={classStudents.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor Excel
          </button>
          <button
            type="button"
            onClick={() => {
              if (classStudents.length === 0 || exportingPdf) return;
              setExportingPdf(true);
              try {
                exportAttendanceToPdf({
                  schoolName: settings.schoolName,
                  academicYear: settings.academicYear,
                  semester: settings.semester,
                  className: currentClass?.name || 'Kelas',
                  subjectName: currentSubject?.name || 'Mapel',
                  principalName: settings.principalName,
                  principalNip: settings.principalNip,
                  teacherName: activeTeacherName,
                  teacherNip: activeTeacherNip,
                  sheets: attendanceSheets.map((s) => ({
                    colStart: s.colStart,
                    columnDates: s.columnDates,
                    monthlyRows: s.sheetRows,
                  })),
                });
              } finally {
                setExportingPdf(false);
              }
            }}
            disabled={classStudents.length === 0 || exportingPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            {exportingPdf ? 'Membuat PDF...' : 'Cetak / PDF'}
          </button>
        </div>
      </div>

      {/* Filter Bar + Per-Class Tabs */}
      <div className="no-print space-y-3">
        <ContextFilterBar
          selectedClassId={classId}
          onChangeClassId={setClassId}
          selectedSubjectId={subjectId}
          onChangeSubjectId={setSubjectId}
          date={date}
          onChangeDate={setDate}
          periodSlot={periodSlot}
          onChangePeriodSlot={setPeriodSlot}
        />

        {/* Per-Class Sheet Tabs */}
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mr-1">
              Lembar Kelas:
            </span>
            {sortedClasses.map((cls) => {
              const isSelected = cls.id === classId;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => setClassId(cls.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  ABSEN {cls.name}
                </button>
              );
            })}
          </div>

          <div className="text-xs text-slate-500 tabular-nums">
            {loadingSheet
              ? 'Memuat pertemuan...'
              : `${savedSubjectSessions.length} pertemuan tersimpan (${attendanceSheets.length} lembar)`}
          </div>
        </div>
      </div>

      {/* Collapsible Daily Attendance Input Card */}
      {showDailyInput && (
        <div className="no-print bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            {/* Explicit Day / Month Inputs synced with date */}
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <Calendar className="w-4 h-4 text-teal-700" />
                <span>Tanggal & Bulan Header:</span>
              </div>
              <div className="flex items-center gap-1.5">
                <label className="text-slate-600 font-medium">Tgl:</label>
                <select
                  value={parsedDay}
                  onChange={(e) => handleUpdateDayMonth(Number(e.target.value), parsedMonth)}
                  className="px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-teal-700"
                >
                  {Array.from({ length: maxDaysInInputMonth }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <label className="text-slate-600 font-medium ml-1">Bulan:</label>
                <select
                  value={parsedMonth}
                  onChange={(e) => handleUpdateDayMonth(parsedDay, Number(e.target.value))}
                  className="px-2 py-1 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-teal-700"
                >
                  {MONTHS_SHORT_ID.map((m) => (
                    <option key={m.num} value={m.num}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <span className="px-2 py-0.5 font-mono font-bold text-teal-800 bg-teal-50 border border-teal-200 rounded">
                  {formatDayMonthShort(date)}
                </span>
              </div>

              <div className="flex items-center gap-3 tabular-nums pl-2 border-l border-slate-300">
                <span className="text-emerald-700 font-medium">
                  H: <strong>{summary.H}</strong>
                </span>
                <span className="text-sky-700 font-medium">
                  S: <strong>{summary.S}</strong>
                </span>
                <span className="text-amber-700 font-medium">
                  I: <strong>{summary.I}</strong>
                </span>
                <span className="text-red-700 font-medium">
                  A: <strong>{summary.A}</strong>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleMarkAllPresent}
                disabled={rows.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Tandai Semua Hadir
              </button>
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={saving || rows.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-md transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Menyimpan...' : 'Simpan & Rekap'}
              </button>
            </div>
          </div>

          {savedMsg && (
            <div className="mx-4 mt-3 p-2.5 bg-emerald-50 border border-emerald-200 rounded-md text-xs font-medium text-emerald-800">
              {savedMsg}
            </div>
          )}

          {loadingEntries ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Memuat daftar siswa pertemuan...
            </div>
          ) : rows.length === 0 ? (
            <div className="p-8 text-center">
              <Users className="w-7 h-7 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">
                Belum ada siswa aktif di kelas ini
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Pastikan Admin sudah menambahkan siswa pada kelas {currentClass?.name || '-'}.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="py-2.5 px-3 w-10">No</th>
                    <th className="py-2.5 px-3 w-24">NIS</th>
                    <th className="py-2.5 px-3">Nama Siswa</th>
                    <th className="py-2.5 px-3">Status Kehadiran</th>
                    <th className="py-2.5 px-3">Catatan Khusus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {rows.map((row, idx) => (
                    <tr key={row.studentId} className="hover:bg-slate-50/60">
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-600">
                        {row.nis}
                      </td>
                      <td className="py-2 px-3 font-medium text-slate-900 whitespace-nowrap">
                        {row.studentName}
                      </td>
                      <td className="py-2 px-3">
                        <div className="inline-flex items-center gap-1">
                          {STATUS_OPTIONS.map((opt) => {
                            const isActive = row.status === opt.code;
                            return (
                              <button
                                key={opt.code}
                                type="button"
                                onClick={() => {
                                  setDraftDirty(true);
                                  setRows((prev) =>
                                    prev.map((r) =>
                                      r.studentId === row.studentId
                                        ? { ...r, status: opt.code }
                                        : r
                                    )
                                  );
                                }}
                                title={opt.label}
                                className={`px-2 py-1 text-[11px] font-semibold border rounded transition-colors cursor-pointer whitespace-nowrap ${
                                  isActive
                                    ? opt.activeCls
                                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                                }`}
                              >
                                {opt.code} · {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={row.note}
                          onChange={(e) => {
                            setDraftDirty(true);
                            setRows((prev) =>
                              prev.map((r) =>
                                r.studentId === row.studentId
                                  ? { ...r, note: e.target.value }
                                  : r
                              )
                            );
                          }}
                          placeholder="Catatan (mis. terlambat / izin keluar)..."
                          className="w-full min-w-[180px] px-2 py-1 text-xs bg-white border border-slate-200 rounded focus:outline-none focus:border-teal-700"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Official Per-Class Attendance Register Sheets (31 columns per sheet: 1-31, 32-62, etc.) */}
      <div className="space-y-6">
        {attendanceSheets.map((sheet) => (
          <div
            key={`attendance-sheet-${sheet.sheetNumber}`}
            className={`print-container bg-white border border-slate-300 shadow-sm rounded-sm p-4 sm:p-6 ${
              sheet.sheetNumber > 1 ? 'print:break-before-page' : ''
            }`}
          >
            {/* Centered Header */}
            <div className="text-center font-bold uppercase text-slate-900 leading-tight mb-4">
              <div className="text-sm sm:text-base tracking-wide">DAFTAR HADIR SISWA</div>
              <div className="text-xs sm:text-sm mt-0.5">
                {(settings.schoolName || 'UPT SMP NEGERI 2 AMBARAWA').toUpperCase()}
              </div>
              <div className="text-xs sm:text-sm mt-0.5">
                TAHUN AJARAN {settings.academicYear}
              </div>
            </div>

            {/* Metadata Strip */}
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[11px] sm:text-xs font-bold uppercase text-slate-900 mb-2">
              <div>
                MATA PELAJARAN : {(currentSubject?.name || '-').toUpperCase()}
              </div>
              <div>SEMESTER : {settings.semester.toUpperCase()}</div>
              <div>
                KELAS {(currentClass?.name || '-').toUpperCase()}
                {attendanceSheets.length > 1
                  ? ` · LEMBAR ${sheet.sheetNumber} (PERTEMUAN ${sheet.colStart}–${sheet.colEnd})`
                  : ''}
              </div>
            </div>

            {/* 31-Column Pertemuan Register Table */}
            <div className="w-full overflow-x-auto">
              <table className="attendance-ledger-table min-w-full border-collapse border border-slate-900 text-[11px] text-slate-900">
                <thead>
                  <tr className="bg-slate-50 font-bold text-center">
                    <th rowSpan={2} className="border border-slate-900 px-1.5 py-1 w-8">
                      NO
                    </th>
                    <th colSpan={2} className="border border-slate-900 px-1.5 py-1">
                      NOMOR INDUK
                    </th>
                    <th rowSpan={2} className="border border-slate-900 px-2 py-1 min-w-[165px]">
                      NAMA
                    </th>
                    <th rowSpan={2} className="border border-slate-900 px-1 py-1 w-8">
                      L/P
                    </th>
                    {sheet.colNumbers.map((colNum, localIdx) => {
                      const col = sheet.colSessions[localIdx];
                      const isActiveCol = col?.isActive;
                      return (
                        <th
                          key={`col-top-${colNum}`}
                          onClick={() => handleClickColumn(col)}
                          title={
                            col
                              ? `Pertemuan ${colNum} (${col.dayMonthLabel}) — klik untuk lihat/edit`
                              : `Pertemuan ${colNum} — klik untuk isi tanggal & presensi`
                          }
                          className={`border border-slate-900 px-0.5 py-1 min-w-[28px] select-none cursor-pointer hover:bg-teal-100 ${
                            isActiveCol ? 'bg-teal-200/80 text-teal-950' : ''
                          }`}
                        >
                          {colNum}
                        </th>
                      );
                    })}
                    <th colSpan={3} className="border border-slate-900 px-1.5 py-1">
                      JUMLAH
                    </th>
                    <th rowSpan={2} className="border border-slate-900 px-2 py-1 min-w-[90px]">
                      KET
                    </th>
                  </tr>
                  <tr className="bg-slate-50 font-bold text-center text-[10px]">
                    <th className="border border-slate-900 px-1.5 py-0.5 min-w-[50px]">NIS</th>
                    <th className="border border-slate-900 px-1.5 py-0.5 min-w-[90px]">NISN</th>
                    {sheet.colNumbers.map((colNum, localIdx) => {
                      const col = sheet.colSessions[localIdx];
                      const isActiveCol = col?.isActive;
                      return (
                        <th
                          key={`col-date-${colNum}`}
                          onClick={() => handleClickColumn(col)}
                          className={`border border-slate-900 px-0.5 py-0.5 font-mono text-[9.5px] whitespace-nowrap cursor-pointer ${
                            isActiveCol
                              ? 'bg-teal-100 text-teal-950 font-bold'
                              : col?.isSaved
                                ? 'text-slate-900 font-semibold hover:bg-teal-50'
                                : 'text-slate-400 hover:bg-teal-50'
                          }`}
                        >
                          {col?.dayMonthLabel || ''}
                        </th>
                      );
                    })}
                    <th className="border border-slate-900 px-1 py-0.5 w-6">S</th>
                    <th className="border border-slate-900 px-1 py-0.5 w-6">I</th>
                    <th className="border border-slate-900 px-1 py-0.5 w-6">A</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {sheet.sheetRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={40}
                        className="border border-slate-900 py-8 px-4 text-center text-slate-500"
                      >
                        Belum ada siswa aktif pada kelas {currentClass?.name || '-'}.
                      </td>
                    </tr>
                  ) : (
                    sheet.sheetRows.map((row, idx) => (
                      <tr key={`${sheet.sheetNumber}-${row.nis}-${idx}`} className="hover:bg-slate-50/70">
                        <td className="border border-slate-900 px-1.5 py-1 text-center">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-900 px-1.5 py-1 font-mono text-center whitespace-nowrap">
                          {row.nis}
                        </td>
                        <td className="border border-slate-900 px-1.5 py-1 font-mono text-center whitespace-nowrap">
                          {row.nisn || ''}
                        </td>
                        <td className="border border-slate-900 px-2 py-1 font-medium uppercase whitespace-nowrap">
                          {row.name}
                        </td>
                        <td className="border border-slate-900 px-1 py-1 text-center font-medium">
                          {row.gender}
                        </td>
                        {sheet.colNumbers.map((colNum, localIdx) => {
                          const col = sheet.colSessions[localIdx];
                          const code = row.days[colNum] || '';
                          let cellStyle = '';
                          if (code === 'S') {
                            cellStyle = 'bg-sky-50 text-sky-800 font-bold';
                          } else if (code === 'I') {
                            cellStyle = 'bg-amber-50 text-amber-800 font-bold';
                          } else if (code === 'A') {
                            cellStyle = 'bg-rose-50 text-rose-700 font-bold';
                          } else if (code === 'H') {
                            cellStyle = 'text-emerald-800 font-semibold';
                          } else if (col?.isActive) {
                            cellStyle = 'bg-teal-50/50';
                          }
                          return (
                            <td
                              key={`cell-${sheet.sheetNumber}-${idx}-${colNum}`}
                              onClick={() => handleClickColumn(col)}
                              className={`border border-slate-900 px-0.5 py-1 text-center cursor-pointer ${cellStyle}`}
                            >
                              {code}
                            </td>
                          );
                        })}
                        <td className="border border-slate-900 px-1 py-1 text-center font-semibold text-sky-800">
                          {row.totalS > 0 ? row.totalS : ''}
                        </td>
                        <td className="border border-slate-900 px-1 py-1 text-center font-semibold text-amber-800">
                          {row.totalI > 0 ? row.totalI : ''}
                        </td>
                        <td className="border border-slate-900 px-1 py-1 text-center font-semibold text-rose-700">
                          {row.totalA > 0 ? row.totalA : ''}
                        </td>
                        <td className="border border-slate-900 px-1.5 py-1 text-[10px]">
                          {row.note}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Official Signature Footer */}
            <div className="mt-6 grid grid-cols-2 gap-8 text-xs text-slate-900">
              <div className="pl-2 sm:pl-6">
                <p>Mengetahui,</p>
                <p>Kepala Sekolah</p>
                <div className="h-14" />
                <p className="font-bold underline">
                  {settings.principalName || '........................................'}
                </p>
                <p>NIP. {settings.principalNip || '-'}</p>
              </div>
              <div className="pl-2 sm:pl-16">
                <p>&nbsp;</p>
                <p>Guru Mata Pelajaran</p>
                <div className="h-14" />
                <p className="font-bold underline">{activeTeacherName || '-'}</p>
                <p>NIP. {activeTeacherNip || '-'}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Sessions Quick Jump */}
      {recentSessions.length > 0 && (
        <div className="no-print bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Riwayat Sesi Absensi Tersimpan (Kelas {currentClass?.name})
            </h2>
            <span className="text-xs text-slate-500">
              Klik baris untuk membuka sesi di formulir input
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 px-4">Tanggal</th>
                  <th className="py-2.5 px-4">Jam Ke</th>
                  <th className="py-2.5 px-4">Mapel</th>
                  <th className="py-2.5 px-4 text-right">Hadir</th>
                  <th className="py-2.5 px-4 text-right">Sakit</th>
                  <th className="py-2.5 px-4 text-right">Izin</th>
                  <th className="py-2.5 px-4 text-right">Alpa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 tabular-nums">
                {recentSessions.map((rec) => (
                  <tr
                    key={rec.id}
                    onClick={() => {
                      setDate(rec.date);
                      setPeriodSlot(rec.periodSlot);
                      setSubjectId(rec.subjectId);
                      setShowDailyInput(true);
                    }}
                    className="hover:bg-slate-50 cursor-pointer"
                  >
                    <td className="py-2.5 px-4 font-mono text-slate-800">
                      {rec.date} ({formatDayMonthShort(rec.date)})
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">Jam ke-{rec.periodSlot}</td>
                    <td className="py-2.5 px-4 text-slate-800 font-medium">{rec.subjectName}</td>
                    <td className="py-2.5 px-4 text-right text-emerald-700 font-semibold">
                      {rec.totalPresent}
                    </td>
                    <td className="py-2.5 px-4 text-right text-sky-700">{rec.totalSick}</td>
                    <td className="py-2.5 px-4 text-right text-amber-700">{rec.totalPermit}</td>
                    <td className="py-2.5 px-4 text-right text-red-700">{rec.totalAbsent}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
