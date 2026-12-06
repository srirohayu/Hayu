import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  FileDown,
  FileSpreadsheet,
  Mail,
  Printer,
  Search,
} from 'lucide-react';
import {
  CurriculumConfig,
  SchoolSettings,
  StudentRecord,
  SubjectDefinition,
} from '../types/rapor';
import {
  computeAllStudentSummaries,
  formatSemesterShort,
} from '../utils/calculations';
import { exportRecapExcel } from '../utils/excelExport';
import { exportRecapPdf } from '../utils/pdfExport';
import { SchoolEmblem } from './SchoolEmblem';

interface RecapViewProps {
  students: StudentRecord[];
  school: SchoolSettings;
  curriculum: CurriculumConfig;
  onUpdateStudent: (updated: StudentRecord) => void;
  onOpenRapor: (studentId: string) => void;
  onPrintRecap: () => void;
  onOpenEmailSync: () => void;
  pendingChangesCount: number;
}

type RecapTab =
  | 'rekapanResmi'
  | 'membaca'
  | 'tahfizh'
  | 'doaHarian'
  | 'hadits';

type SortKey = 'default' | 'name' | 'rank' | 'ipAsc';

export const RecapView: React.FC<RecapViewProps> = ({
  students,
  school,
  curriculum,
  onUpdateStudent,
  onOpenRapor,
  onPrintRecap,
  onOpenEmailSync,
  pendingChangesCount,
}) => {
  const [activeTab, setActiveTab] = useState<RecapTab>('rekapanResmi');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('default');

  const summaries = useMemo(
    () => computeAllStudentSummaries(students, curriculum),
    [students, curriculum]
  );

  const classStats = useMemo(() => {
    let ipSum = 0;
    let totalPassed = 0;
    let totalFilled = 0;
    let sumUnexcused = 0;
    let sumPermission = 0;
    let sumSick = 0;

    students.forEach((s) => {
      const sum = summaries[s.id];
      ipSum += sum.categoryIp;
      totalPassed += sum.totalPassedKkm;
      totalFilled += sum.totalFilled;
      sumUnexcused += s.attendance.unexcused || 0;
      sumPermission += s.attendance.permission || 0;
      sumSick += s.attendance.sick || 0;
    });

    const avgIp =
      students.length > 0 ? Number((ipSum / students.length).toFixed(1)) : 0;
    const kkmRate =
      totalFilled > 0 ? Math.round((totalPassed / totalFilled) * 100) : 0;

    return {
      avgIp,
      totalPassed,
      totalFilled,
      kkmRate,
      sumUnexcused,
      sumPermission,
      sumSick,
      totalAbsences: sumUnexcused + sumPermission + sumSick,
    };
  }, [students, summaries]);

  const displayedStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? students.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.nis.toLowerCase().includes(q)
        )
      : [...students];

    if (sortKey === 'name') {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortKey === 'rank') {
      filtered.sort(
        (a, b) =>
          (summaries[a.id].rank ?? 999) - (summaries[b.id].rank ?? 999)
      );
    } else if (sortKey === 'ipAsc') {
      filtered.sort(
        (a, b) => summaries[a.id].categoryIp - summaries[b.id].categoryIp
      );
    }
    return filtered;
  }, [students, search, sortKey, summaries]);

  const handleInlineScoreChange = (
    student: StudentRecord,
    section: 'membaca' | 'tahfizh' | 'hadits' | 'doaHarian',
    subjectId: string,
    raw: string
  ) => {
    const trimmed = raw.trim();
    let parsed: number | null = null;
    if (trimmed !== '') {
      const n = Number(trimmed);
      if (!Number.isNaN(n)) {
        parsed = Math.max(0, Math.min(100, Math.round(n)));
      }
    }
    const existing = student[section][subjectId] ?? { grade: null };
    onUpdateStudent({
      ...student,
      [section]: {
        ...student[section],
        [subjectId]: {
          ...existing,
          grade: parsed,
        },
      },
    });
  };

  const computeSubjectColumnAvg = (
    section: 'membaca' | 'tahfizh' | 'hadits' | 'doaHarian',
    subjectId: string
  ) => {
    let sum = 0;
    let count = 0;
    displayedStudents.forEach((s) => {
      const g = s[section][subjectId]?.grade;
      if (typeof g === 'number' && !Number.isNaN(g)) {
        sum += g;
        count += 1;
      }
    });
    return count > 0 ? Number((sum / count).toFixed(1)) : null;
  };

  const standardKkm = curriculum.membaca[0]?.kkm ?? 80;
  const qc1Id = curriculum.qualityControl[0]?.id ?? 'qc-1';
  const qc2Id = curriculum.qualityControl[1]?.id ?? 'qc-2';
  const qc1Title = curriculum.qualityControl[0]?.subject ?? 'Ibadah Aplikatif';
  const qc2Title = curriculum.qualityControl[1]?.subject ?? 'Akhlak Aplikatif';
  const semShort = formatSemesterShort(school.semesterLabel);
  const thnClean = school.academicYear.replace(/\s+/g, '');
  const tanggalFormatted = `${school.city}, ${school.reportDate}`;
  const kepsekFormatted = `( ${school.principalName} )`;
  const givenAt = school.givenAt || 'Bara';

  const tabs: { id: RecapTab; label: string }[] = [
    { id: 'rekapanResmi', label: 'Format Rekapan Resmi' },
    { id: 'membaca', label: 'Detail Membaca' },
    { id: 'tahfizh', label: 'Detail Tahfizh' },
    { id: 'doaHarian', label: "Detail Do'a Harian" },
    { id: 'hadits', label: 'Detail Hadits' },
  ];

  const renderDetailMatrix = (
    section: 'membaca' | 'tahfizh' | 'hadits' | 'doaHarian',
    defs: SubjectDefinition[]
  ) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
            <th className="sticky left-0 z-10 w-10 bg-slate-50 px-3 py-3 text-center font-semibold">
              NO
            </th>
            <th className="sticky left-10 z-10 min-w-[200px] border-r border-slate-200 bg-slate-50 px-3 py-3 font-semibold">
              NAMA SISWA
            </th>
            {defs.map((def) => (
              <th
                key={def.id}
                className="min-w-[105px] px-2.5 py-2.5 text-center font-semibold"
              >
                <div className="line-clamp-2 leading-snug">{def.subject}</div>
                <div className="mt-0.5 font-normal text-[11px] text-slate-500 tabular-nums">
                  KKM {def.kkm}
                </div>
              </th>
            ))}
            <th className="min-w-[90px] border-l border-slate-200 bg-amber-300/70 px-3 py-3 text-center font-bold text-slate-900">
              Rata-rata
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {displayedStudents.map((student, idx) => {
            const catSum = summaries[student.id][section];
            return (
              <tr key={student.id} className="hover:bg-slate-50/70">
                <td className="font-mono-tabular sticky left-0 z-10 bg-white px-3 py-2 text-center text-slate-500">
                  {idx + 1}
                </td>
                <td className="sticky left-10 z-10 border-r border-slate-200 bg-white px-3 py-2 font-medium text-slate-900">
                  <button
                    type="button"
                    onClick={() => onOpenRapor(student.id)}
                    className="text-left hover:text-emerald-700"
                  >
                    {student.name}
                  </button>
                </td>
                {defs.map((def) => {
                  const grade = student[section][def.id]?.grade ?? null;
                  const belowKkm = grade !== null && grade < def.kkm;
                  return (
                    <td key={def.id} className="px-2 py-1.5 text-center">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        placeholder="-"
                        aria-label={`Nilai ${def.subject} ${student.name}`}
                        value={grade === null ? '' : grade}
                        onChange={(e) =>
                          handleInlineScoreChange(
                            student,
                            section,
                            def.id,
                            e.target.value
                          )
                        }
                        className={`font-mono-tabular h-8 w-16 rounded border px-1.5 text-center text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600/20 ${
                          belowKkm
                            ? 'border-amber-300 bg-amber-50 text-amber-900'
                            : 'border-slate-200 bg-white text-slate-900 focus:border-emerald-700'
                        }`}
                      />
                      {belowKkm && (
                        <div className="mt-0.5 text-[10px] font-medium text-amber-700">
                          &lt; KKM
                        </div>
                      )}
                    </td>
                  );
                })}
                <td className="font-mono-tabular border-l border-slate-200 bg-amber-300/40 px-3 py-2 text-center font-bold text-slate-900">
                  {catSum.average ?? 0}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold text-slate-800">
            <td
              colSpan={2}
              className="sticky left-0 z-10 border-r border-slate-200 bg-slate-50 px-3 py-2.5 text-right"
            >
              Rata-rata Kelas
            </td>
            {defs.map((def) => {
              const colAvg = computeSubjectColumnAvg(section, def.id);
              return (
                <td
                  key={def.id}
                  className="font-mono-tabular px-2 py-2.5 text-center"
                >
                  {colAvg ?? '—'}
                </td>
              );
            })}
            <td className="border-l border-slate-200 bg-amber-300/50" />
          </tr>
        </tfoot>
      </table>
    </div>
  );

  return (
    <div className="recap-print-page space-y-5">
      {/* Top Toolbar (Screen Only) */}
      <div className="no-print flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">
            Rekapitulasi Nilai Rapor Peserta Didik
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {school.schoolName} · Kelas {school.className} · {school.semesterLabel} · {school.academicYear}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenEmailSync}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Mail className="h-3.5 w-3.5 text-emerald-700" />
            Rekam ke Email{pendingChangesCount > 0 ? ` (${pendingChangesCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => void exportRecapExcel(students, curriculum, school)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
            Unduh Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => void exportRecapPdf(students, curriculum, school)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <FileDown className="h-3.5 w-3.5 text-red-700" />
            Unduh PDF
          </button>
          <button
            type="button"
            onClick={onPrintRecap}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak Rekap
          </button>
        </div>
      </div>

      {/* 4-Column Summary Strip (Screen Only) */}
      <div className="no-print grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
        <div className="px-5 py-3.5">
          <div className="text-xs font-medium text-slate-500">Total Peserta Didik</div>
          <div className="font-mono-tabular mt-1 text-xl font-semibold text-slate-900">
            {students.length}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Kelas {school.className}</div>
        </div>
        <div className="px-5 py-3.5">
          <div className="text-xs font-medium text-slate-500">Rata-Rata IP Kelas</div>
          <div className="font-mono-tabular mt-1 text-xl font-semibold text-slate-900">
            {classStats.avgIp}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            Dari 4 aspek (Membaca, Tahfizh, Do&apos;a, Hadits)
          </div>
        </div>
        <div className="px-5 py-3.5">
          <div className="text-xs font-medium text-slate-500">Ketuntasan KKM</div>
          <div className="font-mono-tabular mt-1 text-xl font-semibold text-emerald-700">
            {classStats.kkmRate}%
          </div>
          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {classStats.totalPassed} dari {classStats.totalFilled} nilai tuntas
          </div>
        </div>
        <div className="px-5 py-3.5">
          <div className="text-xs font-medium text-slate-500">Total Ketidakhadiran</div>
          <div className="font-mono-tabular mt-1 text-xl font-semibold text-slate-900">
            {classStats.totalAbsences} hari
          </div>
          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
            Unexcused {classStats.sumUnexcused} · Permission {classStats.sumPermission} · Sick {classStats.sumSick}
          </div>
        </div>
      </div>

      {/* Main Sheet Container */}
      <div className="recap-print-area rounded-xl border border-slate-200 bg-white">
        {/* Filter & Tab Strip (Screen Only) */}
        <div className="no-print flex flex-col gap-3 border-b border-slate-200 px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari siswa..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-8 w-44 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="inline-flex items-center gap-1.5">
              <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
              <select
                aria-label="Urutkan rekapan"
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
                className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-emerald-700 focus:outline-none"
              >
                <option value="default">Urutan Daftar</option>
                <option value="name">Nama (A–Z)</option>
                <option value="rank">Peringkat (1–Terakhir)</option>
                <option value="ipAsc">IP Terendah</option>
              </select>
            </div>
          </div>
        </div>

        {/* Official Rekapan Table (Exact PDF Format) */}
        {activeTab === 'rekapanResmi' ? (
          <div className="p-4 sm:p-5 print:p-0">
            {/* Formal Kop Header matching Rekapan PDF */}
            <div className="mb-4 flex items-center justify-center gap-6 text-black">
              <div className="flex w-14 shrink-0 items-center justify-center">
                <SchoolEmblem
                  className="h-14 w-14"
                  customLogoDataUrl={school.customLogoDataUrl}
                  schoolName={school.schoolName}
                />
              </div>
              <div className="text-center font-serif leading-tight">
                <h2 className="text-[13px] font-bold uppercase tracking-wide">
                  RAPOR PESERTA DIDIK
                </h2>
                <p className="text-[13px] font-bold uppercase">{school.schoolName}</p>
                <p className="text-[12px] font-bold uppercase">{school.semesterLabel}</p>
              </div>
              <div className="w-14 shrink-0" aria-hidden="true" />
            </div>

            <div className="overflow-x-auto print:overflow-visible">
              <table className="recap-excel-table w-full border-collapse border-[1.5px] border-black font-serif text-[10.5px] text-black">
                <thead>
                  <tr className="bg-white text-center font-bold leading-tight">
                    <th rowSpan={2} className="w-[26px] border border-black px-1 py-1.5">
                      NO
                    </th>
                    <th rowSpan={2} className="w-[56px] border border-black px-1.5 py-1.5">
                      NIS
                    </th>
                    <th rowSpan={2} className="min-w-[155px] border border-black px-2 py-1.5">
                      NAMA SISWA
                    </th>
                    <th colSpan={5} className="border border-black px-1.5 py-1">
                      Mata Pelajaran dan Nilai
                    </th>
                    <th className="w-[40px] border border-black bg-[#facc15] px-1 py-1">
                      Jml
                    </th>
                    <th className="w-[40px] border border-black bg-[#facc15] px-1 py-1" />
                    <th rowSpan={2} className="w-[38px] border border-black px-1 py-1">
                      Peringkat
                    </th>
                    <th rowSpan={2} className="w-[52px] border border-black px-1 py-1">
                      Kelas
                    </th>
                    <th rowSpan={2} className="min-w-[98px] border border-black px-1.5 py-1">
                      Wali Kelas
                    </th>
                    <th rowSpan={2} className="w-[54px] border border-black px-1 py-1">
                      {qc1Title}
                    </th>
                    <th rowSpan={2} className="w-[54px] border border-black px-1 py-1">
                      {qc2Title}
                    </th>
                    <th colSpan={3} className="border border-black px-1.5 py-1">
                      ABSENSI
                    </th>
                    <th rowSpan={2} className="w-[42px] border border-black px-1 py-1">
                      SEM
                    </th>
                    <th rowSpan={2} className="w-[62px] border border-black px-1 py-1">
                      THN
                    </th>
                    <th rowSpan={2} className="w-[62px] border border-black px-1 py-1">
                      Diberikan di
                    </th>
                    <th rowSpan={2} className="min-w-[100px] border border-black px-1.5 py-1">
                      Tanggal
                    </th>
                    <th rowSpan={2} className="min-w-[96px] border border-black px-1.5 py-1">
                      KEPSEK
                    </th>
                    <th rowSpan={2} className="min-w-[140px] max-w-[180px] border border-black px-2 py-1">
                      Catatan
                    </th>
                  </tr>
                  <tr className="bg-white text-center font-bold leading-tight">
                    <th className="w-[36px] border border-black px-1 py-1">KKM</th>
                    <th className="w-[58px] border border-black px-1 py-1">MEMBACA</th>
                    <th className="w-[54px] border border-black px-1 py-1">TAHFIZH</th>
                    <th className="w-[52px] border border-black px-1 py-1">
                      DO&apos;A HARIAN
                    </th>
                    <th className="w-[46px] border border-black px-1 py-1">HADITS</th>
                    <th className="border border-black bg-[#facc15] px-1 py-1" />
                    <th className="border border-black bg-[#facc15] px-1 py-1">IP</th>
                    <th className="w-[54px] border border-black px-1 py-1">
                      Unexcused Absence
                    </th>
                    <th className="w-[54px] border border-black px-1 py-1">Permission</th>
                    <th className="w-[38px] border border-black px-1 py-1">Sick</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedStudents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={24}
                        className="border border-black px-4 py-8 text-center text-xs text-slate-600"
                      >
                        Tidak ada siswa yang sesuai dengan pencarian.
                      </td>
                    </tr>
                  ) : (
                    displayedStudents.map((student, idx) => {
                      const sum = summaries[student.id];
                      const mVal = sum.membaca.average ?? 0;
                      const tVal = sum.tahfizh.average ?? 0;
                      const dVal = sum.doaHarian.average ?? 0;
                      const hVal = sum.hadits.average ?? 0;
                      return (
                        <tr key={student.id} className="hover:bg-slate-50">
                          <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="border border-black px-1.5 py-0.5 text-center tabular-nums">
                            {student.nis}
                          </td>
                          <td className="border border-black px-1.5 py-0.5 text-left font-medium uppercase">
                            <button
                              type="button"
                              onClick={() => onOpenRapor(student.id)}
                              title="Klik untuk membuka Rapor siswa ini"
                              className="text-left hover:text-emerald-800 hover:underline print:no-underline"
                            >
                              {student.name}
                            </button>
                          </td>
                          <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                            {standardKkm}
                          </td>
                          <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                            {mVal}
                          </td>
                          <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                            {tVal}
                          </td>
                          <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                            {dVal}
                          </td>
                          <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                            {hVal}
                          </td>
                          <td className="border border-black bg-[#facc15] px-1 py-0.5 text-center font-bold tabular-nums">
                            {sum.categorySumJml}
                          </td>
                          <td className="border border-black bg-[#facc15] px-1 py-0.5 text-center font-bold tabular-nums">
                            {sum.categoryIp}
                          </td>
                          <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                            {sum.rank ?? ''}
                          </td>
                          <td className="border border-black px-1 py-0.5 text-center whitespace-nowrap">
                            {school.className}
                          </td>
                          <td className="border border-black px-1.5 py-0.5 text-center whitespace-nowrap">
                            {school.teacherName}
                          </td>
                          <td className="border border-black px-1 py-0.5 text-center font-semibold">
                            {student.qualityControl[qc1Id] || ''}
                          </td>
                          <td className="border border-black px-1 py-0.5 text-center font-semibold">
                            {student.qualityControl[qc2Id] || ''}
                          </td>
                          <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                            {student.attendance.unexcused}
                          </td>
                          <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                            {student.attendance.permission}
                          </td>
                          <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                            {student.attendance.sick}
                          </td>
                          <td className="border border-black px-1 py-0.5 text-center">
                            {semShort}
                          </td>
                          <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                            {thnClean}
                          </td>
                          <td className="border border-black px-1 py-0.5 text-center">
                            {givenAt}
                          </td>
                          <td className="border border-black px-1.5 py-0.5 text-center whitespace-nowrap">
                            {tanggalFormatted}
                          </td>
                          <td className="border border-black px-1.5 py-0.5 text-center whitespace-nowrap">
                            {kepsekFormatted}
                          </td>
                          <td
                            title={student.notes}
                            className="max-w-[180px] truncate border border-black px-1.5 py-0.5 text-left"
                          >
                            {student.notes}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeTab === 'membaca' ? (
          renderDetailMatrix('membaca', curriculum.membaca)
        ) : activeTab === 'tahfizh' ? (
          renderDetailMatrix('tahfizh', curriculum.tahfizh)
        ) : activeTab === 'doaHarian' ? (
          renderDetailMatrix('doaHarian', curriculum.doaHarian)
        ) : (
          renderDetailMatrix('hadits', curriculum.hadits)
        )}
      </div>
    </div>
  );
};
