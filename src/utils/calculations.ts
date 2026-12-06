import { CurriculumConfig, SchoolSettings, StudentRecord, StudentScoreEntry, SubjectDefinition } from '../types/rapor';

export interface CategorySummary {
  average: number | null;
  filledCount: number;
  totalCount: number;
  passedKkmCount: number;
  belowKkmCount: number;
}

export interface StudentRecapSummary {
  membaca: CategorySummary;
  tahfizh: CategorySummary;
  hadits: CategorySummary;
  doaHarian: CategorySummary;
  categorySumJml: number;
  categoryIp: number;
  overallAverage: number | null;
  totalFilled: number;
  totalSubjects: number;
  totalPassedKkm: number;
  totalBelowKkm: number;
  totalAbsences: number;
  rank: number | null;
}

function summarizeCategory(
  defs: SubjectDefinition[],
  scores: Record<string, StudentScoreEntry>
): CategorySummary {
  let sum = 0;
  let filledCount = 0;
  let passedKkmCount = 0;
  let belowKkmCount = 0;

  for (const def of defs) {
    const val = scores[def.id]?.grade;
    if (typeof val === 'number' && !Number.isNaN(val)) {
      sum += val;
      filledCount += 1;
      if (val >= def.kkm) {
        passedKkmCount += 1;
      } else {
        belowKkmCount += 1;
      }
    }
  }

  return {
    average: filledCount > 0 ? Number((sum / filledCount).toFixed(1)) : null,
    filledCount,
    totalCount: defs.length,
    passedKkmCount,
    belowKkmCount,
  };
}

export function computeStudentSummary(
  student: StudentRecord,
  curriculum: CurriculumConfig
): Omit<StudentRecapSummary, 'rank'> {
  const membaca = summarizeCategory(curriculum.membaca, student.membaca);
  const tahfizh = summarizeCategory(curriculum.tahfizh, student.tahfizh);
  const hadits = summarizeCategory(curriculum.hadits, student.hadits);
  const doaHarian = summarizeCategory(curriculum.doaHarian, student.doaHarian);

  const mVal = membaca.average ?? 0;
  const tVal = tahfizh.average ?? 0;
  const dVal = doaHarian.average ?? 0;
  const hVal = hadits.average ?? 0;

  const categorySumJml = Number((mVal + tVal + dVal + hVal).toFixed(1));
  const categoryIp = Number((categorySumJml / 4).toFixed(1));

  const allCats = [membaca, tahfizh, hadits, doaHarian];
  let totalScoreSum = 0;
  let totalFilled = 0;
  let totalSubjects = 0;
  let totalPassedKkm = 0;
  let totalBelowKkm = 0;

  const sections: [SubjectDefinition[], Record<string, StudentScoreEntry>][] = [
    [curriculum.membaca, student.membaca],
    [curriculum.tahfizh, student.tahfizh],
    [curriculum.hadits, student.hadits],
    [curriculum.doaHarian, student.doaHarian],
  ];

  for (const [defs, scores] of sections) {
    for (const def of defs) {
      const val = scores[def.id]?.grade;
      if (typeof val === 'number' && !Number.isNaN(val)) {
        totalScoreSum += val;
      }
    }
  }

  for (const cat of allCats) {
    totalFilled += cat.filledCount;
    totalSubjects += cat.totalCount;
    totalPassedKkm += cat.passedKkmCount;
    totalBelowKkm += cat.belowKkmCount;
  }

  const overallAverage =
    totalFilled > 0 ? Number((totalScoreSum / totalFilled).toFixed(1)) : null;

  const totalAbsences =
    (student.attendance.unexcused || 0) +
    (student.attendance.permission || 0) +
    (student.attendance.sick || 0);

  return {
    membaca,
    tahfizh,
    hadits,
    doaHarian,
    categorySumJml,
    categoryIp,
    overallAverage,
    totalFilled,
    totalSubjects,
    totalPassedKkm,
    totalBelowKkm,
    totalAbsences,
  };
}

export function computeAllStudentSummaries(
  students: StudentRecord[],
  curriculum: CurriculumConfig
): Record<string, StudentRecapSummary> {
  const raw = students.map((s) => ({
    id: s.id,
    summary: computeStudentSummary(s, curriculum),
  }));

  const sortedForRank = [...raw].sort(
    (a, b) => b.summary.categorySumJml - a.summary.categorySumJml
  );

  const rankMap = new Map<string, number>();
  let currentRank = 1;
  sortedForRank.forEach((item, index) => {
    if (
      index > 0 &&
      item.summary.categorySumJml === sortedForRank[index - 1].summary.categorySumJml
    ) {
      rankMap.set(item.id, rankMap.get(sortedForRank[index - 1].id) ?? currentRank);
    } else {
      currentRank = index + 1;
      rankMap.set(item.id, currentRank);
    }
  });

  const result: Record<string, StudentRecapSummary> = {};
  for (const item of raw) {
    result[item.id] = {
      ...item.summary,
      rank: rankMap.get(item.id) ?? null,
    };
  }
  return result;
}

export function formatSemesterShort(semesterLabel: string): string {
  const lower = semesterLabel.toLowerCase();
  if (lower.includes('genap')) return 'Genap';
  if (lower.includes('gasal') || lower.includes('ganjil')) return 'Gasal';
  return semesterLabel;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRecapToCsv(
  students: StudentRecord[],
  curriculum: CurriculumConfig,
  school: SchoolSettings
): void {
  const summaries = computeAllStudentSummaries(students, curriculum);
  const standardKkm = curriculum.membaca[0]?.kkm ?? 80;
  const qc1Id = curriculum.qualityControl[0]?.id ?? 'qc-1';
  const qc2Id = curriculum.qualityControl[1]?.id ?? 'qc-2';
  const semShort = formatSemesterShort(school.semesterLabel);
  const thnClean = school.academicYear.replace(/\s+/g, '');
  const tanggal = `${school.city}, ${school.reportDate}`;
  const kepsek = `( ${school.principalName} )`;

  const headers: string[] = [
    'NO',
    'NIS',
    'NAMA SISWA',
    'KKM',
    'MEMBACA',
    'TAHFIZH',
    "DO'A HARIAN",
    'HADITS',
    'Jml',
    'IP',
    'Peringkat',
    'Kelas',
    'Wali Kelas',
    'Ibadah Aplikatif',
    'Akhlak Aplikatif',
    'Unexcused Absence',
    'Permission',
    'Sick',
    'SEM',
    'THN',
    'Diberikan di',
    'Tanggal',
    'KEPSEK',
    'Catatan',
  ];

  const rows = students.map((student, idx) => {
    const sum = summaries[student.id];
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
      student.qualityControl[qc1Id] ?? '',
      student.qualityControl[qc2Id] ?? '',
      student.attendance.unexcused,
      student.attendance.permission,
      student.attendance.sick,
      semShort,
      thnClean,
      school.givenAt || 'Bara',
      tanggal,
      kepsek,
      student.notes,
    ];
  });

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
      .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeClass = school.className.replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeYear = school.academicYear.replace(/[^a-zA-Z0-9_-]/g, '_');
  link.href = url;
  link.setAttribute('download', `Rekap_Rapot_${safeClass}_${safeYear}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
