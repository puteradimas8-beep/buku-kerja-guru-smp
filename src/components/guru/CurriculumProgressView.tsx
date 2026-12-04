import { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import { useSchoolData } from '@/src/contexts/SchoolDataContext';
import { ContextFilterBar } from '@/src/components/ContextFilterBar';
import { makeId, todayIsoDate } from '@/src/lib/validation';
import type { CurriculumLevel } from '@/src/types';

export function CurriculumProgressView() {
  const {
    classes,
    subjects,
    curriculumItems,
    curriculumProgress,
    saveCurriculumItem,
    deleteCurriculumItem,
    toggleCurriculumProgress,
  } = useSchoolData();

  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [addingParent, setAddingParent] = useState<{
    level: CurriculumLevel;
    parentId: string;
  } | null>(null);
  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [savingNode, setSavingNode] = useState(false);

  useEffect(() => {
    if (!classId && classes.length > 0) setClassId(classes[0].id);
  }, [classes, classId]);

  useEffect(() => {
    if (!subjectId && subjects.length > 0) setSubjectId(subjects[0].id);
  }, [subjects, subjectId]);

  const currentClass = classes.find((c) => c.id === classId);
  const currentSubject = subjects.find((s) => s.id === subjectId);
  const activeGrade = currentClass?.grade ?? 7;

  const nodesForSubjectGrade = useMemo(
    () =>
      curriculumItems
        .filter((i) => i.subjectId === subjectId && i.grade === activeGrade)
        .sort((a, b) => a.order - b.order || a.code.localeCompare(b.code)),
    [curriculumItems, subjectId, activeGrade]
  );

  const babs = useMemo(
    () => nodesForSubjectGrade.filter((n) => n.level === 'bab'),
    [nodesForSubjectGrade]
  );
  const subBabs = useMemo(
    () => nodesForSubjectGrade.filter((n) => n.level === 'sub_bab'),
    [nodesForSubjectGrade]
  );
  const subSubBabs = useMemo(
    () => nodesForSubjectGrade.filter((n) => n.level === 'sub_sub_bab'),
    [nodesForSubjectGrade]
  );

  const isCompleted = (cid: string, itemId: string) =>
    curriculumProgress.some(
      (p) =>
        p.classId === cid &&
        p.subjectId === subjectId &&
        p.itemId === itemId &&
        p.completed
    );

  const getCompletedDate = (cid: string, itemId: string) =>
    curriculumProgress.find(
      (p) =>
        p.classId === cid &&
        p.subjectId === subjectId &&
        p.itemId === itemId &&
        p.completed
    )?.completedDate || '';

  // Overall progress for current class
  const totalLeaves = subSubBabs.length;
  const completedLeaves = subSubBabs.filter((l) => isCompleted(classId, l.id)).length;
  const overallPct =
    totalLeaves > 0 ? Math.round((completedLeaves / totalLeaves) * 100) : 0;

  // Parallel classes of same grade
  const parallelClasses = useMemo(
    () =>
      classes
        .filter((c) => c.grade === activeGrade)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [classes, activeGrade]
  );

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: prev[id] === undefined ? false : !prev[id],
    }));
  };

  const isExpanded = (id: string) => expandedIds[id] !== false;

  const handleAddNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingParent || !subjectId || newTitle.trim().length < 2) return;
    setSavingNode(true);
    try {
      const siblings = nodesForSubjectGrade.filter(
        (n) =>
          n.level === addingParent.level && n.parentId === addingParent.parentId
      );
      await saveCurriculumItem({
        id: makeId('cur'),
        subjectId,
        grade: activeGrade,
        level: addingParent.level,
        parentId: addingParent.parentId,
        code: newCode.trim() || `${siblings.length + 1}`,
        title: newTitle.trim(),
        order: siblings.length + 1,
      });
      setNewCode('');
      setNewTitle('');
      setAddingParent(null);
    } finally {
      setSavingNode(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Progres Materi Kurikulum (Hingga Sub dari Sub Bab)
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Centang poin spesifik yang telah diajarkan untuk memastikan kesetaraan materi antar kelas paralel.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setAddingParent({ level: 'bab', parentId: '' })
          }
          disabled={!subjectId}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Tambah Bab Baru
        </button>
      </div>

      <ContextFilterBar
        selectedClassId={classId}
        onChangeClassId={setClassId}
        selectedSubjectId={subjectId}
        onChangeSubjectId={setSubjectId}
        extraContent={
          <div className="text-right">
            <p className="text-xs text-slate-500">
              Progres Kelas {currentClass?.name || '-'} (Tingkat {activeGrade})
            </p>
            <p className="text-lg font-bold text-teal-800 font-mono tabular-nums">
              {overallPct}% ({completedLeaves}/{totalLeaves} Poin)
            </p>
          </div>
        }
      />

      {/* Parallel Class Comparison Bar */}
      {parallelClasses.length > 1 && totalLeaves > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs font-semibold text-slate-700 mb-3">
            Perbandingan Ketercapaian Kelas Paralel Tingkat {activeGrade} — {currentSubject?.name}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {parallelClasses.map((pc) => {
              const done = subSubBabs.filter((l) => isCompleted(pc.id, l.id)).length;
              const pct = Math.round((done / totalLeaves) * 100);
              const isSelected = pc.id === classId;
              return (
                <button
                  key={pc.id}
                  type="button"
                  onClick={() => setClassId(pc.id)}
                  className={`text-left p-3 rounded-md border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-teal-700 bg-teal-50/40'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-900">
                      Kelas {pc.name}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {pct}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-700"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Add Node Inline Form */}
      {addingParent && (
        <form
          onSubmit={(e) => void handleAddNode(e)}
          className="bg-white border border-teal-300 rounded-lg p-5 space-y-3"
        >
          <p className="text-xs font-semibold text-teal-800">
            Tambah{' '}
            {addingParent.level === 'bab'
              ? 'Bab Utama'
              : addingParent.level === 'sub_bab'
              ? 'Sub Bab'
              : 'Sub dari Sub Bab (Poin Spesifik)'}{' '}
            — {currentSubject?.name} Kelas {activeGrade}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              maxLength={24}
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder={
                addingParent.level === 'bab'
                  ? 'Bab 3'
                  : addingParent.level === 'sub_bab'
                  ? '3.1'
                  : '3.1.1'
              }
              className="px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-700"
            />
            <input
              type="text"
              required
              minLength={2}
              maxLength={240}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Judul materi / kompetensi..."
              className="sm:col-span-3 px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-700"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddingParent(null)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingNode}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md cursor-pointer"
            >
              {savingNode ? 'Menyimpan...' : 'Simpan Materi'}
            </button>
          </div>
        </form>
      )}

      {/* 3-Level Curriculum Tree View */}
      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
        {babs.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              Belum ada pemetaan kurikulum untuk {currentSubject?.name || 'mapel ini'} Tingkat {activeGrade}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Klik &ldquo;Tambah Bab Baru&rdquo; di kanan atas untuk mulai menyusun pohon materi.
            </p>
          </div>
        ) : (
          babs.map((bab) => {
            const childSubs = subBabs.filter((s) => s.parentId === bab.id);
            const babLeaves = subSubBabs.filter((l) =>
              childSubs.some((s) => s.id === l.parentId)
            );
            const babDone = babLeaves.filter((l) => isCompleted(classId, l.id)).length;
            const babPct =
              babLeaves.length > 0
                ? Math.round((babDone / babLeaves.length) * 100)
                : 0;
            const expanded = isExpanded(bab.id);

            return (
              <div key={bab.id} className="p-4 sm:p-5">
                {/* Level 1: Bab */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleExpand(bab.id)}
                    className="flex items-center gap-2 text-left cursor-pointer"
                  >
                    {expanded ? (
                      <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                    <span className="text-sm font-bold text-slate-900">
                      {bab.code}: {bab.title}
                    </span>
                  </button>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono tabular-nums text-slate-600">
                      {babPct}% ({babDone}/{babLeaves.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setAddingParent({ level: 'sub_bab', parentId: bab.id })
                      }
                      className="text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer whitespace-nowrap"
                    >
                      + Sub Bab
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteCurriculumItem(bab.id)}
                      title="Hapus Bab"
                      className="text-slate-400 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Level 2: Sub Bab */}
                {expanded && (
                  <div className="mt-3 ml-5 pl-4 border-l border-slate-200 space-y-4">
                    {childSubs.length === 0 ? (
                      <p className="text-xs text-slate-400 py-1">
                        Belum ada Sub Bab. Klik &ldquo;+ Sub Bab&rdquo; untuk menambahkan.
                      </p>
                    ) : (
                      childSubs.map((sub) => {
                        const leaves = subSubBabs.filter(
                          (l) => l.parentId === sub.id
                        );
                        const subDone = leaves.filter((l) =>
                          isCompleted(classId, l.id)
                        ).length;
                        const subExpanded = isExpanded(sub.id);

                        return (
                          <div key={sub.id}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => toggleExpand(sub.id)}
                                className="flex items-center gap-1.5 text-left cursor-pointer"
                              >
                                {subExpanded ? (
                                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                                ) : (
                                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                                )}
                                <span className="text-sm font-semibold text-slate-800">
                                  {sub.code} {sub.title}
                                </span>
                              </button>

                              <div className="flex items-center gap-3">
                                <span className="text-xs font-mono tabular-nums text-slate-500">
                                  {subDone}/{leaves.length} poin
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setAddingParent({
                                      level: 'sub_sub_bab',
                                      parentId: sub.id,
                                    })
                                  }
                                  className="text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer whitespace-nowrap"
                                >
                                  + Sub dari Sub Bab
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void deleteCurriculumItem(sub.id)}
                                  title="Hapus Sub Bab"
                                  className="text-slate-400 hover:text-red-700 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Level 3: Sub dari Sub Bab (Interactive Checklist) */}
                            {subExpanded && (
                              <div className="mt-2 ml-5 space-y-1.5">
                                {leaves.length === 0 ? (
                                  <p className="text-xs text-slate-400 py-1">
                                    Belum ada poin Sub dari Sub Bab.
                                  </p>
                                ) : (
                                  leaves.map((leaf) => {
                                    const checked = isCompleted(classId, leaf.id);
                                    const doneDate = getCompletedDate(classId, leaf.id);
                                    return (
                                      <div
                                        key={leaf.id}
                                        className="flex items-center justify-between gap-3 py-1.5 px-2.5 rounded hover:bg-slate-50 transition-colors"
                                      >
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void toggleCurriculumProgress({
                                              classId,
                                              subjectId,
                                              itemId: leaf.id,
                                              completed: !checked,
                                              completedDate: todayIsoDate(),
                                            })
                                          }
                                          className="flex items-start gap-2.5 text-left cursor-pointer flex-1"
                                        >
                                          {checked ? (
                                            <CheckSquare className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                                          ) : (
                                            <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                          )}
                                          <span
                                            className={`text-sm ${
                                              checked
                                                ? 'text-slate-900 font-medium'
                                                : 'text-slate-700'
                                            }`}
                                          >
                                            <span className="font-mono text-xs text-slate-500 mr-1.5">
                                              {leaf.code}
                                            </span>
                                            {leaf.title}
                                          </span>
                                        </button>

                                        <div className="flex items-center gap-3 shrink-0">
                                          {checked && doneDate && (
                                            <span className="text-xs font-mono tabular-nums text-emerald-700">
                                              Tuntas · {doneDate}
                                            </span>
                                          )}
                                          <button
                                            type="button"
                                            onClick={() => void deleteCurriculumItem(leaf.id)}
                                            title="Hapus poin"
                                            className="text-slate-300 hover:text-red-700 cursor-pointer"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
