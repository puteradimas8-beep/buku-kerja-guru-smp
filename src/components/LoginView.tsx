import { useState } from 'react';
import { BookOpen, CheckSquare, FileSpreadsheet, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';

export function LoginView() {
  const { signInWithGoogle, authError, isLoadingAuth } = useAuth();
  const [imgError, setImgError] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Column: Sign-In & Overview */}
      <div className="flex-1 flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-white border-b lg:border-b-0 lg:border-r border-slate-200">
        <div className="flex items-center justify-between gap-4">
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Buku Kerja Guru
          </span>
          <span className="text-xs text-slate-500 whitespace-nowrap">
            Administrasi SMP Terpadu
          </span>
        </div>

        <div className="max-w-lg my-12 lg:my-0">
          <p className="text-xs font-medium text-teal-700 mb-3">
            Sistem Multi-User · Admin Kurikulum &amp; Guru Mata Pelajaran
          </p>
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-4 leading-tight"
            style={{ textWrap: 'balance' }}
          >
            Buku Kerja Harian &amp; Rekap Penilaian Guru SMP
          </h1>
          <p className="text-base text-slate-600 leading-relaxed mb-8">
            Kelola jadwal mengajar, presensi kelas, jurnal agenda, ketercapaian
            kurikulum hingga sub-sub bab, ceklis formatif, dan kalkulasi rapor
            otomatis dalam satu basis data terpusat.
          </p>

          {authError && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={isLoadingAuth}
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center justify-center gap-3 w-full sm:w-auto px-6 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            {isLoadingAuth ? 'Memeriksa Sesi...' : 'Masuk dengan Akun Google'}
          </button>

          <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Admin Kurikulum
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Atur master kelas, siswa, mapel, bobot rapor, jadwal, dan
                  supervisi guru.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckSquare className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Guru Mata Pelajaran
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Catat absensi, jurnal mengajar, progres materi, ceklis
                  formatif, dan rapor.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <BookOpen className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Pohon Materi 3 Tingkat
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Pantau kesetaraan materi Bab hingga Sub dari Sub Bab antar
                  kelas paralel.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <FileSpreadsheet className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Siap Cetak &amp; Ekspor
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Unduh format Excel (.xlsx) dan cetak dokumen resmi PDF untuk
                  supervisi.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-500">
          Penyimpanan tersinkronisasi real-time · Hak akses terpisah Admin &amp; Guru
        </div>
      </div>

      {/* Right Column: Editorial Desk Image */}
      <div className="lg:w-[46%] relative bg-slate-900 min-h-[320px] lg:min-h-screen overflow-hidden">
        {!imgError ? (
          <img
            src="/src/assets/images/smp_academic_desk_1795231476234.jpg"
            alt="Meja kerja guru SMP dengan buku agenda mengajar dan buku mata pelajaran"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover lg:absolute lg:inset-0"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-800 to-teal-950 flex items-center justify-center p-12">
            <BookOpen className="w-16 h-16 text-teal-400/60" />
          </div>
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent"
          aria-hidden="true"
        />
        <div className="absolute bottom-0 left-0 right-0 p-8 sm:p-12 text-white">
          <p className="text-xs font-medium text-teal-200 mb-2">
            Efisiensi Pergantian Jam Pelajaran
          </p>
          <p className="text-lg sm:text-xl font-semibold leading-snug max-w-md">
            Dari jadwal harian langsung ke daftar hadir dan jurnal kelas dalam
            satu klik.
          </p>
        </div>
      </div>
    </div>
  );
}
