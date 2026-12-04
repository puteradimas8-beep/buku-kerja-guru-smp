import { useEffect, useMemo, useState } from 'react';
import { Download, FileDown, Plus, Printer, Save, Search, Trash2, X } from 'lucide-react';
import { useSchoolData } from '@/src/contexts/SchoolDataContext';
import { ContextFilterBar } from '@/src/components/ContextFilterBar';
import { SchoolLetterhead } from '@/src/components/SchoolLetterhead';
import {
  exportJournalsToExcel,
  exportJournalsToPdf,
  triggerOfficialPrint,
} from '@/src/lib/exportUtils';
import {
  formatIndonesianFullDate,
  getIndonesianDayName,
  makeId,
  todayIsoDate,
} from '@/src/lib/validation';
import type { JournalStatus, QuickContextIntent, TeachingJournal } from '@/src/types';

interface JournalViewProps {
  initialIntent?: QuickContextIntent | null;
}

const STATUS_LABELS: Record<JournalStatus, string> = {
  terlaksana: 'Terlaksana',
  penugasan: 'Penugasan Mandiri',
  ditunda: 'Ditunda / Jam Kosong',
};

function parseOptionalCount(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return -1;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return -1;
  return Math.min(100, Math.round(num));
}

export function JournalView({ initialIntent }: JournalViewProps) {
  const {
    settings,
    classes,
    subjects,
    curriculumItems,
    attendanceRecords,
    journals,
    activeTeacherName,
    activeTeacherNip,
    saveJournal,
    deleteJournal,
  } = useSchoolData();

  const [editingJournalId, setEditingJournalId] = useState<string | null>(null);
  const [classId, setClassId] = useState(initialIntent?.classId || classes[0]?.id || '');
  const [subjectId, setSubjectId] = useState(
    initialIntent?.subjectId || subjects[0]?.id || ''
  );
  const [date, setDate] = useState(initialIntent?.date || todayIsoDate());
  const [periodSlot, setPeriodSlot] = useState(initialIntent?.periodSlot || 1);
  const [periodLabel, setPeriodLabel] = useState(
    initialIntent?.periodSlot ? String(initialIntent.periodSlot) : '1'
  );

  const [curriculumItemId, setCurriculumItemId] = useState('');
  const [topic, setTopic] = useState('');
  const [reflection, setReflection] = useState('');
  const [status, setStatus] = useState<JournalStatus>('terlaksana');

  // Optional manual attendance overrides (blank = auto from attendanceRecords)
  const [presentInput, setPresentInput] = useState('');
  const [sickInput, setSickInput] = useState('');
  const [permitInput, setPermitInput] = useState('');
  const [absentInput, setAbsentInput] = useState('');

  const [saving, setSaving] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Document & Ledger Filters
  const [filterSubjectId, setFilterSubjectId] = useState<string>('all');
  const [filterClassId, setFilterClassId] = useState('all');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterQuery, setFilterQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    if (initialIntent?.classId) setClassId(initialIntent.classId);
    if (initialIntent?.subjectId) setSubjectId(initialIntent.subjectId);
    if (initialIntent?.date) setDate(initialIntent.date);
    if (initialIntent?.periodSlot) {
      setPeriodSlot(initialIntent.periodSlot);
      setPeriodLabel(String(initialIntent.periodSlot));
    }
  }, [initialIntent]);

  useEffect(() => {
    if (!classId && classes.length > 0) setClassId(classes[0].id);
  }, [classes, classId]);

  useEffect(() => {
    if (!subjectId && subjects.length > 0) setSubjectId(subjects[0].id);
  }, [subjects, subjectId]);

  const currentClass = classes.find((c) => c.id === classId);
  const currentSubject = subjects.find((s) => s.id === subjectId);

  const topicSuggestions = useMemo(() => {
    const grade = currentClass?.grade ?? 7;
    return curriculumItems
      .filter(
        (c) =>
          c.subjectId === subjectId &&
          c.grade === grade &&
          (c.level === 'sub_sub_bab' || c.level === 'sub_bab')
      )
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [curriculumItems, subjectId, currentClass]);

  const handleSelectCurriculumNode = (nodeId: string) => {
    setCurriculumItemId(nodeId);
    const found = topicSuggestions.find((n) => n.id === nodeId);
    if (found) {
      setTopic(`${found.code} ${found.title}`);
    }
  };

  const resetForm = () => {
    setEditingJournalId(null);
    setCurriculumItemId('');
    setTopic('');
    setReflection('');
    setStatus('terlaksana');
    setPeriodLabel(String(periodSlot));
    setPresentInput('');
    setSickInput('');
    setPermitInput('');
    setAbsentInput('');
  };

  const startEditingJournal = (j: TeachingJournal) => {
    setEditingJournalId(j.id);
    setClassId(j.classId);
    setSubjectId(j.subjectId);
    setDate(j.date);
    setPeriodSlot(j.periodSlot);
    setPeriodLabel(j.periodLabel || String(j.periodSlot));
    setCurriculumItemId(j.curriculumItemId || '');
    setTopic(j.topic);
    setReflection(j.reflection || '');
    setStatus(j.status);
    setPresentInput(
      typeof j.presentCount === 'number' && j.presentCount >= 0
        ? String(j.presentCount)
        : ''
    );
    setSickInput(
      typeof j.sickCount === 'number' && j.sickCount >= 0 ? String(j.sickCount) : ''
    );
    setPermitInput(
      typeof j.permitCount === 'number' && j.permitCount >= 0
        ? String(j.permitCount)
        : ''
    );
    setAbsentInput(
      typeof j.absentCount === 'number' && j.absentCount >= 0
        ? String(j.absentCount)
        : ''
    );
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentClass || !currentSubject || topic.trim().length < 2) return;
    setSaving(true);
    setFeedback(null);
    try {
      const cleanPeriodLabel = periodLabel.trim() || String(periodSlot);
      await saveJournal({
        id: editingJournalId || makeId('jrn'),
        date,
        day: getIndonesianDayName(date),
        periodSlot,
        periodLabel: cleanPeriodLabel,
        classId: currentClass.id,
        className: currentClass.name,
        subjectId: currentSubject.id,
        subjectName: currentSubject.name,
        curriculumItemId,
        topic: topic.trim(),
        reflection: reflection.trim(),
        status,
        presentCount: parseOptionalCount(presentInput),
        sickCount: parseOptionalCount(sickInput),
        permitCount: parseOptionalCount(permitInput),
        absentCount: parseOptionalCount(absentInput),
      });
      setFeedback(
        editingJournalId
          ? 'Perubahan baris Buku Agenda Guru berhasil disimpan.'
          : 'Agenda mengajar berhasil ditambahkan ke Buku Agenda Guru.'
      );
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  const filteredJournals = useMemo(() => {
    return [...journals]
      .filter((j) => {
        if (filterSubjectId !== 'all' && j.subjectId !== filterSubjectId) return false;
        if (filterClassId !== 'all' && j.classId !== filterClassId) return false;
        if (filterDateFrom && j.date < filterDateFrom) return false;
        if (filterQuery.trim()) {
          const q = filterQuery.toLowerCase();
          const hit =
            j.topic.toLowerCase().includes(q) ||
            j.reflection.toLowerCase().includes(q) ||
            j.subjectName.toLowerCase().includes(q) ||
            j.className.toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dateCmp =
          sortOrder === 'asc'
            ? a.date.localeCompare(b.date)
            : b.date.localeCompare(a.date);
        if (dateCmp !== 0) return dateCmp;
        return a.periodSlot - b.periodSlot;
      });
  }, [journals, filterSubjectId, filterClassId, filterDateFrom, filterQuery, sortOrder]);

  // Precompute date grouping so repeated dates leave No & Hari/Tanggal blank
  const groupedLedgerRows = useMemo(() => {
    let dateCounter = 0;
    let lastDate = '';

    return filteredJournals.map((j) => {
      const isNewDate = j.date !== lastDate;
      if (isNewDate) {
        dateCounter += 1;
        lastDate = j.date;
      }

      const attMatch =
        attendanceRecords.find(
          (a) =>
            a.date === j.date &&
            a.classId === j.classId &&
            a.subjectId === j.subjectId &&
            a.periodSlot === j.periodSlot
        ) ||
        attendanceRecords.find(
          (a) =>
            a.date === j.date &&
            a.classId === j.classId &&
            a.subjectId === j.subjectId
        );

      const present =
        typeof j.presentCount === 'number' && j.presentCount >= 0
          ? j.presentCount
          : attMatch?.totalPresent;
      const sick =
        typeof j.sickCount === 'number' && j.sickCount >= 0
          ? j.sickCount
          : attMatch?.totalSick;
      const permit =
        typeof j.permitCount === 'number' && j.permitCount >= 0
          ? j.permitCount
          : attMatch?.totalPermit;
      const absent =
        typeof j.absentCount === 'number' && j.absentCount >= 0
          ? j.absentCount
          : attMatch?.totalAbsent;

      const ketParts: string[] = [];
      if (j.status !== 'terlaksana') {
        ketParts.push(STATUS_LABELS[j.status]);
      }
      if (j.reflection?.trim()) {
        ketParts.push(j.reflection.trim());
      }

      return {
        journal: j,
        rowNo: isNewDate ? String(dateCounter) : '',
        dateLabel: isNewDate ? formatIndonesianFullDate(j.date) : '',
        periodLabel: j.periodLabel?.trim() || String(j.periodSlot),
        present,
        sick,
        permit,
        absent,
        keterangan: ketParts.join(' — '),
      };
    });
  }, [filteredJournals, attendanceRecords]);

  // Subject name shown in document metadata header
  const documentSubjectLabel = useMemo(() => {
    if (filterSubjectId !== 'all') {
      return (
        subjects.find((s) => s.id === filterSubjectId)?.name || 'Mata Pelajaran'
      );
    }
    const uniqueSubj = Array.from(
      new Set(filteredJournals.map((j) => j.subjectName).filter(Boolean))
    );
    if (uniqueSubj.length === 1) return uniqueSubj[0];
    if (uniqueSubj.length > 1) return uniqueSubj.join(', ');
    return currentSubject?.name || 'Semua Mata Pelajaran';
  }, [filterSubjectId, subjects, filteredJournals, currentSubject]);

  const handleExportPdf = async () => {
    if (groupedLedgerRows.length === 0 || exportingPdf) return;
    setExportingPdf(true);
    try {
      await exportJournalsToPdf({
        settings,
        teacherName: activeTeacherName,
        teacherNip: activeTeacherNip,
        subjectLabel: documentSubjectLabel,
        rows: groupedLedgerRows.map((row) => ({
          rowNo: row.rowNo,
          dateLabel: row.dateLabel,
          periodLabel: row.periodLabel,
          className: row.journal.className,
          topic: row.journal.topic,
          present: row.present,
          sick: row.sick,
          permit: row.permit,
          absent: row.absent,
          keterangan: row.keterangan,
        })),
      });
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Screen Header Controls */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Buku Agenda Guru (Jurnal Mengajar)
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Format resmi administrasi harian guru lengkap dengan kop sekolah, rincian jam, materi pokok, dan rekap kehadiran siswa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => exportJournalsToExcel(filteredJournals, attendanceRecords)}
            disabled={filteredJournals.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor Excel
          </button>
          <button
            type="button"
            onClick={() => void handleExportPdf()}
            disabled={groupedLedgerRows.length === 0 || exportingPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-300 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            {exportingPdf ? 'Membuat PDF...' : 'Ekspor PDF'}
          </button>
          <button
            type="button"
            onClick={triggerOfficialPrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak
          </button>
        </div>
      </div>

      {/* Quick Context Picker (locked when editing an existing record) */}
      <div className={editingJournalId ? 'no-print opacity-60 pointer-events-none' : 'no-print'}>
        <ContextFilterBar
          selectedClassId={classId}
          onChangeClassId={setClassId}
          selectedSubjectId={subjectId}
          onChangeSubjectId={setSubjectId}
          date={date}
          onChangeDate={setDate}
          periodSlot={periodSlot}
          onChangePeriodSlot={(slot) => {
            setPeriodSlot(slot);
            if (!editingJournalId) setPeriodLabel(String(slot));
          }}
        />
      </div>

      {/* Journal Entry / Edit Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="no-print bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {editingJournalId
                ? `Edit Baris Agenda — Kelas ${currentClass?.name || '-'} (${formatIndonesianFullDate(date)})`
                : `Tambah Agenda Mengajar — Kelas ${currentClass?.name || '-'} (${formatIndonesianFullDate(date)})`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {currentSubject?.name || '-'} · Isi rentang jam (mis. 1-2) dan materi pokok sesuai pelaksanaan di kelas.
            </p>
          </div>
          {editingJournalId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Batal Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Jam Ke- (Tampilan Tabel) *
            </label>
            <input
              type="text"
              required
              maxLength={16}
              value={periodLabel}
              onChange={(e) => setPeriodLabel(e.target.value)}
              placeholder="Contoh: 1-2 atau 5"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-teal-700"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Ambil dari Pemetaan Materi Kurikulum (Opsional)
            </label>
            <select
              value={curriculumItemId}
              onChange={(e) => handleSelectCurriculumNode(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-teal-700"
            >
              <option value="">-- Tulis topik secara manual --</option>
              {topicSuggestions.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.code} — {node.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Status Pelaksanaan
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as JournalStatus)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-teal-700"
            >
              <option value="terlaksana">Terlaksana Tatap Muka</option>
              <option value="penugasan">Penugasan Mandiri</option>
              <option value="ditunda">Ditunda / Libur</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Materi Pokok / Topik Pembahasan *
          </label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={300}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Contoh: Persamaan Linear Satu Variabel / Operasi Bilangan Bulat"
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-teal-700"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Keterangan / Catatan Hambatan &amp; Refleksi Guru
            </label>
            <textarea
              rows={2}
              maxLength={1000}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="Contoh: Siswa aktif berdiskusi, atau catatan kendala pembelajaran..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-teal-700"
            />
          </div>

          <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-md p-3">
            <p className="text-xs font-medium text-slate-700 mb-2">
              Rekap Kehadiran Baris Ini <span className="text-slate-500 font-normal">(kosongkan = otomatis dari Absensi)</span>
            </p>
            <div className="grid grid-cols-4 gap-2">
              <div>
                <label className="block text-[11px] text-slate-600 mb-1">Hadir</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={presentInput}
                  onChange={(e) => setPresentInput(e.target.value)}
                  placeholder="Auto"
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 mb-1">S</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={sickInput}
                  onChange={(e) => setSickInput(e.target.value)}
                  placeholder="Auto"
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 mb-1">I</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={permitInput}
                  onChange={(e) => setPermitInput(e.target.value)}
                  placeholder="Auto"
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 mb-1">A</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={absentInput}
                  onChange={(e) => setAbsentInput(e.target.value)}
                  placeholder="Auto"
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                />
              </div>
            </div>
          </div>
        </div>

        {feedback && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs font-medium text-emerald-800">
            {feedback}
          </div>
        )}

        <div className="flex justify-end gap-2">
          {editingJournalId && (
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                const targetId = editingJournalId;
                await deleteJournal(targetId);
                resetForm();
                setFeedback('Baris agenda berhasil dihapus.');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Hapus Baris
            </button>
          )}
          <button
            type="submit"
            disabled={saving || !currentClass || !currentSubject}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-md transition-colors cursor-pointer"
          >
            {editingJournalId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {saving
              ? 'Menyimpan...'
              : editingJournalId
              ? 'Simpan Perubahan'
              : 'Tambahkan ke Buku Agenda'}
          </button>
        </div>
      </form>

      {/* Filter Bar for the Official Document Sheet */}
      <div className="no-print bg-white border border-slate-200 rounded-lg px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Cari materi / kelas..."
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-teal-700"
            />
          </div>

          <select
            value={filterSubjectId}
            onChange={(e) => setFilterSubjectId(e.target.value)}
            className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700"
          >
            <option value="all">Semua Mata Pelajaran</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={filterClassId}
            onChange={(e) => setFilterClassId(e.target.value)}
            className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700"
          >
            <option value="all">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={filterDateFrom}
            onChange={(e) => setFilterDateFrom(e.target.value)}
            title="Filter mulai tanggal"
            className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md font-mono tabular-nums text-slate-700"
          />
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span>Urutan:</span>
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-800"
          >
            <option value="asc">Kronologis (Tanggal Terlama → Terbaru)</option>
            <option value="desc">Terbaru → Terlama</option>
          </select>
        </div>
      </div>

      {/* OFFICIAL BUKU AGENDA GURU DOCUMENT SHEET (A4 LANDSCAPE) */}
      <style media="print">{`@page { size: A4 landscape; margin: 12mm 14mm 14mm 14mm; }`}</style>
      <div className="overflow-x-auto pb-2 print:overflow-visible print:pb-0">
        <div className="print-container bg-white border border-slate-300 rounded-lg p-6 sm:p-10 shadow-sm text-slate-950 w-full min-w-[980px] max-w-[1122px] min-h-[760px] mx-auto print:min-w-0 print:min-h-0">
          <SchoolLetterhead />

          {/* Centered Title */}
          <h2 className="text-center text-sm sm:text-base font-bold uppercase tracking-wide text-slate-950 my-4">
            BUKU AGENDA GURU
          </h2>

          {/* Teacher & Subject Metadata Block (Colon-Aligned) */}
          <div className="mb-4 text-xs sm:text-[13px] leading-relaxed text-slate-950">
            <div className="grid grid-cols-[140px_14px_1fr] items-baseline">
              <span>Nama Guru</span>
              <span>:</span>
              <span className="font-semibold">{activeTeacherName}</span>
            </div>
            <div className="grid grid-cols-[140px_14px_1fr] items-baseline">
              <span>NIP</span>
              <span>:</span>
              <span className="tabular-nums">{activeTeacherNip || '-'}</span>
            </div>
            <div className="grid grid-cols-[140px_14px_1fr] items-baseline">
              <span>Mata Pelajaran</span>
              <span>:</span>
              <span>{documentSubjectLabel}</span>
            </div>
            <div className="grid grid-cols-[140px_14px_1fr] items-baseline">
              <span>Semester</span>
              <span>:</span>
              <span>{settings.semester}</span>
            </div>
            <div className="grid grid-cols-[140px_14px_1fr] items-baseline">
              <span>Tahun Pelajaran</span>
              <span>:</span>
              <span className="tabular-nums">{settings.academicYear}</span>
            </div>
          </div>

          {/* Official 2-Row Header Ledger Table */}
          <div>
            <table className="agenda-ledger-table w-full border-collapse border border-slate-800 text-xs sm:text-[13px] text-slate-950">
              <thead>
                <tr className="bg-slate-50/70">
                  <th
                    rowSpan={2}
                    className="border border-slate-800 px-1.5 py-2 text-center font-bold w-9 align-middle"
                  >
                    No
                  </th>
                  <th
                    rowSpan={2}
                    className="border border-slate-800 px-3 py-2 text-center font-bold w-[170px] whitespace-nowrap align-middle"
                  >
                    Hari / Tanggal
                  </th>
                  <th
                    rowSpan={2}
                    className="border border-slate-800 px-1.5 py-2 text-center font-bold w-14 leading-tight align-middle"
                  >
                    Jam
                    <br />
                    Ke-
                  </th>
                  <th
                    rowSpan={2}
                    className="border border-slate-800 px-2 py-2 text-center font-bold w-14 align-middle"
                  >
                    Kelas
                  </th>
                  <th
                    rowSpan={2}
                    className="border border-slate-800 px-3 py-2 text-center font-bold w-[42%] min-w-[360px] align-middle"
                  >
                    Materi Pokok
                  </th>
                  <th
                    colSpan={4}
                    className="border border-slate-800 px-2 py-1.5 text-center font-bold align-middle"
                  >
                    Kehadiran
                  </th>
                  <th
                    rowSpan={2}
                    className="border border-slate-800 px-3 py-2 text-center font-bold w-[18%] min-w-[150px] align-middle"
                  >
                    Keterangan
                  </th>
                </tr>
                <tr className="bg-slate-50/70">
                  <th className="border border-slate-800 px-1.5 py-1 text-center font-bold w-16 leading-tight">
                    Jumlah
                    <br />
                    Hadir
                  </th>
                  <th className="border border-slate-800 px-1.5 py-1 text-center font-bold w-8">
                    S
                  </th>
                  <th className="border border-slate-800 px-1.5 py-1 text-center font-bold w-8">
                    I
                  </th>
                  <th className="border border-slate-800 px-1.5 py-1 text-center font-bold w-8">
                    A
                  </th>
                </tr>
              </thead>
              <tbody>
                {groupedLedgerRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="border border-slate-800 px-4 py-8 text-center text-slate-500"
                    >
                      Belum ada catatan agenda guru yang sesuai filter. Gunakan formulir di atas untuk menambahkan entri pertama.
                    </td>
                  </tr>
                ) : (
                  groupedLedgerRows.map((row) => {
                    const j = row.journal;
                    return (
                      <tr
                        key={j.id}
                        onClick={() => startEditingJournal(j)}
                        title="Klik baris untuk mengubah atau menghapus catatan ini"
                        className="align-top hover:bg-slate-50/70 cursor-pointer"
                      >
                        <td className="border border-slate-800 px-2 py-1.5 text-center tabular-nums">
                          {row.rowNo}
                        </td>
                        <td className="border border-slate-800 px-2.5 py-1.5 whitespace-nowrap">
                          {row.dateLabel}
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 text-center tabular-nums whitespace-nowrap">
                          {row.periodLabel}
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 text-center whitespace-nowrap">
                          {j.className}
                        </td>
                        <td className="border border-slate-800 px-3 py-1.5 leading-snug">
                          {j.topic}
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 text-center tabular-nums">
                          {row.present ?? ''}
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 text-center tabular-nums">
                          {row.sick ?? ''}
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 text-center tabular-nums">
                          {row.permit ?? ''}
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 text-center tabular-nums">
                          {row.absent ?? ''}
                        </td>
                        <td className="border border-slate-800 px-2.5 py-1.5 leading-snug">
                          {row.keterangan}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Official Print & Document Signature Footer */}
          <div className="mt-10 grid grid-cols-2 gap-12 text-xs sm:text-[13px] text-slate-950 px-6">
            <div>
              <p>Mengetahui,</p>
              <p>Kepala Sekolah</p>
              <div className="h-16" />
              <p className="font-semibold underline underline-offset-2">
                {settings.principalName}
              </p>
              <p className="tabular-nums">NIP. {settings.principalNip || '-'}</p>
            </div>

            <div className="pl-24">
              <p>&nbsp;</p>
              <p>Guru Mata Pelajaran</p>
              <div className="h-16" />
              <p className="font-semibold underline underline-offset-2">
                {activeTeacherName}
              </p>
              <p className="tabular-nums">NIP. {activeTeacherNip || '-'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
