import { useSchoolData } from '@/src/contexts/SchoolDataContext';

interface PrintHeaderProps {
  title: string;
  subtitle?: string;
}

export function PrintHeader({ title, subtitle }: PrintHeaderProps) {
  const { settings, activeTeacherName } = useSchoolData();

  return (
    <div className="hidden print:block mb-6 pb-4 border-b-2 border-slate-900">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-slate-600">
            DOKUMEN ADMINISTRASI GURU
          </p>
          <h1 className="text-lg font-bold text-slate-900 mt-0.5">
            {settings.schoolName}
          </h1>
          <p className="text-xs text-slate-700 mt-0.5">
            Tahun Ajaran {settings.academicYear} · Semester {settings.semester}
          </p>
        </div>
        <div className="text-right text-xs text-slate-700">
          <p className="font-semibold text-slate-900">{title}</p>
          {subtitle && <p className="mt-0.5">{subtitle}</p>}
          <p className="mt-0.5">Guru Pengampu: {activeTeacherName}</p>
        </div>
      </div>
    </div>
  );
}
