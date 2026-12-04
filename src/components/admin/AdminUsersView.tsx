import { useState } from 'react';
import { Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { useSchoolData } from '@/src/contexts/SchoolDataContext';
import { makeId, normalizeTeacherName } from '@/src/lib/validation';
import type { Teacher, TeacherStatus, UserRole } from '@/src/types';

export function AdminUsersView() {
  const {
    teachers,
    teacherBindings,
    subjects,
    userProfiles,
    saveTeacher,
    deleteTeacher,
    updateUserRole,
  } = useSchoolData();

  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [editingTeacherUid, setEditingTeacherUid] = useState('');
  const [name, setName] = useState('');
  const [nip, setNip] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('guru');
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [status, setStatus] = useState<TeacherStatus>('aktif');
  const [saving, setSaving] = useState(false);

  const toggleSubject = (sid: string) => {
    setSelectedSubjectIds((prev) =>
      prev.includes(sid) ? prev.filter((id) => id !== sid) : [...prev, sid]
    );
  };

  const resetForm = () => {
    setEditingTeacherId(null);
    setEditingTeacherUid('');
    setName('');
    setNip('');
    setEmail('');
    setSelectedSubjectIds([]);
    setRole('guru');
    setStatus('aktif');
  };

  const startEditTeacher = (t: Teacher, boundEmail?: string) => {
    setEditingTeacherId(t.id);
    setEditingTeacherUid(t.uid || '');
    setName(normalizeTeacherName(t.name, boundEmail) || t.name);
    setNip(t.nip || '');
    setEmail(boundEmail || '');
    setRole(t.role);
    setSelectedSubjectIds(t.subjectIds || []);
    setStatus(t.status);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    setSaving(true);
    try {
      await saveTeacher(
        {
          id: editingTeacherId || makeId('tch'),
          name: name.trim(),
          nip: nip.trim(),
          role,
          subjectIds: selectedSubjectIds,
          status,
          uid: editingTeacherUid,
        },
        email.trim() || undefined
      );
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          Manajemen Pengguna &amp; Data Guru
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Kelola data guru, NIP, mata pelajaran yang diampu, serta tautan email Google untuk hak akses login.
        </p>
      </div>

      {/* Add Teacher Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            {editingTeacherId ? 'Edit Data Guru' : 'Tambah Data Guru / Akun Baru'}
          </h2>
          {editingTeacherId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Batal Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Nama Lengkap &amp; Gelar *
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Siti Aminah, S.Pd."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              NIP (Opsional)
            </label>
            <input
              type="text"
              maxLength={32}
              value={nip}
              onChange={(e) => setNip(e.target.value)}
              placeholder="19890321 201402 2 004"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-teal-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Email Akun Google (Untuk Login)
            </label>
            <input
              type="email"
              maxLength={200}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="guru@smp.belajar.id"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Hak Akses &amp; Status
            </label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="px-2.5 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="guru">Guru</option>
                <option value="admin">Admin</option>
              </select>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TeacherStatus)}
                className="px-2.5 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-700 mb-2">
            Mata Pelajaran yang Diampu
          </p>
          <div className="flex flex-wrap gap-2">
            {subjects.length === 0 ? (
              <span className="text-xs text-slate-400">
                Belum ada mata pelajaran. Tambahkan di menu Struktur Kurikulum.
              </span>
            ) : (
              subjects.map((sub) => {
                const selected = selectedSubjectIds.includes(sub.id);
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => toggleSubject(sub.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {sub.name}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-md transition-colors cursor-pointer"
          >
            {editingTeacherId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {saving
              ? 'Menyimpan...'
              : editingTeacherId
              ? 'Simpan Perubahan Guru'
              : 'Simpan Data Guru'}
          </button>
        </div>
      </form>

      {/* Teachers Directory Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            Daftar Guru Terdaftar ({teachers.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Nama Guru</th>
                <th className="py-3 px-4">NIP</th>
                <th className="py-3 px-4">Email Login Tertaut</th>
                <th className="py-3 px-4">Mata Pelajaran</th>
                <th className="py-3 px-4">Hak Akses</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {teachers.map((t) => {
                const binding = teacherBindings.find((b) => b.teacherId === t.id);
                const subjectNames = t.subjectIds
                  .map((sid) => subjects.find((s) => s.id === sid)?.name || sid)
                  .join(', ');
                return (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-slate-900 text-sm">
                      {normalizeTeacherName(t.name, binding?.email) || t.name}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                      {t.nip || '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {binding?.email || '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {subjectNames || '-'}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {t.role === 'admin' ? 'Admin Kurikulum' : 'Guru'}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`font-medium ${
                          t.status === 'aktif' ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {t.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => startEditTeacher(t, binding?.email)}
                        title="Edit data guru"
                        className="p-1.5 text-slate-400 hover:text-teal-700 cursor-pointer mr-1"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteTeacher(t.id)}
                        title="Hapus guru"
                        className="p-1.5 text-slate-400 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Active Signed-in Accounts */}
      {userProfiles.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Akun Pengguna yang Pernah Login ({userProfiles.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Nama Akun</th>
                  <th className="py-2.5 px-4">Email Google</th>
                  <th className="py-2.5 px-4">Profil Guru Tertaut</th>
                  <th className="py-2.5 px-4">Hak Akses</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {userProfiles.map((u) => (
                  <tr key={u.uid}>
                    <td className="py-2.5 px-4 font-medium text-slate-900">
                      {normalizeTeacherName(u.displayName, u.email) || u.displayName}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">{u.email}</td>
                    <td className="py-2.5 px-4">
                      <select
                        value={u.teacherId}
                        onChange={(e) =>
                          void updateUserRole(
                            u.uid,
                            u.role,
                            e.target.value,
                            u.email
                          )
                        }
                        className="px-2 py-1 border border-slate-300 rounded bg-white text-xs"
                      >
                        <option value="">-- Belum ditautkan --</option>
                        {teachers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-4">
                      <select
                        value={u.role}
                        onChange={(e) =>
                          void updateUserRole(
                            u.uid,
                            e.target.value as UserRole,
                            u.teacherId,
                            u.email
                          )
                        }
                        className="px-2 py-1 border border-slate-300 rounded bg-white text-xs"
                      >
                        <option value="guru">Guru</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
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
