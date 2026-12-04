import { useState } from 'react';
import {
  Activity,
  BookOpen,
  CalendarClock,
  CheckSquare,
  ClipboardCheck,
  Database,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Sliders,
  Users,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from '@/src/contexts/AuthContext';
import { SchoolDataProvider, useSchoolData } from '@/src/contexts/SchoolDataContext';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { LoginView } from '@/src/components/LoginView';
import { GuruDashboard } from '@/src/components/guru/GuruDashboard';
import { ScheduleView } from '@/src/components/guru/ScheduleView';
import { AttendanceView } from '@/src/components/guru/AttendanceView';
import { JournalView } from '@/src/components/guru/JournalView';
import { CurriculumProgressView } from '@/src/components/guru/CurriculumProgressView';
import { FormativeView } from '@/src/components/guru/FormativeView';
import { GradesReportView } from '@/src/components/guru/GradesReportView';
import { AdminMonitoringView } from '@/src/components/admin/AdminMonitoringView';
import { AdminUsersView } from '@/src/components/admin/AdminUsersView';
import { AdminMasterDataView } from '@/src/components/admin/AdminMasterDataView';
import { AdminCurriculumSettingsView } from '@/src/components/admin/AdminCurriculumSettingsView';
import type {
  AdminNavSection,
  GuruNavSection,
  QuickContextIntent,
} from '@/src/types';

const GURU_NAV: Array<{ id: GuruNavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'schedule', label: 'Jadwal Mengajar', icon: CalendarClock },
  { id: 'attendance', label: 'Daftar Hadir', icon: ClipboardCheck },
  { id: 'journal', label: 'Agenda Mengajar', icon: FileText },
  { id: 'progress', label: 'Progres Materi', icon: BookOpen },
  { id: 'formative', label: 'Nilai Formatif', icon: CheckSquare },
  { id: 'grades', label: 'Nilai & Rapor', icon: GraduationCap },
];

const ADMIN_NAV: Array<{ id: AdminNavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'monitoring', label: 'Monitoring Guru', icon: Activity },
  { id: 'users', label: 'Data Pengguna', icon: Users },
  { id: 'master', label: 'Data Master', icon: Database },
  { id: 'curriculum', label: 'Struktur Kurikulum', icon: Sliders },
];

function WorkspaceShell() {
  const {
    firebaseUser,
    profile,
    isAuthReady,
    isLoadingAuth,
    isAdmin,
    viewMode,
    setViewMode,
    signOut,
  } = useAuth();
  const { settings, loadingData } = useSchoolData();

  const [guruSection, setGuruSection] = useState<GuruNavSection>('dashboard');
  const [adminSection, setAdminSection] = useState<AdminNavSection>('monitoring');
  const [quickIntent, setQuickIntent] = useState<QuickContextIntent | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!isAuthReady || isLoadingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-teal-700 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-600">
            Memeriksa sesi pengguna...
          </p>
        </div>
      </div>
    );
  }

  if (!firebaseUser || !profile) {
    return <LoginView />;
  }

  const handleGuruNavigate = (
    section: GuruNavSection,
    intent?: QuickContextIntent
  ) => {
    setQuickIntent(intent ?? null);
    setGuruSection(section);
    setMobileMenuOpen(false);
  };

  const handleAdminNavigate = (section: AdminNavSection) => {
    setAdminSection(section);
    setMobileMenuOpen(false);
  };

  const activeTitle =
    viewMode === 'admin'
      ? ADMIN_NAV.find((n) => n.id === adminSection)?.label || 'Admin'
      : GURU_NAV.find((n) => n.id === guruSection)?.label || 'Dashboard';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden no-print"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`no-print fixed lg:static inset-y-0 left-0 z-40 w-[264px] bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Buku Kerja Guru
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Role Mode Switcher (Admin only) */}
        {isAdmin && (
          <div className="p-4 border-b border-slate-200">
            <p className="text-[11px] font-medium text-slate-500 mb-2">
              Mode Ruang Kerja
            </p>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('admin')}
                className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'admin'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => setViewMode('guru')}
                className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'guru'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Guru
              </button>
            </div>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {viewMode === 'admin' && isAdmin
            ? ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                const active = adminSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleAdminNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })
            : GURU_NAV.map((item) => {
                const Icon = item.icon;
                const active = guruSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleGuruNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
        </nav>

        {/* Sidebar School Info Footer */}
        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          <p className="font-semibold text-slate-800 truncate">
            {settings.schoolName}
          </p>
          <p className="tabular-nums">
            TA {settings.academicYear} · Sem. {settings.semester}
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract */}
        <header className="no-print h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-md cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">
                {viewMode === 'admin' ? 'Kurikulum Admin' : 'Buku Kerja Guru'}
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {activeTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-semibold text-slate-900 truncate max-w-[200px]">
                {profile.displayName}
              </p>
              <p className="text-[11px] text-slate-500">
                {profile.role === 'admin' ? 'Admin Kurikulum' : 'Guru Mapel'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </header>

        {/* Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto print-container">
          {loadingData ? (
            <div className="space-y-4">
              <div className="h-8 w-64 bg-slate-200/70 rounded animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="h-24 bg-white border border-slate-200 rounded-lg animate-pulse" />
                <div className="h-24 bg-white border border-slate-200 rounded-lg animate-pulse" />
                <div className="h-24 bg-white border border-slate-200 rounded-lg animate-pulse" />
                <div className="h-24 bg-white border border-slate-200 rounded-lg animate-pulse" />
              </div>
              <div className="h-64 bg-white border border-slate-200 rounded-lg animate-pulse" />
            </div>
          ) : viewMode === 'admin' && isAdmin ? (
            <>
              {adminSection === 'monitoring' && <AdminMonitoringView />}
              {adminSection === 'users' && <AdminUsersView />}
              {adminSection === 'master' && <AdminMasterDataView />}
              {adminSection === 'curriculum' && <AdminCurriculumSettingsView />}
            </>
          ) : (
            <>
              {guruSection === 'dashboard' && (
                <GuruDashboard onNavigate={handleGuruNavigate} />
              )}
              {guruSection === 'schedule' && (
                <ScheduleView onNavigate={handleGuruNavigate} />
              )}
              {guruSection === 'attendance' && (
                <AttendanceView initialIntent={quickIntent} />
              )}
              {guruSection === 'journal' && (
                <JournalView initialIntent={quickIntent} />
              )}
              {guruSection === 'progress' && <CurriculumProgressView />}
              {guruSection === 'formative' && <FormativeView />}
              {guruSection === 'grades' && <GradesReportView />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SchoolDataProvider>
          <WorkspaceShell />
        </SchoolDataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
