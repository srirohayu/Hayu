import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CurriculumConfig, SchoolSettings, StudentRecord } from '../types/rapor';
import { computeAllStudentSummaries, formatSemesterShort } from './calculations';
import { DEFAULT_SCHOOL_LOGO_PATH } from '../components/SchoolEmblem';

async function loadLogoDataUrl(customLogoDataUrl: string | null): Promise<string | null> {
  if (customLogoDataUrl) return customLogoDataUrl;
  try {
    const res = await fetch(DEFAULT_SCHOOL_LOGO_PATH);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function exportRaporPdf(
  studentsToExport: StudentRecord[],
  curriculum: CurriculumConfig,
  school: SchoolSettings,
  filename: string
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const logoDataUrl = await loadLogoDataUrl(school.customLogoDataUrl);

  studentsToExport.forEach((student, index) => {
    if (index > 0) doc.addPage();

    const pageW = 210;
    const marginX = 12;
    const contentW = pageW - marginX * 2;

    if (logoDataUrl) {
      try {
        doc.saveGraphicsState();
        doc.setGState(doc.GState({ opacity: 0.13 }));
        doc.addImage(logoDataUrl, 'PNG', pageW / 2 - 42, 108, 84, 84);
        doc.restoreGraphicsState();
      } catch {
        // Skip watermark if GState not supported
      }
      try {
        doc.addImage(logoDataUrl, 'PNG', marginX + 4, 8, 17, 17);
      } catch {
        // Skip logo if invalid format
      }
    }

    // Kop Title
    doc.setFont('times', 'bold');
    doc.setFontSize(11);
    doc.text('RAPOR PESERTA DIDIK', pageW / 2, 13, { align: 'center' });
    doc.text(school.schoolName.toUpperCase(), pageW / 2, 18, { align: 'center' });
    doc.setFontSize(10.5);
    doc.text(school.semesterLabel.toUpperCase(), pageW / 2, 23, { align: 'center' });

    // Identitas
    doc.setFont('times', 'normal');
    doc.setFontSize(8.5);
    const addrLines = school.schoolAddress
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    doc.text('Nama Peserta Didik', marginX, 30);
    doc.text(':', marginX + 29, 30);
    doc.setFont('times', 'bold');
    doc.text(student.name.toUpperCase(), marginX + 32, 30);
    doc.setFont('times', 'normal');

    doc.text('Nama Sekolah', marginX, 34.5);
    doc.text(':', marginX + 29, 34.5);
    doc.text(school.schoolName.toUpperCase(), marginX + 32, 34.5);

    doc.text('Alamat Sekolah', marginX, 39);
    doc.text(':', marginX + 29, 39);
    addrLines.slice(0, 3).forEach((line, i) => {
      doc.text(line, marginX + 32, 39 + i * 3.8);
    });

    const rightIdX = 126;
    doc.text('NIS', rightIdX, 30);
    doc.text(':', rightIdX + 24, 30);
    doc.text(student.nis || '-', rightIdX + 27, 30);

    doc.text('Kelas', rightIdX, 34.5);
    doc.text(':', rightIdX + 24, 34.5);
    doc.text(school.className, rightIdX + 27, 34.5);

    doc.text('Semester', rightIdX, 39);
    doc.text(':', rightIdX + 24, 39);
    doc.text(school.semesterNumber, rightIdX + 27, 39);

    doc.text('Tahun Pelajaran', rightIdX, 43.5);
    doc.text(':', rightIdX + 24, 43.5);
    doc.text(school.academicYear, rightIdX + 27, 43.5);

    // MEMBACA Table
    let y = 53;
    doc.setFont('times', 'bold');
    doc.setFontSize(9);
    doc.text('MEMBACA', marginX, y);
    y += 1.5;

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      styles: {
        font: 'times',
        fontSize: 8,
        textColor: [0, 0, 0],
        lineColor: [0, 0, 0],
        lineWidth: 0.25,
        cellPadding: 1.1,
      },
      headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
      columnStyles: {
        0: { halign: 'center', cellWidth: 9 },
        1: { halign: 'left', cellWidth: 38 },
        2: { halign: 'left' },
        3: { halign: 'center', cellWidth: 14 },
        4: { halign: 'center', cellWidth: 16, fillColor: [220, 252, 231], fontStyle: 'bold' },
      },
      head: [['No.', 'Subject', 'Topic', 'KKM', 'Grade']],
      body: curriculum.membaca.map((item, idx) => {
        const entry = student.membaca[item.id];
        const topic = entry?.topic !== undefined ? entry.topic : item.defaultTopic ?? '';
        return [idx + 1, item.subject, topic, item.kkm, entry?.grade ?? ''];
      }),
    });

    const afterMembacaY = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY) + 4;

    // Two-column layout
    const leftW = 84;
    const gapW = 4;
    const rightX = marginX + leftW + gapW;
    const rightW = contentW - leftW - gapW;

    // Left Column: TAHFIZH
    doc.setFont('times', 'bold');
    doc.setFontSize(9);
    doc.text('TAHFIZH', marginX, afterMembacaY);

    autoTable(doc, {
      startY: afterMembacaY + 1.5,
      margin: { left: marginX, right: pageW - (marginX + leftW) },
      tableWidth: leftW,
      theme: 'grid',
      styles: {
        font: 'times',
        fontSize: 7.5,
        textColor: [0, 0, 0],
        lineColor: [0, 0, 0],
        lineWidth: 0.25,
        cellPadding: 0.9,
      },
      headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
      columnStyles: {
        0: { halign: 'center', cellWidth: 7 },
        1: { halign: 'left' },
        2: { halign: 'center', cellWidth: 16 },
        3: { halign: 'center', cellWidth: 10 },
        4: { halign: 'center', cellWidth: 11, fillColor: [220, 252, 231], fontStyle: 'bold' },
      },
      head: [['No.', 'Subject', 'Topic', 'KKM', 'Grade']],
      body: curriculum.tahfizh.map((item, idx) => {
        const entry = student.tahfizh[item.id];
        const topic = entry?.topic !== undefined ? entry.topic : item.defaultTopic ?? '';
        return [idx + 1, item.subject, topic, item.kkm, entry?.grade ?? ''];
      }),
    });

    const afterTahfizhY = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY) + 3.5;

    // Left Column: HADITS
    doc.setFont('times', 'bold');
    doc.setFontSize(9);
    doc.text('HADITS', marginX, afterTahfizhY);

    autoTable(doc, {
      startY: afterTahfizhY + 1.5,
      margin: { left: marginX, right: pageW - (marginX + leftW) },
      tableWidth: leftW,
      theme: 'grid',
      styles: {
        font: 'times',
        fontSize: 7.5,
        textColor: [0, 0, 0],
        lineColor: [0, 0, 0],
        lineWidth: 0.25,
        cellPadding: 0.9,
      },
      headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
      columnStyles: {
        0: { halign: 'center', cellWidth: 7 },
        1: { halign: 'left' },
        2: { halign: 'center', cellWidth: 11 },
        3: { halign: 'center', cellWidth: 11, fillColor: [220, 252, 231], fontStyle: 'bold' },
      },
      head: [['No.', 'Subject', 'KKM', 'Grade']],
      body: curriculum.hadits.map((item, idx) => [
        idx + 1,
        item.subject,
        item.kkm,
        student.hadits[item.id]?.grade ?? '',
      ]),
    });

    const afterHaditsY = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY) + 3.5;

    // Left Column: QUALITY CONTROL
    doc.setFont('times', 'bold');
    doc.setFontSize(9);
    doc.text('QUALITY CONTROL', marginX, afterHaditsY);

    autoTable(doc, {
      startY: afterHaditsY + 1.5,
      margin: { left: marginX, right: pageW - (marginX + leftW) },
      tableWidth: leftW,
      theme: 'grid',
      styles: {
        font: 'times',
        fontSize: 7.5,
        textColor: [0, 0, 0],
        lineColor: [0, 0, 0],
        lineWidth: 0.25,
        cellPadding: 1,
      },
      headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
      columnStyles: {
        0: { halign: 'center', cellWidth: 7 },
        1: { halign: 'center' },
        2: { halign: 'center', cellWidth: 14, fontStyle: 'bold' },
      },
      head: [['No', 'Subject', 'Grade']],
      body: curriculum.qualityControl.map((qc, idx) => [
        idx + 1,
        qc.subject,
        student.qualityControl[qc.id] || '',
      ]),
    });

    const leftFinalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

    // Right Column: DO'A HARIAN
    doc.setFont('times', 'bold');
    doc.setFontSize(9);
    doc.text("DO'A HARIAN", rightX, afterMembacaY);

    autoTable(doc, {
      startY: afterMembacaY + 1.5,
      margin: { left: rightX, right: marginX },
      tableWidth: rightW,
      theme: 'grid',
      styles: {
        font: 'times',
        fontSize: 7.5,
        textColor: [0, 0, 0],
        lineColor: [0, 0, 0],
        lineWidth: 0.25,
        cellPadding: 0.9,
      },
      headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
        1: { halign: 'left' },
        2: { halign: 'center', cellWidth: 12 },
        3: { halign: 'center', cellWidth: 13, fillColor: [220, 252, 231], fontStyle: 'bold' },
      },
      head: [['No.', 'Subject', 'KKM', 'Grade']],
      body: curriculum.doaHarian.map((item, idx) => [
        idx + 1,
        item.subject,
        item.kkm,
        student.doaHarian[item.id]?.grade ?? '',
      ]),
    });

    const afterDoaY = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY) + 4;

    // Right Column: Attendance
    autoTable(doc, {
      startY: afterDoaY,
      margin: { left: rightX, right: marginX },
      tableWidth: rightW,
      theme: 'grid',
      styles: {
        font: 'times',
        fontSize: 7.5,
        textColor: [0, 0, 0],
        lineColor: [0, 0, 0],
        lineWidth: 0.25,
        cellPadding: 1,
      },
      headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
        1: { halign: 'left' },
        2: { halign: 'center', cellWidth: 25 },
      },
      head: [['No', 'Attendance', '']],
      body: [
        [1, 'Unexcused Absence', student.attendance.unexcused],
        [2, 'Permission', student.attendance.permission],
        [3, 'Sick', student.attendance.sick],
      ],
    });

    const rightFinalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

    // Notes
    const notesStartY = Math.max(leftFinalY, rightFinalY) + 4;
    doc.setFont('times', 'bold');
    doc.setFontSize(9);
    doc.text('Notes', pageW / 2, notesStartY, { align: 'center' });

    autoTable(doc, {
      startY: notesStartY + 1.5,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      styles: {
        font: 'times',
        fontSize: 8,
        textColor: [0, 0, 0],
        lineColor: [0, 0, 0],
        lineWidth: 0.35,
        cellPadding: 2.5,
        halign: 'center',
      },
      body: [[student.notes || '—']],
    });

    const afterNotesY = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY) + 6;

    // Signatures
    doc.setFont('times', 'normal');
    doc.setFontSize(8.5);
    doc.text(school.principalTitle, marginX + 26, afterNotesY + 4, { align: 'center' });
    doc.text(`( ${school.principalName} )`, marginX + 26, afterNotesY + 22, { align: 'center' });

    doc.text(`${school.city}, ${school.reportDate}`, pageW - marginX - 28, afterNotesY, {
      align: 'center',
    });
    doc.text(school.teacherTitle, pageW - marginX - 28, afterNotesY + 4, { align: 'center' });
    doc.text(`( ${school.teacherName} )`, pageW - marginX - 28, afterNotesY + 22, {
      align: 'center',
    });
  });

  doc.save(filename);
}

export async function exportRecapPdf(
  students: StudentRecord[],
  curriculum: CurriculumConfig,
  school: SchoolSettings
): Promise<void> {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const logoDataUrl = await loadLogoDataUrl(school.customLogoDataUrl);
  const summaries = computeAllStudentSummaries(students, curriculum);

  const pageW = 297;
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, 'PNG', 76, 6, 13, 13);
    } catch {
      // Skip logo if invalid
    }
  }

  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.text('RAPOR PESERTA DIDIK', pageW / 2, 10, { align: 'center' });
  doc.text(school.schoolName.toUpperCase(), pageW / 2, 14.5, { align: 'center' });
  doc.setFontSize(9.5);
  doc.text(school.semesterLabel.toUpperCase(), pageW / 2, 19, { align: 'center' });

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

  autoTable(doc, {
    startY: 22,
    margin: { left: 6, right: 6 },
    theme: 'grid',
    styles: {
      font: 'times',
      fontSize: 6.2,
      textColor: [0, 0, 0],
      lineColor: [0, 0, 0],
      lineWidth: 0.2,
      cellPadding: 0.9,
      valign: 'middle',
      halign: 'center',
    },
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      halign: 'center',
    },
    head: [
      [
        { content: 'NO', rowSpan: 2 },
        { content: 'NIS', rowSpan: 2 },
        { content: 'NAMA SISWA', rowSpan: 2 },
        { content: 'Mata Pelajaran dan Nilai', colSpan: 5 },
        { content: 'Jml', styles: { fillColor: [250, 204, 21] } },
        { content: '', styles: { fillColor: [250, 204, 21] } },
        { content: 'Peringkat', rowSpan: 2 },
        { content: 'Kelas', rowSpan: 2 },
        { content: 'Wali Kelas', rowSpan: 2 },
        { content: qc1Title, rowSpan: 2 },
        { content: qc2Title, rowSpan: 2 },
        { content: 'ABSENSI', colSpan: 3 },
        { content: 'SEM', rowSpan: 2 },
        { content: 'THN', rowSpan: 2 },
        { content: 'Diberikan di', rowSpan: 2 },
        { content: 'Tanggal', rowSpan: 2 },
        { content: 'KEPSEK', rowSpan: 2 },
        { content: 'Catatan', rowSpan: 2 },
      ],
      [
        'KKM',
        'MEMBACA',
        'TAHFIZH',
        "DO'A HARIAN",
        'HADITS',
        { content: '', styles: { fillColor: [250, 204, 21] } },
        { content: 'IP', styles: { fillColor: [250, 204, 21] } },
        'Unexcused',
        'Permission',
        'Sick',
      ],
    ],
    columnStyles: {
      0: { cellWidth: 6 },
      1: { cellWidth: 11 },
      2: { halign: 'left', cellWidth: 27 },
      8: { fillColor: [250, 204, 21], fontStyle: 'bold' },
      9: { fillColor: [250, 204, 21], fontStyle: 'bold' },
      23: { halign: 'left', cellWidth: 30 },
    },
    body: students.map((student, idx) => {
      const sum = summaries[student.id];
      const shortNote =
        student.notes.length > 68 ? `${student.notes.slice(0, 65)}...` : student.notes;
      return [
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
        shortNote,
      ];
    }),
  });

  const safeClass = school.className.replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeYear = school.academicYear.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Rekapan_Rapot_${safeClass}_${safeYear}.pdf`);
}
