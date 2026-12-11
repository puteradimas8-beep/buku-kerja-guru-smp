import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  AttendanceEntry,
  AttendanceRecord,
  SchoolSettings,
  StudentGrade,
  TeachingJournal,
} from '@/src/types';
import { computeAverage, formatIndonesianFullDate, getPredikat } from './validation';

export function exportGradesToExcel(params: {
  className: string;
  subjectName: string;
  kkm: number;
  settings: SchoolSettings;
  rows: Array<{
    nis: string;
    studentName: string;
    formatifScore: number;
    latihanScores: number[];
    uhScores: number[];
    stsScore: number;
    sasScore: number;
    finalScore: number;
    notes: string;
  }>;
}): void {
  const data = params.rows.map((r, idx) => {
    const avgLatihan = computeAverage(r.latihanScores);
    const avgUH = computeAverage(r.uhScores);
    const predikat = getPredikat(r.finalScore, params.kkm);
    return {
      No: idx + 1,
      NIS: r.nis,
      'Nama Siswa': r.studentName,
      [`Formatif (${params.settings.weightFormatif}%)`]: r.formatifScore,
      [`Rata Latihan (${params.settings.weightLatihan}%)`]: avgLatihan,
      [`Rata UH (${params.settings.weightUH}%)`]: avgUH,
      [`STS (${params.settings.weightSTS}%)`]: r.stsScore,
      [`SAS (${params.settings.weightSAS}%)`]: r.sasScore,
      'Nilai Akhir Rapor': r.finalScore,
      KKM: params.kkm,
      Status: predikat.tuntas ? 'Tuntas' : 'Belum Tuntas',
      Predikat: predikat.label,
      Catatan: r.notes,
    };
  });

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `Rapor_${params.className}`);
  XLSX.writeFile(
    wb,
    `Nilai_Rapor_${params.className}_${params.subjectName.replace(/\s+/g, '_')}.xlsx`
  );
}

export interface MonthlyAttendanceExportRow {
  nis: string;
  nisn: string;
  name: string;
  gender: 'L' | 'P';
  days: Record<number, string>;
  totalS: number;
  totalI: number;
  totalA: number;
  note: string;
}

export interface AttendanceSheetExportData {
  colStart: number;
  columnDates: string[];
  monthlyRows: MonthlyAttendanceExportRow[];
}

function buildAttendanceSheetWorksheet(params: {
  titleSchool: string;
  acadYear: string;
  subjUpper: string;
  semUpper: string;
  clsUpper: string;
  colStart: number;
  columnDates: string[];
  monthlyRows: MonthlyAttendanceExportRow[];
}) {
  const dayNumbers = Array.from({ length: 31 }, (_, i) => params.colStart + i);
  const aoa: Array<Array<string | number>> = [
    ['DAFTAR HADIR SISWA'],
    [params.titleSchool],
    [`TAHUN AJARAN ${params.acadYear}`],
    [
      `MATA PELAJARAN : ${params.subjUpper}`,
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      `SEMESTER : ${params.semUpper}`,
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      params.clsUpper,
    ],
    [
      'NO',
      'NOMOR INDUK',
      '',
      'NAMA',
      'L/P',
      ...dayNumbers.map((d) => d),
      'JUMLAH',
      '',
      '',
      'KET',
    ],
    [
      '',
      'NIS',
      'NISN',
      '',
      '',
      ...dayNumbers.map((_, idx) => params.columnDates?.[idx] || ''),
      'S',
      'I',
      'A',
      '',
    ],
    ...params.monthlyRows.map((row, idx) => [
      idx + 1,
      row.nis,
      row.nisn || '-',
      row.name,
      row.gender,
      ...dayNumbers.map((d) => row.days[d] || ''),
      row.totalS || 0,
      row.totalI || 0,
      row.totalA || 0,
      row.note || '',
    ]),
  ];

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 39 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 39 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 39 } },
    { s: { r: 4, c: 0 }, e: { r: 5, c: 0 } }, // NO
    { s: { r: 4, c: 1 }, e: { r: 4, c: 2 } }, // NOMOR INDUK
    { s: { r: 4, c: 3 }, e: { r: 5, c: 3 } }, // NAMA
    { s: { r: 4, c: 4 }, e: { r: 5, c: 4 } }, // L/P
    { s: { r: 4, c: 36 }, e: { r: 4, c: 38 } }, // JUMLAH
    { s: { r: 4, c: 39 }, e: { r: 5, c: 39 } }, // KET
  ];
  ws['!cols'] = [
    { wch: 4 },
    { wch: 8 },
    { wch: 13 },
    { wch: 28 },
    { wch: 5 },
    ...dayNumbers.map(() => ({ wch: 3.2 })),
    { wch: 4 },
    { wch: 4 },
    { wch: 4 },
    { wch: 18 },
  ];
  return ws;
}

export function exportAttendanceToExcel(params: {
  month?: string;
  date?: string;
  className: string;
  subjectName: string;
  semester?: string;
  schoolName?: string;
  academicYear?: string;
  columnDates?: string[];
  monthlyRows?: MonthlyAttendanceExportRow[];
  sheets?: AttendanceSheetExportData[];
  entries?: AttendanceEntry[];
}): void {
  const sheetsToExport: AttendanceSheetExportData[] | null =
    params.sheets && params.sheets.length > 0
      ? params.sheets
      : params.monthlyRows
        ? [
            {
              colStart: 1,
              columnDates: params.columnDates || [],
              monthlyRows: params.monthlyRows,
            },
          ]
        : null;

  if (sheetsToExport) {
    const titleSchool = (params.schoolName || 'UPT SMP NEGERI 2 AMBARAWA').toUpperCase();
    const acadYear = params.academicYear || '-';
    const subjUpper = (params.subjectName || '-').toUpperCase();
    const semUpper = (params.semester || '-').toUpperCase();
    const clsUpper = `KELAS ${params.className}`.toUpperCase();

    const wb = XLSX.utils.book_new();
    sheetsToExport.forEach((sheet, idx) => {
      const ws = buildAttendanceSheetWorksheet({
        titleSchool,
        acadYear,
        subjUpper,
        semUpper,
        clsUpper,
        colStart: sheet.colStart,
        columnDates: sheet.columnDates,
        monthlyRows: sheet.monthlyRows,
      });
      const baseName = `ABSEN ${params.className}`;
      const sheetName =
        idx === 0 ? baseName.slice(0, 31) : `${baseName.slice(0, 25)} (${idx + 1})`;
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    });

    const periodTag = params.month || params.date || new Date().toISOString().slice(0, 7);
    XLSX.writeFile(wb, `Daftar_Hadir_${params.className.replace(/\s+/g, '_')}_${periodTag}.xlsx`);
    return;
  }

  const labelMap: Record<string, string> = {
    H: 'Hadir',
    S: 'Sakit',
    I: 'Izin',
    A: 'Alpa',
  };
  const data = (params.entries || []).map((e, idx) => ({
    No: idx + 1,
    NIS: e.nis,
    'Nama Siswa': e.studentName,
    Kode: e.status,
    Keterangan: labelMap[e.status] || e.status,
    'Catatan Khusus': e.note || '-',
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `Absensi_${params.className}`);
  XLSX.writeFile(wb, `Daftar_Hadir_${params.className}_${params.date || 'rekap'}.xlsx`);
}

export function exportAttendanceToPdf(params: {
  schoolName: string;
  academicYear: string;
  semester: string;
  className: string;
  subjectName: string;
  principalName: string;
  principalNip: string;
  teacherName: string;
  teacherNip: string;
  sheets: AttendanceSheetExportData[];
}): void {
  if (!params.sheets.length) return;

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 10;
  const centerX = pageWidth / 2;

  params.sheets.forEach((sheet, sheetIdx) => {
    if (sheetIdx > 0) {
      doc.addPage();
    }

    const dayNumbers = Array.from({ length: 31 }, (_, i) => sheet.colStart + i);
    const colEnd = sheet.colStart + 30;
    const schoolUpper = (params.schoolName || 'UPT SMP NEGERI 2 AMBARAWA').toUpperCase();
    const subjUpper = (params.subjectName || '-').toUpperCase();
    const semUpper = (params.semester || '-').toUpperCase();
    const clsLabel =
      params.sheets.length > 1
        ? `KELAS ${(params.className || '-').toUpperCase()} · LEMBAR ${sheetIdx + 1} (${sheet.colStart}–${colEnd})`
        : `KELAS ${(params.className || '-').toUpperCase()}`;

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('DAFTAR HADIR SISWA', centerX, 12.5, { align: 'center' });
    doc.setFontSize(9.5);
    doc.text(schoolUpper, centerX, 17, { align: 'center' });
    doc.text(`TAHUN AJARAN ${params.academicYear || '-'}`, centerX, 21.5, {
      align: 'center',
    });

    doc.setFontSize(8);
    doc.text(`MATA PELAJARAN : ${subjUpper}`, marginX, 27.5);
    doc.text(`SEMESTER : ${semUpper}`, centerX, 27.5, { align: 'center' });
    doc.text(clsLabel, pageWidth - marginX, 27.5, { align: 'right' });

    const headRow1 = [
      { content: 'NO', rowSpan: 2 },
      { content: 'NOMOR INDUK', colSpan: 2 },
      { content: 'NAMA', rowSpan: 2 },
      { content: 'L/P', rowSpan: 2 },
      ...dayNumbers.map((d) => String(d)),
      { content: 'JUMLAH', colSpan: 3 },
      { content: 'KET', rowSpan: 2 },
    ];

    const headRow2 = [
      'NIS',
      'NISN',
      ...dayNumbers.map((_, idx) => sheet.columnDates[idx] || ''),
      'S',
      'I',
      'A',
    ];

    const bodyRows = sheet.monthlyRows.map((row, idx) => [
      String(idx + 1),
      row.nis || '',
      row.nisn || '',
      (row.name || '').toUpperCase(),
      row.gender || '',
      ...dayNumbers.map((d) => row.days[d] || ''),
      row.totalS > 0 ? String(row.totalS) : '',
      row.totalI > 0 ? String(row.totalI) : '',
      row.totalA > 0 ? String(row.totalA) : '',
      row.note || '',
    ]);

    const columnStyles: Record<number, { cellWidth: number; halign: 'left' | 'center' | 'right' }> = {
      0: { cellWidth: 6, halign: 'center' },
      1: { cellWidth: 10, halign: 'center' },
      2: { cellWidth: 19, halign: 'center' },
      3: { cellWidth: 39, halign: 'left' },
      4: { cellWidth: 6, halign: 'center' },
    };
    for (let i = 0; i < 31; i++) {
      columnStyles[5 + i] = { cellWidth: 5.2, halign: 'center' };
    }
    columnStyles[36] = { cellWidth: 5, halign: 'center' };
    columnStyles[37] = { cellWidth: 5, halign: 'center' };
    columnStyles[38] = { cellWidth: 5, halign: 'center' };
    columnStyles[39] = { cellWidth: 20.8, halign: 'left' };

    autoTable(doc, {
      startY: 29.5,
      margin: { left: marginX, right: marginX, top: 10, bottom: 10 },
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 6.3,
        textColor: [15, 23, 42],
        lineColor: [15, 23, 42],
        lineWidth: 0.2,
        cellPadding: { top: 0.7, right: 0.4, bottom: 0.7, left: 0.4 },
        valign: 'middle',
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [248, 250, 252],
        textColor: [15, 23, 42],
        fontStyle: 'bold',
        fontSize: 6.2,
        halign: 'center',
        valign: 'middle',
        lineColor: [15, 23, 42],
        lineWidth: 0.2,
      },
      head: [headRow1, headRow2],
      body: bodyRows,
      columnStyles,
      didParseCell: (data) => {
        if (data.section === 'head' && data.row.index === 1 && data.column.index >= 5 && data.column.index <= 35) {
          data.cell.styles.fontSize = 5.1;
          data.cell.styles.cellPadding = { top: 0.6, right: 0.15, bottom: 0.6, left: 0.15 };
        }
        if (data.section === 'body' && data.column.index >= 5 && data.column.index <= 35) {
          const code = String(data.cell.raw || '');
          data.cell.styles.fontStyle = 'bold';
          if (code === 'H') {
            data.cell.styles.textColor = [6, 95, 70];
          } else if (code === 'S') {
            data.cell.styles.fillColor = [240, 249, 255];
            data.cell.styles.textColor = [7, 89, 133];
          } else if (code === 'I') {
            data.cell.styles.fillColor = [255, 251, 235];
            data.cell.styles.textColor = [146, 64, 14];
          } else if (code === 'A') {
            data.cell.styles.fillColor = [255, 241, 242];
            data.cell.styles.textColor = [190, 18, 60];
          }
        }
      },
    });

    const lastAutoTable = (doc as unknown as { lastAutoTable?: { finalY?: number } })
      .lastAutoTable;
    const tableEndY = lastAutoTable?.finalY ?? 150;
    let sigY = tableEndY + 5;
    if (sigY + 24 > pageHeight - 6) {
      doc.addPage();
      sigY = 16;
    }

    const leftSigX = marginX + 12;
    const rightSigX = 195;
    const principalName = params.principalName || '-';
    const principalNip = params.principalNip || '-';
    const teacherName = params.teacherName || '-';
    const teacherNip = params.teacherNip || '-';

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text('Mengetahui,', leftSigX, sigY);
    doc.text('Kepala Sekolah', leftSigX, sigY + 3.8);
    doc.text('Guru Mata Pelajaran', rightSigX, sigY + 3.8);

    const nameY = sigY + 17;
    doc.setFont('helvetica', 'bold');
    doc.text(principalName, leftSigX, nameY);
    doc.setLineWidth(0.25);
    doc.line(leftSigX, nameY + 0.7, leftSigX + doc.getTextWidth(principalName), nameY + 0.7);

    doc.text(teacherName, rightSigX, nameY);
    doc.line(rightSigX, nameY + 0.7, rightSigX + doc.getTextWidth(teacherName), nameY + 0.7);

    doc.setFont('helvetica', 'normal');
    doc.text(`NIP. ${principalNip}`, leftSigX, nameY + 3.8);
    doc.text(`NIP. ${teacherNip}`, rightSigX, nameY + 3.8);
  });

  doc.save(
    `Daftar_Hadir_${(params.className || 'Kelas').replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`
  );
}

export function exportJournalsToExcel(
  journals: TeachingJournal[],
  attendanceRecords: AttendanceRecord[] = []
): void {
  const statusMap: Record<string, string> = {
    terlaksana: 'Terlaksana',
    penugasan: 'Penugasan Mandiri',
    ditunda: 'Ditunda',
  };

  let dateCounter = 0;
  let lastDate = '';

  const data = journals.map((j) => {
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
        : attMatch?.totalPresent ?? '';
    const sick =
      typeof j.sickCount === 'number' && j.sickCount >= 0
        ? j.sickCount
        : attMatch?.totalSick ?? '';
    const permit =
      typeof j.permitCount === 'number' && j.permitCount >= 0
        ? j.permitCount
        : attMatch?.totalPermit ?? '';
    const absent =
      typeof j.absentCount === 'number' && j.absentCount >= 0
        ? j.absentCount
        : attMatch?.totalAbsent ?? '';

    const ketParts: string[] = [];
    if (j.status !== 'terlaksana') {
      ketParts.push(statusMap[j.status] || j.status);
    }
    if (j.reflection) {
      ketParts.push(j.reflection);
    }

    return {
      No: isNewDate ? dateCounter : '',
      'Hari / Tanggal': isNewDate ? formatIndonesianFullDate(j.date) : '',
      'Jam Ke-': j.periodLabel || String(j.periodSlot),
      Kelas: j.className,
      'Materi Pokok': j.topic,
      'Jumlah Hadir': present,
      S: sick,
      I: permit,
      A: absent,
      Keterangan: ketParts.join(' — ') || '-',
    };
  });

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Buku_Agenda_Guru');
  XLSX.writeFile(wb, `Buku_Agenda_Guru_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

async function loadImageAsDataUrl(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 200;
        canvas.height = img.naturalHeight || 200;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export interface JournalPdfRow {
  rowNo: string;
  dateLabel: string;
  periodLabel: string;
  className: string;
  topic: string;
  present?: number;
  sick?: number;
  permit?: number;
  absent?: number;
  keterangan: string;
}

export async function exportJournalsToPdf(params: {
  settings: SchoolSettings;
  teacherName: string;
  teacherNip: string;
  subjectLabel: string;
  rows: JournalPdfRow[];
}): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;

  const logoDataUrl = await loadImageAsDataUrl('/assets/aistudio/kab-pringsewu_87216b31.png');
  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', marginX + 6, 11, 16, 19);
  }

  const govName = (
    params.settings.governmentName?.trim() || 'PEMERINTAH KABUPATEN PRINGSEWU'
  ).toUpperCase();
  const deptName = (
    params.settings.departmentName?.trim() || 'DINAS PENDIDIKAN DAN KEBUDAYAAN'
  ).toUpperCase();
  const schoolName = (
    params.settings.schoolName?.trim() || 'UPT SMP NEGERI 2 AMBARAWA'
  ).toUpperCase();
  const npsn = params.settings.npsn?.trim() || '10810278';
  const nss = params.settings.nss?.trim() || '201120623099';
  const schoolEmail = params.settings.schoolEmail?.trim() || 'smpnduaambarawa@gmail.com';
  const schoolAddress =
    params.settings.schoolAddress?.trim() ||
    'Jl Soekarno Hatta No 1 Sumbersari Kresnomulyo Ambarawa Kode Pos 35376';

  const centerX = pageWidth / 2;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(govName, centerX, 14.5, { align: 'center' });
  doc.text(deptName, centerX, 19.2, { align: 'center' });
  doc.setFontSize(13.5);
  doc.text(schoolName, centerX, 24.4, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `NPSN : ${npsn}    NSS : ${nss}    Email : ${schoolEmail}`,
    centerX,
    29,
    { align: 'center' }
  );
  doc.text(`Alamat : ${schoolAddress}`, centerX, 32.8, { align: 'center' });

  // Official double horizontal rule
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.85);
  doc.line(marginX, 35.5, pageWidth - marginX, 35.5);
  doc.setLineWidth(0.3);
  doc.line(marginX, 36.7, pageWidth - marginX, 36.7);

  // Document Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('BUKU AGENDA GURU', centerX, 43.5, { align: 'center' });

  // Teacher & Subject Metadata Block
  const metaRows: Array<{ label: string; value: string; bold?: boolean }> = [
    { label: 'Nama Guru', value: params.teacherName || '-', bold: true },
    { label: 'NIP', value: params.teacherNip || '-' },
    { label: 'Mata Pelajaran', value: params.subjectLabel || '-' },
    { label: 'Semester', value: params.settings.semester || '-' },
    { label: 'Tahun Pelajaran', value: params.settings.academicYear || '-' },
  ];

  let metaY = 50;
  doc.setFontSize(9.5);
  for (const item of metaRows) {
    doc.setFont('helvetica', 'normal');
    doc.text(item.label, marginX, metaY);
    doc.text(':', marginX + 33, metaY);
    doc.setFont('helvetica', item.bold ? 'bold' : 'normal');
    doc.text(item.value, marginX + 36.5, metaY);
    metaY += 4.7;
  }

  autoTable(doc, {
    startY: metaY + 1.5,
    margin: { left: marginX, right: marginX, top: 14, bottom: 14 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 9,
      textColor: [15, 23, 42],
      lineColor: [30, 41, 59],
      lineWidth: 0.25,
      cellPadding: { top: 2, right: 1.5, bottom: 2, left: 1.5 },
      valign: 'top',
    },
    headStyles: {
      fillColor: [248, 250, 252],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 9,
      halign: 'center',
      valign: 'middle',
      lineColor: [30, 41, 59],
      lineWidth: 0.25,
    },
    head: [
      [
        { content: 'No', rowSpan: 2 },
        { content: 'Hari / Tanggal', rowSpan: 2 },
        { content: 'Jam\nKe-', rowSpan: 2 },
        { content: 'Kelas', rowSpan: 2 },
        { content: 'Materi Pokok', rowSpan: 2 },
        { content: 'Kehadiran', colSpan: 4 },
        { content: 'Keterangan', rowSpan: 2 },
      ],
      ['Jumlah\nHadir', 'S', 'I', 'A'],
    ],
    body: params.rows.map((r) => [
      r.rowNo,
      r.dateLabel,
      r.periodLabel,
      r.className,
      r.topic,
      r.present ?? '',
      r.sick ?? '',
      r.permit ?? '',
      r.absent ?? '',
      r.keterangan,
    ]),
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 40, halign: 'left' },
      2: { cellWidth: 12, halign: 'center' },
      3: { cellWidth: 13, halign: 'center' },
      4: { cellWidth: 118, halign: 'left' },
      5: { cellWidth: 15, halign: 'center' },
      6: { cellWidth: 7, halign: 'center' },
      7: { cellWidth: 7, halign: 'center' },
      8: { cellWidth: 7, halign: 'center' },
      9: { cellWidth: 42, halign: 'left' },
    },
  });

  const lastAutoTable = (doc as unknown as { lastAutoTable?: { finalY?: number } })
    .lastAutoTable;
  const tableEndY = lastAutoTable?.finalY ?? metaY + 20;

  let sigY = tableEndY + 10;
  if (sigY + 34 > pageHeight - 12) {
    doc.addPage();
    sigY = 20;
  }

  const leftSigX = marginX + 6;
  const rightSigX = 205;
  const principalName = params.settings.principalName || '-';
  const principalNip = params.settings.principalNip || '-';
  const teacherName = params.teacherName || '-';
  const teacherNip = params.teacherNip || '-';

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Mengetahui,', leftSigX, sigY);
  doc.text('Kepala Sekolah', leftSigX, sigY + 4.5);
  doc.text('Guru Mata Pelajaran', rightSigX, sigY + 4.5);

  const nameY = sigY + 22;
  doc.setFont('helvetica', 'bold');
  doc.text(principalName, leftSigX, nameY);
  const pWidth = doc.getTextWidth(principalName);
  doc.setLineWidth(0.3);
  doc.line(leftSigX, nameY + 0.8, leftSigX + pWidth, nameY + 0.8);

  doc.text(teacherName, rightSigX, nameY);
  const tWidth = doc.getTextWidth(teacherName);
  doc.line(rightSigX, nameY + 0.8, rightSigX + tWidth, nameY + 0.8);

  doc.setFont('helvetica', 'normal');
  doc.text(`NIP. ${principalNip}`, leftSigX, nameY + 4.5);
  doc.text(`NIP. ${teacherNip}`, rightSigX, nameY + 4.5);

  doc.save(`Buku_Agenda_Guru_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportMonitoringSummaryToExcel(
  teacherSummaries: Array<{
    teacherName: string;
    nip: string;
    totalSchedules: number;
    totalJournals: number;
    totalAttendance: number;
    totalGradedStudents: number;
    averageProgressPct: number;
  }>
): void {
  const data = teacherSummaries.map((t, idx) => ({
    No: idx + 1,
    'Nama Guru': t.teacherName,
    NIP: t.nip || '-',
    'Jadwal / Minggu': t.totalSchedules,
    'Jurnal Terisi': t.totalJournals,
    'Sesi Absensi': t.totalAttendance,
    'Siswa Dinilai': t.totalGradedStudents,
    'Rata Progres Materi (%)': t.averageProgressPct,
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Rekap_Supervisi');
  XLSX.writeFile(wb, `Rekap_Supervisi_Guru_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function triggerOfficialPrint(): void {
  window.print();
}

export function computeFinalReportScore(
  grade: Pick<StudentGrade, 'formatifScore' | 'latihanScores' | 'uhScores' | 'stsScore' | 'sasScore'>,
  settings: Pick<
    SchoolSettings,
    'weightFormatif' | 'weightLatihan' | 'weightUH' | 'weightSTS' | 'weightSAS'
  >
): number {
  const avgLatihan = computeAverage(grade.latihanScores);
  const avgUH = computeAverage(grade.uhScores);
  const weighted =
    (grade.formatifScore * settings.weightFormatif +
      avgLatihan * settings.weightLatihan +
      avgUH * settings.weightUH +
      grade.stsScore * settings.weightSTS +
      grade.sasScore * settings.weightSAS) /
    100;
  return Math.round(weighted * 100) / 100;
}
