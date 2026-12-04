import { useEffect, useMemo, useState } from 'react';
import { CheckSquare, Save, Square, Users } from 'lucide-react';
import { useSchoolData } from '@/src/contexts/SchoolDataContext';
import { ContextFilterBar } from '@/src/components/ContextFilterBar';
import { clampScore, todayIsoDate } from '@/src/lib/validation';

interface DraftFormativeRow {
  studentId: string;
  studentName: string;
  nis: string;
  askQuestion: boolean;
  answerQuestion: boolean;
  expressOpinion: boolean;
  groupCollab: boolean;
  completeTask: boolean;
  score: number;
  note: string;
}

const INDICATORS: Array<{
  key: keyof Pick<
    DraftFormativeRow,
    'askQuestion' | 'answerQuestion' | 'expressOpinion' | 'groupCollab' | 'completeTask'
  >;
  label: string;
}> = [
  { key: 'askQuestion', label: 'Bertanya' },
  { key: 'answerQuestion', label: 'Menjawab' },
  { key: 'expressOpinion', label: 'Berpendapat' },
  { key: 'groupCollab', label: 'Kolaborasi' },
  { key: 'completeTask', label: 'Tugas Kelas' },
];

function calcFormativeScore(row: DraftFormativeRow): number {
  const count =
    (row.askQuestion ? 1 : 0) +
    (row.answerQuestion ? 1 : 0) +
    (row.expressOpinion ? 1 : 0) +
    (row.groupCollab ? 1 : 0) +
    (row.completeTask ? 1 : 0);
  return 50 + count * 10;
}

export function FormativeView() {
  const {
    classes,
    subjects,
    students,
    formativeSessions,
    fetchFormativeEntries,
    saveFormativeSession,
  } = useSchoolData();

  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [date, setDate] = useState(todayIsoDate());
  const [topic, setTopic] = useState('Observasi Keaktifan & Penalaran Kontekstual');

  const [rows, setRows] = useState<DraftFormativeRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!classId && classes.length > 0) setClassId(classes[0].id);
  }, [classes, classId]);

  useEffect(() => {
    if (!subjectId && subjects.length > 0) setSubjectId(subjects[0].id);
  }, [subjects, subjectId]);

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === classId && s.status === 'aktif')
        .sort((a, b) => a.name.localeCompare(b.name)),
    [students, classId]
  );

  const sessionId =
    classId && subjectId && date ? `frm_${date}_${classId}_${subjectId}` : '';

  useEffect(() => {
    let active = true;
    async function load() {
      if (!sessionId || classStudents.length === 0) {
        setRows([]);
        return;
      }
      setLoading(true);
      setSavedMsg(null);
      try {
        const existingHeader = formativeSessions.find((s) => s.id === sessionId);
        if (existingHeader) setTopic(existingHeader.topic);
        const existingEntries = existingHeader
          ? await fetchFormativeEntries(sessionId)
          : [];
        if (!active) return;
        const map = new Map(existingEntries.map((e) => [e.studentId, e]));
        setRows(
          classStudents.map((st) => {
            const saved = map.get(st.id);
            if (saved) {
              return {
                studentId: st.id,
                studentName: st.name,
                nis: st.nis,
                askQuestion: saved.askQuestion,
                answerQuestion: saved.answerQuestion,
                expressOpinion: saved.expressOpinion,
                groupCollab: saved.groupCollab,
                completeTask: saved.completeTask,
                score: saved.score,
                note: saved.note,
              };
            }
            return {
              studentId: st.id,
              studentName: st.name,
              nis: st.nis,
              askQuestion: false,
              answerQuestion: false,
              expressOpinion: false,
              groupCollab: true,
              completeTask: true,
              score: 70,
              note: '',
            };
          })
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [sessionId, classStudents, formativeSessions, fetchFormativeEntries]);

  const currentClass = classes.find((c) => c.id === classId);
  const currentSubject = subjects.find((s) => s.id === subjectId);

  const avgClassScore = useMemo(() => {
    if (!rows.length) return 0;
    return Math.round((rows.reduce((s, r) => s + r.score, 0) / rows.length) * 10) / 10;
  }, [rows]);

  const toggleIndicator = (
    studentId: string,
    key: keyof Pick<
      DraftFormativeRow,
      'askQuestion' | 'answerQuestion' | 'expressOpinion' | 'groupCollab' | 'completeTask'
    >
  ) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.studentId !== studentId) return r;
        const updated = { ...r, [key]: !r[key] };
        return { ...updated, score: calcFormativeScore(updated) };
      })
    );
  };

  const handleSave = async () => {
    if (!sessionId || !currentClass || !currentSubject || rows.length === 0) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      await saveFormativeSession({
        sessionId,
        date,
        classId,
        className: currentClass.name,
        subjectId,
        subjectName: currentSubject.name,
        topic: topic.trim() || 'Aktivitas Formatif Kelas',
        entries: rows,
      });
      setSavedMsg('Penilaian formatif & catatan keaktifan berhasil disimpan.');
    } finally {
      setSaving(false);
    }
  };

  const recentSessions = useMemo(
    () =>
      [...formativeSessions]
        .filter((s) => !classId || s.classId === classId)
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 6),
    [formativeSessions, classId]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          Daftar Nilai Formatif (Ceklis Aktivitas Siswa)
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Matriks observasi proses belajar: keaktifan bertanya, berpendapat, kolaborasi kelompok, dan catatan kualitatif.
        </p>
      </div>

      <ContextFilterBar
        selectedClassId={classId}
        onChangeClassId={setClassId}
        selectedSubjectId={subjectId}
        onChangeSubjectId={setSubjectId}
        date={date}
        onChangeDate={setDate}
        extraContent={
          <div className="text-right">
            <p className="text-xs text-slate-500">Rata-Rata Formatif Sesi</p>
            <p className="text-lg font-bold text-teal-800 font-mono tabular-nums">
              {avgClassScore}
            </p>
          </div>
        }
      />

      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex-1">
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            Topik / Aktivitas Pembelajaran
          </label>
          <input
            type="text"
            maxLength={240}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-700"
          />
        </div>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving || rows.length === 0}
          className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Menyimpan...' : 'Simpan Ceklis Formatif'}
        </button>
      </div>

      {savedMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs font-medium text-emerald-800">
          {savedMsg}
        </div>
      )}

      {/* Formative Checklist Matrix */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Memuat matriks formatif...
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center">
            <Users className="w-8 h-8 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-700">
              Belum ada siswa aktif pada kelas ini
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 w-10">No</th>
                  <th className="py-3 px-4">Nama Siswa</th>
                  {INDICATORS.map((ind) => (
                    <th key={ind.key} className="py-3 px-3 text-center whitespace-nowrap">
                      {ind.label}
                    </th>
                  ))}
                  <th className="py-3 px-3 text-center w-24">Skor</th>
                  <th className="py-3 px-4">Catatan Kualitatif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {rows.map((row, idx) => (
                  <tr key={row.studentId} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-4">
                      <p className="font-medium text-slate-900">{row.studentName}</p>
                      <p className="text-xs font-mono tabular-nums text-slate-500">
                        {row.nis}
                      </p>
                    </td>
                    {INDICATORS.map((ind) => {
                      const active = row[ind.key];
                      return (
                        <td key={ind.key} className="py-2.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => toggleIndicator(row.studentId, ind.key)}
                            aria-label={`${ind.label} ${row.studentName}`}
                            className="inline-flex items-center justify-center p-1 rounded hover:bg-slate-100 cursor-pointer"
                          >
                            {active ? (
                              <CheckSquare className="w-4 h-4 text-teal-700" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-300" />
                            )}
                          </button>
                        </td>
                      );
                    })}
                    <td className="py-2.5 px-3 text-center">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={row.score}
                        onChange={(e) => {
                          const val = clampScore(Number(e.target.value));
                          setRows((prev) =>
                            prev.map((r) =>
                              r.studentId === row.studentId
                                ? { ...r, score: val }
                                : r
                            )
                          );
                        }}
                        className="w-16 px-2 py-1 text-center text-xs font-mono tabular-nums font-semibold border border-slate-300 rounded focus:outline-none focus:border-teal-700"
                      />
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="text"
                        maxLength={300}
                        value={row.note}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r) =>
                              r.studentId === row.studentId
                                ? { ...r, note: e.target.value }
                                : r
                            )
                          )
                        }
                        placeholder="Catatan pencapaian siswa..."
                        className="w-full min-w-[200px] px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded focus:outline-none focus:border-teal-700"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {recentSessions.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Riwayat Observasi Formatif (Kelas {currentClass?.name})
            </h2>
          </div>
          <div className="divide-y divide-slate-200 text-xs">
            {recentSessions.map((ses) => (
              <button
                key={ses.id}
                type="button"
                onClick={() => {
                  setDate(ses.date);
                  setSubjectId(ses.subjectId);
                }}
                className="w-full px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 text-left cursor-pointer"
              >
                <div>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {ses.date}
                  </span>
                  <span className="mx-2 text-slate-300">·</span>
                  <span className="font-medium text-slate-800">{ses.topic}</span>
                </div>
                <span className="font-mono tabular-nums text-teal-800 font-semibold shrink-0">
                  Rata-rata: {ses.averageScore}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
