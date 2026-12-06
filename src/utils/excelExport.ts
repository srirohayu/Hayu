import ExcelJS from 'exceljs';
import { CurriculumConfig, SchoolSettings, StudentRecord } from '../types/rapor';
import { computeAllStudentSummaries, formatSemesterShort } from './calculations';

const THIN_BLACK_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FF000000' } },
  left: { style: 'thin', color: { argb: 'FF000000' } },
  bottom: { style: 'thin', color: { argb: 'FF000000' } },
  right: { style: 'thin', color: { argb: 'FF000000' } },
};

const YELLOW_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFFACC15' },
};

const MINT_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFDCFCE7' },
};

function triggerBlobDownload(bytes: Uint8Array, filename: string, mime: string) {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.setAttribute('download', filename);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function buildRecapWorkbookBuffer(
  students: StudentRecord[],
  curriculum: CurriculumConfig,
  school: SchoolSettings
): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  wb.creator = school.schoolName;
  wb.created = new Date();

  const ws = wb.addWorksheet('Rekapan Nilai', {
    pageSetup: {
      paperSize: 9,
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  const summaries = computeAllStudentSummaries(students, curriculum);
  const standardKkm = curriculum.membaca[0]?.kkm ?? 80;
  const qc1Id = curriculum.qualityControl[0]?.id ?? 'qc-1';
  const qc2Id = curriculum.qualityControl[1]?.id ?? 'qc-2';
  const qc1Title = curriculum.qualityControl[0]?.subject ?? 'Ibadah Aplikatif';
  const qc2Title = curriculum.qualityControl[1]?.subject ?? 'Akhlak Aplikatif';
  const semShort = formatSemesterShort(school.semesterLabel);
  const thnClean = school.academicYear.replace(/\s+/g, '');
  const tanggal = `${school.city}, ${school.reportDate}`;
  const kepsek = `( ${school.principalName} )`;
  const givenAt = school.givenAt || 'Bara';

  // Kop Title
  ws.mergeCells('A1:X1');
  ws.getCell('A1').value = 'RAPOR PESERTA DIDIK';
  ws.getCell('A1').font = { name: 'Times New Roman', size: 13, bold: true };
  ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells('A2:X2');
  ws.getCell('A2').value = school.schoolName.toUpperCase();
  ws.getCell('A2').font = { name: 'Times New Roman', size: 13, bold: true };
  ws.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells('A3:X3');
  ws.getCell('A3').value = school.semesterLabel.toUpperCase();
  ws.getCell('A3').font = { name: 'Times New Roman', size: 12, bold: true };
  ws.getCell('A3').alignment = { horizontal: 'center', vertical: 'middle' };

  // Two-row merged headers at rows 5 and 6
  const singleColMerges: [string, string][] = [
    ['A5:A6', 'NO'],
    ['B5:B6', 'NIS'],
    ['C5:C6', 'NAMA SISWA'],
    ['K5:K6', 'Peringkat'],
    ['L5:L6', 'Kelas'],
    ['M5:M6', 'Wali Kelas'],
    ['N5:N6', qc1Title],
    ['O5:O6', qc2Title],
    ['S5:S6', 'SEM'],
    ['T5:T6', 'THN'],
    ['U5:U6', 'Diberikan di'],
    ['V5:V6', 'Tanggal'],
    ['W5:W6', 'KEPSEK'],
    ['X5:X6', 'Catatan'],
  ];

  singleColMerges.forEach(([range, label]) => {
    ws.mergeCells(range);
    const cell = ws.getCell(range.split(':')[0]);
    cell.value = label;
  });

  ws.mergeCells('D5:H5');
  ws.getCell('D5').value = 'Mata Pelajaran dan Nilai';
  ws.getCell('D6').value = 'KKM';
  ws.getCell('E6').value = 'MEMBACA';
  ws.getCell('F6').value = 'TAHFIZH';
  ws.getCell('G6').value = "DO'A HARIAN";
  ws.getCell('H6').value = 'HADITS';

  ws.getCell('I5').value = 'Jml';
  ws.getCell('J6').value = 'IP';

  ws.mergeCells('P5:R5');
  ws.getCell('P5').value = 'ABSENSI';
  ws.getCell('P6').value = 'Unexcused Absence';
  ws.getCell('Q6').value = 'Permission';
  ws.getCell('R6').value = 'Sick';

  for (let r = 5; r <= 6; r++) {
    const row = ws.getRow(r);
    row.height = 22;
    for (let c = 1; c <= 24; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Times New Roman', size: 10, bold: true };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = THIN_BLACK_BORDER;
      if (c === 9 || c === 10) {
        cell.fill = YELLOW_FILL;
      }
    }
  }

  // Data Rows
  students.forEach((student, idx) => {
    const sum = summaries[student.id];
    const rowValues = [
      idx + 1,
      student.nis,
      student.name,
      standardKkm,
      sum.membaca.average ?? 0,
      sum.tahfizh.average ?? 0,
      sum.doaHarian.average ?? 0,
      sum.hadits.average ?? 0,
      sum.categorySumJml,
      sum.categoryIp,
      sum.rank ?? '',
      school.className,
      school.teacherName,
      student.qualityControl[qc1Id] || '',
      student.qualityControl[qc2Id] || '',
      student.attendance.unexcused,
      student.attendance.permission,
      student.attendance.sick,
      semShort,
      thnClean,
      givenAt,
      tanggal,
      kepsek,
      student.notes,
    ];

    const row = ws.addRow(rowValues);
    row.height = 20;
    for (let c = 1; c <= 24; c++) {
      const cell = row.getCell(c);
      cell.font = {
        name: 'Times New Roman',
        size: 10,
        bold: c === 9 || c === 10,
      };
      cell.border = THIN_BLACK_BORDER;
      if (c === 3 || c === 24) {
        cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: c === 24 };
      } else {
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      }
      if (c === 9 || c === 10) {
        cell.fill = YELLOW_FILL;
      }
    }
  });

  const colWidths = [
    5, 11, 28, 7, 11, 11, 12, 10, 8, 8, 10, 10, 20, 14, 14, 14, 11, 8, 9, 12, 12, 20, 20, 42,
  ];
  colWidths.forEach((w, idx) => {
    ws.getColumn(idx + 1).width = w;
  });

  // Sheet 2: Detail per Materi (for complete backup in Excel)
  const detailSheet = wb.addWorksheet('Detail Nilai Per Materi');
  const detailHeaders = [
    'NO',
    'NIS',
    'NAMA SISWA',
    ...curriculum.membaca.map((s) => `Membaca: ${s.subject}`),
    ...curriculum.tahfizh.map((s) => `Tahfizh: ${s.subject}`),
    ...curriculum.hadits.map((s) => `Hadits: ${s.subject}`),
    ...curriculum.doaHarian.map((s) => `Doa: ${s.subject}`),
  ];
  const hRow = detailSheet.addRow(detailHeaders);
  hRow.eachCell((cell) => {
    cell.font = { bold: true, size: 10 };
    cell.border = THIN_BLACK_BORDER;
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  });
  students.forEach((student, idx) => {
    const r = detailSheet.addRow([
      idx + 1,
      student.nis,
      student.name,
      ...curriculum.membaca.map((s) => student.membaca[s.id]?.grade ?? ''),
      ...curriculum.tahfizh.map((s) => student.tahfizh[s.id]?.grade ?? ''),
      ...curriculum.hadits.map((s) => student.hadits[s.id]?.grade ?? ''),
      ...curriculum.doaHarian.map((s) => student.doaHarian[s.id]?.grade ?? ''),
    ]);
    r.eachCell((cell, colNumber) => {
      cell.border = THIN_BLACK_BORDER;
      cell.font = { size: 10 };
      cell.alignment = {
        horizontal: colNumber === 3 ? 'left' : 'center',
        vertical: 'middle',
      };
    });
  });
  detailSheet.getColumn(1).width = 5;
  detailSheet.getColumn(2).width = 12;
  detailSheet.getColumn(3).width = 28;
  for (let i = 4; i <= detailHeaders.length; i++) {
    detailSheet.getColumn(i).width = 16;
  }

  const buf = await wb.xlsx.writeBuffer();
  return new Uint8Array(buf as ArrayBuffer);
}

export async function exportRecapExcel(
  students: StudentRecord[],
  curriculum: CurriculumConfig,
  school: SchoolSettings
): Promise<void> {
  const bytes = await buildRecapWorkbookBuffer(students, curriculum, school);
  const safeClass = school.className.replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeYear = school.academicYear.replace(/[^a-zA-Z0-9_-]/g, '_');
  triggerBlobDownload(
    bytes,
    `Rekapan_Rapot_${safeClass}_${safeYear}.xlsx`,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
}

function sanitizeSheetName(name: string, index: number): string {
  const cleaned = `${index + 1}. ${name}`.replace(/[\\/*?:[\]]/g, '').trim();
  return cleaned.slice(0, 31) || `Siswa_${index + 1}`;
}

export async function buildRaporWorkbookBuffer(
  studentsToExport: StudentRecord[],
  curriculum: CurriculumConfig,
  school: SchoolSettings
): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  wb.creator = school.schoolName;
  wb.created = new Date();

  studentsToExport.forEach((student, sIdx) => {
    const ws = wb.addWorksheet(sanitizeSheetName(student.name, sIdx), {
      pageSetup: {
        paperSize: 9,
        orientation: 'portrait',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 1,
      },
    });

    const widths = [5, 22, 13, 7, 8, 3, 5, 34, 7, 8];
    widths.forEach((w, i) => {
      ws.getColumn(i + 1).width = w;
    });

    // Kop Rapor
    ['RAPOR PESERTA DIDIK', school.schoolName.toUpperCase(), school.semesterLabel.toUpperCase()].forEach(
      (txt, rIdx) => {
        const rowNum = rIdx + 1;
        ws.mergeCells(`A${rowNum}:J${rowNum}`);
        const c = ws.getCell(`A${rowNum}`);
        c.value = txt;
        c.font = { name: 'Times New Roman', size: 12, bold: true };
        c.alignment = { horizontal: 'center', vertical: 'middle' };
      }
    );

    // Identity
    const addr = school.schoolAddress.replace(/\n+/g, ', ');
    const idRows = [
      ['Nama Peserta Didik', `: ${student.name}`, 'NIS', `: ${student.nis || '-'}`],
      ['Nama Sekolah', `: ${school.schoolName}`, 'Kelas', `: ${school.className}`],
      ['Alamat Sekolah', `: ${addr}`, 'Semester', `: ${school.semesterNumber}`],
      ['', '', 'Tahun Pelajaran', `: ${school.academicYear}`],
    ];
    idRows.forEach((pair, idx) => {
      const r = 5 + idx;
      ws.mergeCells(`A${r}:B${r}`);
      ws.mergeCells(`C${r}:E${r}`);
      ws.mergeCells(`G${r}:H${r}`);
      ws.mergeCells(`I${r}:J${r}`);
      ws.getCell(`A${r}`).value = pair[0];
      ws.getCell(`C${r}`).value = pair[1];
      ws.getCell(`G${r}`).value = pair[2];
      ws.getCell(`I${r}`).value = pair[3];
      ['A', 'C', 'G', 'I'].forEach((col) => {
        ws.getCell(`${col}${r}`).font = {
          name: 'Times New Roman',
          size: 10,
          bold: idx === 0 && col === 'C',
        };
        ws.getCell(`${col}${r}`).alignment = { vertical: 'top', wrapText: true };
      });
    });

    // MEMBACA
    let curRow = 10;
    ws.getCell(`A${curRow}`).value = 'MEMBACA';
    ws.getCell(`A${curRow}`).font = { name: 'Times New Roman', size: 10, bold: true };
    curRow++;

    ws.mergeCells(`C${curRow}:H${curRow}`);
    ws.getCell(`A${curRow}`).value = 'No.';
    ws.getCell(`B${curRow}`).value = 'Subject';
    ws.getCell(`C${curRow}`).value = 'Topic';
    ws.getCell(`I${curRow}`).value = 'KKM';
    ws.getCell(`J${curRow}`).value = 'Grade';
    for (let c = 1; c <= 10; c++) {
      const cell = ws.getRow(curRow).getCell(c);
      cell.font = { name: 'Times New Roman', size: 10, bold: true };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = THIN_BLACK_BORDER;
    }
    curRow++;

    curriculum.membaca.forEach((item, idx) => {
      const entry = student.membaca[item.id];
      const topic = entry?.topic !== undefined ? entry.topic : item.defaultTopic ?? '';
      ws.mergeCells(`C${curRow}:H${curRow}`);
      ws.getCell(`A${curRow}`).value = idx + 1;
      ws.getCell(`B${curRow}`).value = item.subject;
      ws.getCell(`C${curRow}`).value = topic;
      ws.getCell(`I${curRow}`).value = item.kkm;
      ws.getCell(`J${curRow}`).value = entry?.grade ?? '';
      for (let c = 1; c <= 10; c++) {
        const cell = ws.getRow(curRow).getCell(c);
        cell.font = { name: 'Times New Roman', size: 10, bold: c === 10 };
        cell.border = THIN_BLACK_BORDER;
        cell.alignment = {
          horizontal: c === 2 || c === 3 ? 'left' : 'center',
          vertical: 'middle',
        };
        if (c === 10) cell.fill = MINT_FILL;
      }
      curRow++;
    });

    curRow++;
    const splitStartRow = curRow;

    // LEFT COLUMN: TAHFIZH -> HADITS -> QUALITY CONTROL
    let leftRow = splitStartRow;
    ws.getCell(`A${leftRow}`).value = 'TAHFIZH';
    ws.getCell(`A${leftRow}`).font = { name: 'Times New Roman', size: 10, bold: true };
    leftRow++;

    ['No.', 'Subject', 'Topic', 'KKM', 'Grade'].forEach((h, i) => {
      const cell = ws.getRow(leftRow).getCell(i + 1);
      cell.value = h;
      cell.font = { name: 'Times New Roman', size: 9.5, bold: true };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = THIN_BLACK_BORDER;
    });
    leftRow++;

    curriculum.tahfizh.forEach((item, idx) => {
      const entry = student.tahfizh[item.id];
      const topic = entry?.topic !== undefined ? entry.topic : item.defaultTopic ?? '';
      const vals = [idx + 1, item.subject, topic, item.kkm, entry?.grade ?? ''];
      vals.forEach((v, i) => {
        const cell = ws.getRow(leftRow).getCell(i + 1);
        cell.value = v;
        cell.font = { name: 'Times New Roman', size: 9.5, bold: i === 4 };
        cell.border = THIN_BLACK_BORDER;
        cell.alignment = {
          horizontal: i === 1 ? 'left' : 'center',
          vertical: 'middle',
        };
        if (i === 4) cell.fill = MINT_FILL;
      });
      leftRow++;
    });

    leftRow++;
    ws.getCell(`A${leftRow}`).value = 'HADITS';
    ws.getCell(`A${leftRow}`).font = { name: 'Times New Roman', size: 10, bold: true };
    leftRow++;

    ws.mergeCells(`B${leftRow}:C${leftRow}`);
    ws.getCell(`A${leftRow}`).value = 'No.';
    ws.getCell(`B${leftRow}`).value = 'Subject';
    ws.getCell(`D${leftRow}`).value = 'KKM';
    ws.getCell(`E${leftRow}`).value = 'Grade';
    for (let c = 1; c <= 5; c++) {
      const cell = ws.getRow(leftRow).getCell(c);
      cell.font = { name: 'Times New Roman', size: 9.5, bold: true };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = THIN_BLACK_BORDER;
    }
    leftRow++;

    curriculum.hadits.forEach((item, idx) => {
      const grade = student.hadits[item.id]?.grade ?? '';
      ws.mergeCells(`B${leftRow}:C${leftRow}`);
      ws.getCell(`A${leftRow}`).value = idx + 1;
      ws.getCell(`B${leftRow}`).value = item.subject;
      ws.getCell(`D${leftRow}`).value = item.kkm;
      ws.getCell(`E${leftRow}`).value = grade;
      for (let c = 1; c <= 5; c++) {
        const cell = ws.getRow(leftRow).getCell(c);
        cell.font = { name: 'Times New Roman', size: 9.5, bold: c === 5 };
        cell.border = THIN_BLACK_BORDER;
        cell.alignment = {
          horizontal: c === 2 ? 'left' : 'center',
          vertical: 'middle',
        };
        if (c === 5) cell.fill = MINT_FILL;
      }
      leftRow++;
    });

    leftRow++;
    ws.getCell(`A${leftRow}`).value = 'QUALITY CONTROL';
    ws.getCell(`A${leftRow}`).font = { name: 'Times New Roman', size: 10, bold: true };
    leftRow++;

    ws.mergeCells(`B${leftRow}:D${leftRow}`);
    ws.getCell(`A${leftRow}`).value = 'No';
    ws.getCell(`B${leftRow}`).value = 'Subject';
    ws.getCell(`E${leftRow}`).value = 'Grade';
    for (let c = 1; c <= 5; c++) {
      const cell = ws.getRow(leftRow).getCell(c);
      cell.font = { name: 'Times New Roman', size: 9.5, bold: true };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = THIN_BLACK_BORDER;
    }
    leftRow++;

    curriculum.qualityControl.forEach((qc, idx) => {
      ws.mergeCells(`B${leftRow}:D${leftRow}`);
      ws.getCell(`A${leftRow}`).value = idx + 1;
      ws.getCell(`B${leftRow}`).value = qc.subject;
      ws.getCell(`E${leftRow}`).value = student.qualityControl[qc.id] || '';
      for (let c = 1; c <= 5; c++) {
        const cell = ws.getRow(leftRow).getCell(c);
        cell.font = { name: 'Times New Roman', size: 9.5, bold: c === 5 };
        cell.border = THIN_BLACK_BORDER;
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      }
      leftRow++;
    });

    // RIGHT COLUMN: DO'A HARIAN -> ATTENDANCE
    let rightRow = splitStartRow;
    ws.getCell(`G${rightRow}`).value = "DO'A HARIAN";
    ws.getCell(`G${rightRow}`).font = { name: 'Times New Roman', size: 10, bold: true };
    rightRow++;

    ['No.', 'Subject', 'KKM', 'Grade'].forEach((h, i) => {
      const cell = ws.getRow(rightRow).getCell(7 + i);
      cell.value = h;
      cell.font = { name: 'Times New Roman', size: 9.5, bold: true };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = THIN_BLACK_BORDER;
    });
    rightRow++;

    curriculum.doaHarian.forEach((item, idx) => {
      const grade = student.doaHarian[item.id]?.grade ?? '';
      const vals = [idx + 1, item.subject, item.kkm, grade];
      vals.forEach((v, i) => {
        const cell = ws.getRow(rightRow).getCell(7 + i);
        cell.value = v;
        cell.font = { name: 'Times New Roman', size: 9.5, bold: i === 3 };
        cell.border = THIN_BLACK_BORDER;
        cell.alignment = {
          horizontal: i === 1 ? 'left' : 'center',
          vertical: 'middle',
        };
        if (i === 3) cell.fill = MINT_FILL;
      });
      rightRow++;
    });

    rightRow++;
    ws.mergeCells(`H${rightRow}:I${rightRow}`);
    ws.getCell(`G${rightRow}`).value = 'No';
    ws.getCell(`H${rightRow}`).value = 'Attendance';
    ws.getCell(`J${rightRow}`).value = '';
    for (let c = 7; c <= 10; c++) {
      const cell = ws.getRow(rightRow).getCell(c);
      cell.font = { name: 'Times New Roman', size: 9.5, bold: true };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = THIN_BLACK_BORDER;
    }
    rightRow++;

    [
      ['1', 'Unexcused Absence', student.attendance.unexcused],
      ['2', 'Permission', student.attendance.permission],
      ['3', 'Sick', student.attendance.sick],
    ].forEach(([no, label, val]) => {
      ws.mergeCells(`H${rightRow}:I${rightRow}`);
      ws.getCell(`G${rightRow}`).value = Number(no);
      ws.getCell(`H${rightRow}`).value = label;
      ws.getCell(`J${rightRow}`).value = val;
      for (let c = 7; c <= 10; c++) {
        const cell = ws.getRow(rightRow).getCell(c);
        cell.font = { name: 'Times New Roman', size: 9.5 };
        cell.border = THIN_BLACK_BORDER;
        cell.alignment = {
          horizontal: c === 8 ? 'left' : 'center',
          vertical: 'middle',
        };
      }
      rightRow++;
    });

    // NOTES
    let bottomRow = Math.max(leftRow, rightRow) + 1;
    ws.mergeCells(`A${bottomRow}:J${bottomRow}`);
    ws.getCell(`A${bottomRow}`).value = 'Notes';
    ws.getCell(`A${bottomRow}`).font = { name: 'Times New Roman', size: 10, bold: true };
    ws.getCell(`A${bottomRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
    bottomRow++;

    ws.mergeCells(`A${bottomRow}:J${bottomRow + 2}`);
    ws.getCell(`A${bottomRow}`).value = student.notes || '-';
    ws.getCell(`A${bottomRow}`).font = { name: 'Times New Roman', size: 9.5 };
    ws.getCell(`A${bottomRow}`).alignment = {
      horizontal: 'center',
      vertical: 'middle',
      wrapText: true,
    };
    for (let r = bottomRow; r <= bottomRow + 2; r++) {
      for (let c = 1; c <= 10; c++) {
        ws.getRow(r).getCell(c).border = THIN_BLACK_BORDER;
      }
    }
    bottomRow += 4;

    // SIGNATURES
    ws.mergeCells(`B${bottomRow}:C${bottomRow}`);
    ws.getCell(`B${bottomRow}`).value = school.principalTitle;
    ws.getCell(`B${bottomRow}`).alignment = { horizontal: 'center' };
    ws.getCell(`B${bottomRow}`).font = { name: 'Times New Roman', size: 10 };

    ws.mergeCells(`H${bottomRow}:J${bottomRow}`);
    ws.getCell(`H${bottomRow}`).value = `${school.city}, ${school.reportDate}`;
    ws.getCell(`H${bottomRow}`).alignment = { horizontal: 'center' };
    ws.getCell(`H${bottomRow}`).font = { name: 'Times New Roman', size: 10 };

    ws.mergeCells(`H${bottomRow + 1}:J${bottomRow + 1}`);
    ws.getCell(`H${bottomRow + 1}`).value = school.teacherTitle;
    ws.getCell(`H${bottomRow + 1}`).alignment = { horizontal: 'center' };
    ws.getCell(`H${bottomRow + 1}`).font = { name: 'Times New Roman', size: 10 };

    ws.mergeCells(`B${bottomRow + 4}:C${bottomRow + 4}`);
    ws.getCell(`B${bottomRow + 4}`).value = `( ${school.principalName} )`;
    ws.getCell(`B${bottomRow + 4}`).alignment = { horizontal: 'center' };
    ws.getCell(`B${bottomRow + 4}`).font = { name: 'Times New Roman', size: 10 };

    ws.mergeCells(`H${bottomRow + 4}:J${bottomRow + 4}`);
    ws.getCell(`H${bottomRow + 4}`).value = `( ${school.teacherName} )`;
    ws.getCell(`H${bottomRow + 4}`).alignment = { horizontal: 'center' };
    ws.getCell(`H${bottomRow + 4}`).font = { name: 'Times New Roman', size: 10 };
  });

  const buf = await wb.xlsx.writeBuffer();
  return new Uint8Array(buf as ArrayBuffer);
}

export async function exportRaporExcel(
  studentsToExport: StudentRecord[],
  curriculum: CurriculumConfig,
  school: SchoolSettings,
  filename: string
): Promise<void> {
  const bytes = await buildRaporWorkbookBuffer(studentsToExport, curriculum, school);
  triggerBlobDownload(
    bytes,
    filename,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
}
