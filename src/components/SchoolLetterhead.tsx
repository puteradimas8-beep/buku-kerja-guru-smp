import { useSchoolData } from '@/src/contexts/SchoolDataContext';

/**
 * Official school letterhead (Kop Surat) displaying the Kabupaten Pringsewu emblem on the left,
 * centered school identity block, no right logo, and a classic double horizontal border underneath.
 */
export function SchoolLetterhead() {
  const { settings } = useSchoolData();

  const governmentName =
    settings.governmentName?.trim() || 'PEMERINTAH KABUPATEN PRINGSEWU';
  const departmentName =
    settings.departmentName?.trim() || 'DINAS PENDIDIKAN DAN KEBUDAYAAN';
  const schoolName =
    settings.schoolName?.trim() || 'UPT SMP NEGERI 2 AMBARAWA';
  const npsn = settings.npsn?.trim() || '10810278';
  const nss = settings.nss?.trim() || '201120623099';
  const schoolEmail = settings.schoolEmail?.trim() || 'smpnduaambarawa@gmail.com';
  const schoolAddress =
    settings.schoolAddress?.trim() ||
    'Jl Soekarno Hatta No 1 Sumbersari Kresnomulyo Ambarawa Kode Pos 35376';

  return (
    <div className="mb-5">
      <div className="flex items-center justify-between gap-3 sm:gap-5 px-1 sm:px-2 pb-2.5">
        {/* Left Emblem: Official Kabupaten Pringsewu Logo */}
        <div className="shrink-0 w-14 h-16 sm:w-16 sm:h-[74px] flex items-center justify-center">
          <img
            src="/assets/aistudio/kab-pringsewu_87216b31.png"
            alt="Logo Kabupaten Pringsewu"
            className="w-full h-full object-contain"
          />
        </div>

        {/* Center Official School Identity */}
        <div className="flex-1 text-center text-slate-950 leading-tight">
          <p className="text-xs sm:text-[15px] font-bold tracking-wide uppercase">
            {governmentName}
          </p>
          <p className="text-xs sm:text-[15px] font-bold tracking-wide uppercase mt-0.5">
            {departmentName}
          </p>
          <p className="text-sm sm:text-lg font-extrabold tracking-wide uppercase mt-0.5">
            {schoolName}
          </p>
          <p className="text-[10px] sm:text-xs text-slate-800 mt-1 tabular-nums">
            <span className="font-medium">NPSN :</span> {npsn}
            <span className="mx-2 sm:mx-3" />
            <span className="font-medium">NSS :</span> {nss}
            <span className="mx-2 sm:mx-3" />
            <span className="font-medium">Email :</span>{' '}
            <span className="underline decoration-slate-400">{schoolEmail}</span>
          </p>
          <p className="text-[10px] sm:text-xs text-slate-800 mt-0.5">
            <span className="font-medium">Alamat :</span> {schoolAddress}
          </p>
        </div>

        {/* Right balance spacer (no right logo) so centered Kop lines align with page center */}
        <div className="hidden sm:block shrink-0 w-16" aria-hidden="true" />
      </div>

      {/* Classic Double Horizontal Rule */}
      <div className="border-t-[3px] border-slate-950" />
      <div className="mt-[2px] border-b border-slate-950" />
    </div>
  );
}
