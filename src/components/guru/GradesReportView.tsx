import { useEffect, useMemo, useState } from 'react';
import { Download, Printer, RefreshCw, Save, Users } from 'lucide-react';
import { useSchoolData } from '@/src/contexts/SchoolDataContext';
import { ContextFilterBar } from '@/src/components/ContextFilterBar';
import { PrintHeader } from '@/src/components/PrintHeader';
import {
  computeFinalReportScore,
  exportGradesToExcel,
  triggerOfficialPrint,
} from '@/src/lib/exportUtils';
import { clampScore, computeAverage, getPredikat, getSubjectKkmForGrade } from '@/src/lib/validation';

interface DraftGradeRow {
  studentId: string;
  studentName: string;
  nis: string;
  formatifScore: number;
  latihanInput: string;
  uhInput: string;
  stsScore: number;
  sasScore: number;
  notes: string;
}

function parseScoreString(raw: string): number[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s) => clampScore(Number(s)))
    .filter((n) => !Number.isNaN(n))
    .slice(0, 10);
}

export function GradesReportView() {
  const {
    classes,
    subjects,
    students,
    settings,
    studentGrades,
    formativeSessions,
    formativeDrafts,
    fetchFormativeEntries,
    saveStudentGrade,
    selectedGuruClassId,
    setSelectedGuruClassId,
    selectedGuruSubjectId,
    setSelectedGuruSubjectId,
  } = useSchoolData();

  const sortedClasses = useMemo(
    () => [...classes].sort((a, b) => a.name.localeCompare(b.name)),
    [classes]
  );
  const sortedSubjects = useMemo(
    () => [...subjects].sort((a, b) => a.name.localeCompare(b.name)),
    [subjects]
  );

  const classId = selectedGuruClassId || sortedClasses[0]?.id || '';
  const subjectId = selectedGuruSubjectId || sortedSubjects[0]?.id || '';
  const setClassId = (id: string) => setSelectedGuruClassId(id);
  const setSubjectId = (id: string) => setSelectedGuruSubjectId(id);

  const [rows, setRows] = useState<DraftGradeRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [syncingFormative, setSyncingFormative] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedGuruClassId && sortedClasses.length > 0) {
      setSelectedGuruClassId(sortedClasses[0].id);
    }
  }, [sortedClasses, selectedGuruClassId, setSelectedGuruClassId]);

  useEffect(() => {
    if (!selectedGuruSubjectId && sortedSubjects.length > 0) {
      setSelectedGuruSubjectId(sortedSubjects[0].id);
    }
  }, [sortedSubjects, selectedGuruSubjectId, setSelectedGuruSubjectId]);

  const currentClass = classes.find((c) => c.id === classId);
  const currentSubject = subjects.find((s) => s.id === subjectId);
  const kkm = getSubjectKkmForGrade(currentSubject, currentClass?.grade);

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === classId && s.status === 'aktif')
        .sort((a, b) => a.name.localeCompare(b.name)),
    [students, classId]
  );

  useEffect(() => {
    setFeedback(null);
    if (!classId || !subjectId || classStudents.length === 0) {
      setRows([]);
      return;
    }

    setRows(
      classStudents.map((st) => {
        const docId = `${classId}_${subjectId}_${st.id}`;
        const saved = studentGrades.find((g) => g.id === docId);
        return {
          studentId: st.id,
          studentName: st.name,
          nis: st.nis,
          formatifScore: saved?.formatifScore ?? 0,
          latihanInput: saved?.latihanScores?.join(', ') ?? '',
          uhInput: saved?.uhScores?.join(', ') ?? '',
          stsScore: saved?.stsScore ?? 0,
          sasScore: saved?.sasScore ?? 0,
          notes: saved?.notes ?? '',
        };
      })
    );
  }, [classId, subjectId, classStudents, studentGrades]);

  const handleSyncFromFormative = async () => {
    if (!classId || !subjectId) return;
    setSyncingFormative(true);
    setFeedback(null);
    try {
      const relevantSessions = formativeSessions.filter(
        (s) => s.classId === classId && s.subjectId === subjectId
      );
      const sessionSuffix = `_${classId}_${subjectId}`;
      const relevantDraftEntries = Object.entries(formativeDrafts).filter(
        ([sid, draft]) => sid.endsWith(sessionSuffix) && draft.dirty && draft.rows.length > 0
      );

      if (relevantSessions.length === 0 && relevantDraftEntries.length === 0) {
        setFeedback('Belum ada sesi ceklis formatif untuk kelas & mapel ini.');
        return;
      }

      const sessionScoreById = new Map<string, Map<string, number>>();
      if (relevantSessions.length > 0) {
        const allEntries = await Promise.all(
          relevantSessions.map((ses) => fetchFormativeEntries(ses.id))
        );
        relevantSessions.forEach((ses, idx) => {
          const perStudent = new Map<string, number>();
          for (const e of allEntries[idx] || []) {
            perStudent.set(e.studentId, e.score);
          }
          sessionScoreById.set(ses.id, perStudent);
        });
      }

      // Include any unsaved formative draft edits without clearing or overwriting checkmarks
      for (const [sid, draft] of relevantDraftEntries) {
        const perStudent = new Map<string, number>();
        for (const r of draft.rows) {
          perStudent.set(r.studentId, r.score);
        }
        sessionScoreById.set(sid, perStudent);
      }

      const scoreMap = new Map<string, number[]>();
      for (const perStudent of sessionScoreById.values()) {
        for (const [studentId, score] of perStudent.entries()) {
          const arr = scoreMap.get(studentId) || [];
          arr.push(score);
          scoreMap.set(studentId, arr);
        }
      }

      setRows((prev) =>
        prev.map((r) => {
          const list = scoreMap.get(r.studentId);
          if (!list || list.length === 0) return r;
          return { ...r, formatifScore: computeAverage(list) };
        })
      );
      setFeedback(
        `Berhasil menarik nilai Formatif dari ${sessionScoreById.size} sesi observasi (data & centang di halaman Nilai Formatif tetap tersimpan utuh).`
      );
    } finally {
      setSyncingFormative(false);
    }
  };

  const computedRows = useMemo(() => {
    return rows.map((r) => {
      const latihanScores = parseScoreString(r.latihanInput);
      const uhScores = parseScoreString(r.uhInput);
      const finalScore = computeFinalReportScore(
        {
          formatifScore: r.formatifScore,
          latihanScores,
          uhScores,
          stsScore: r.stsScore,
          sasScore: r.sasScore,
        },
        settings
      );
      const predikat = getPredikat(finalScore, kkm);
      return {
        ...r,
        latihanScores,
        uhScores,
        avgLatihan: computeAverage(latihanScores),
        avgUH: computeAverage(uhScores),
        finalScore,
        predikat,
      };
    });
  }, [rows, settings, kkm]);

  const handleSaveAll = async () => {
    if (!currentClass || !currentSubject || computedRows.length === 0) return;
    setSaving(true);
    setFeedback(null);
    try {
      for (const row of computedRows) {
        await saveStudentGrade({
          id: `${classId}_${subjectId}_${row.studentId}`,
          classId: currentClass.id,
          className: currentClass.name,
          subjectId: currentSubject.id,
          subjectName: currentSubject.name,
          studentId: row.studentId,
          studentName: row.studentName,
          nis: row.nis,
          latihanScores: row.latihanScores,
          uhScores: row.uhScores,
          formatifScore: row.formatifScore,
          stsScore: row.stsScore,
          sasScore: row.sasScore,
          finalScore: row.finalScore,
          notes: row.notes,
        });
      }
      setFeedback('Seluruh nilai & kalkulasi rapor siswa berhasil disimpan.');
    } finally {
      setSaving(false);
    }
  };

  const classAverage = useMemo(() => {
    if (!computedRows.length) return 0;
    return computeAverage(computedRows.map((r) => r.finalScore));
  }, [computedRows]);

  const tuntasCount = useMemo(
    () => computedRows.filter((r) => r.predikat.tuntas).length,
    [computedRows]
  );

  return (
    <div className="space-y-6">
      <PrintHeader
        title="Daftar Nilai & Rekapitulasi Rapor"
        subtitle={`Kelas ${currentClass?.name || '-'} · ${currentSubject?.name || '-'} · KKM ${kkm}`}
      />

      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Daftar Nilai &amp; Kalkulasi Rapor
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Bobot aktif: Formatif {settings.weightFormatif}% · Latihan{' '}
            {settings.weightLatihan}% · UH {settings.weightUH}% · STS{' '}
            {settings.weightSTS}% · SAS {settings.weightSAS}%
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleSyncFromFormative()}
            disabled={syncingFormative || rows.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingFormative ? 'animate-spin' : ''}`} />
            Tarik Nilai Formatif
          </button>
          <button
            type="button"
            onClick={() =>
              exportGradesToExcel({
                className: currentClass?.name || 'Kelas',
                subjectName: currentSubject?.name || 'Mapel',
                kkm,
                settings,
                rows: computedRows,
              })
            }
            disabled={computedRows.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors cursor-pointer"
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

      <ContextFilterBar
        selectedClassId={classId}
        onChangeClassId={setClassId}
        selectedSubjectId={subjectId}
        onChangeSubjectId={setSubjectId}
        extraContent={
          <button
            type="button"
            onClick={() => void handleSaveAll()}
            disabled={saving || rows.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-md transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Menyimpan...' : 'Simpan Semua Nilai'}
          </button>
        }
      />

      {/* Summary Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-6 tabular-nums">
          <span className="text-slate-600">
            KKM/KKTP{currentClass ? ` (Kelas ${currentClass.grade})` : ''}:{' '}
            <strong className="text-slate-900">{kkm}</strong>
          </span>
          <span className="text-slate-600">
            Rata-Rata Kelas: <strong className="text-slate-900">{classAverage}</strong>
          </span>
          <span className="text-emerald-700 font-medium">
            Ketuntasan: <strong>{tuntasCount}</strong> / {computedRows.length} Siswa
          </span>
        </div>
        <span className="no-print text-slate-500">
          Pisahkan beberapa nilai Latihan / UH dengan koma (mis. 80, 85, 90)
        </span>
      </div>

      {feedback && (
        <div className="no-print p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs font-medium text-emerald-800">
          {feedback}
        </div>
      )}

      {/* Grades Spreadsheet Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {computedRows.length === 0 ? (
          <div className="p-10 text-center">
            <Users className="w-8 h-8 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-700">
              Belum ada siswa aktif pada kelas ini
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                  <th className="py-3 px-3 w-10">No</th>
                  <th className="py-3 px-3 min-w-[170px]">Siswa</th>
                  <th className="py-3 px-2 text-center w-20">
                    Formatif ({settings.weightFormatif}%)
                  </th>
                  <th className="py-3 px-2 min-w-[140px]">
                    Latihan ({settings.weightLatihan}%)
                  </th>
                  <th className="py-3 px-2 min-w-[140px]">
                    UH ({settings.weightUH}%)
                  </th>
                  <th className="py-3 px-2 text-center w-20">
                    STS ({settings.weightSTS}%)
                  </th>
                  <th className="py-3 px-2 text-center w-20">
                    SAS ({settings.weightSAS}%)
                  </th>
                  <th className="py-3 px-3 text-right w-24">Nilai Rapor</th>
                  <th className="py-3 px-3 w-36">Status &amp; Predikat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {computedRows.map((row, idx) => (
                  <tr key={row.studentId} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3">
                      <p className="font-medium text-slate-900 text-sm">
                        {row.studentName}
                      </p>
                      <p className="font-mono tabular-nums text-slate-500">
                        {row.nis}
                      </p>
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={row.formatifScore}
                        onChange={(e) => {
                          const val = clampScore(Number(e.target.value));
                          setRows((prev) =>
                            prev.map((r) =>
                              r.studentId === row.studentId
                                ? { ...r, formatifScore: val }
                                : r
                            )
                          );
                        }}
                        className="w-16 px-1.5 py-1 text-center font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:border-teal-700"
                      />
                    </td>
                    <td className="py-2.5 px-2">
                      <input
                        type="text"
                        value={row.latihanInput}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r) =>
                              r.studentId === row.studentId
                                ? { ...r, latihanInput: e.target.value }
                                : r
                            )
                          )
                        }
                        placeholder="80, 85"
                        className="w-full px-2 py-1 font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:border-teal-700"
                      />
                      <p className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                        Rata: {row.avgLatihan}
                      </p>
                    </td>
                    <td className="py-2.5 px-2">
                      <input
                        type="text"
                        value={row.uhInput}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r) =>
                              r.studentId === row.studentId
                                ? { ...r, uhInput: e.target.value }
                                : r
                            )
                          )
                        }
                        placeholder="78, 84"
                        className="w-full px-2 py-1 font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:border-teal-700"
                      />
                      <p className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                        Rata: {row.avgUH}
                      </p>
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={row.stsScore}
                        onChange={(e) => {
                          const val = clampScore(Number(e.target.value));
                          setRows((prev) =>
                            prev.map((r) =>
                              r.studentId === row.studentId
                                ? { ...r, stsScore: val }
                                : r
                            )
                          );
                        }}
                        className="w-16 px-1.5 py-1 text-center font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:border-teal-700"
                      />
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={row.sasScore}
                        onChange={(e) => {
                          const val = clampScore(Number(e.target.value));
                          setRows((prev) =>
                            prev.map((r) =>
                              r.studentId === row.studentId
                                ? { ...r, sasScore: val }
                                : r
                            )
                          );
                        }}
                        className="w-16 px-1.5 py-1 text-center font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:border-teal-700"
                      />
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-sm text-slate-900">
                      {row.finalScore.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-3">
                      <p
                        className={`font-semibold ${
                          row.predikat.tuntas ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {row.predikat.tuntas ? 'Tuntas' : 'Belum Tuntas'}
                      </p>
                      <p className="text-[11px] text-slate-500">{row.predikat.label}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Print Signature Footer */}
      <div className="hidden print:grid grid-cols-2 gap-12 mt-12 pt-6 text-xs text-slate-800">
        <div>
          <p>Mengetahui,</p>
          <p>Kepala {settings.schoolName}</p>
          <div className="h-16" />
          <p className="font-semibold underline">{settings.principalName}</p>
          <p>NIP. {settings.principalNip}</p>
        </div>
        <div className="text-right">
          <p>Guru Mata Pelajaran</p>
          <p>{currentSubject?.name || '-'}</p>
          <div className="h-16" />
          <p className="font-semibold underline">
            ........................................
          </p>
        </div>
      </div>
    </div>
  );
}
