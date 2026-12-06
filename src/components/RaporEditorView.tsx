import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileDown,
  FileSpreadsheet,
  FileText,
  Mail,
  Plus,
  Printer,
  RotateCcw,
} from 'lucide-react';
import {
  CurriculumConfig,
  QualityGrade,
  SchoolSettings,
  StudentRecord,
  SubjectDefinition,
} from '../types/rapor';
import { computeStudentSummary } from '../utils/calculations';
import { exportRaporExcel } from '../utils/excelExport';
import { exportRaporPdf } from '../utils/pdfExport';
import { RaporDocument } from './RaporDocument';

interface RaporEditorViewProps {
  students: StudentRecord[];
  selectedStudentId: string;
  onSelectStudent: (id: string) => void;
  onUpdateStudent: (updated: StudentRecord) => void;
  onOpenAddStudentModal: () => void;
  onPrintSingle: () => void;
  onPrintAll: () => void;
  onOpenEmailSync: () => void;
  pendingChangesCount: number;
  school: SchoolSettings;
  curriculum: CurriculumConfig;
}

type EditorTab = 'identitas' | 'membaca' | 'tahfizh' | 'hadits' | 'doa' | 'qc';
type ScoreSectionKey = 'membaca' | 'tahfizh' | 'hadits' | 'doaHarian';

export const RaporEditorView: React.FC<RaporEditorViewProps> = ({
  students,
  selectedStudentId,
  onSelectStudent,
  onUpdateStudent,
  onOpenAddStudentModal,
  onPrintSingle,
  onPrintAll,
  onOpenEmailSync,
  pendingChangesCount,
  school,
  curriculum,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('membaca');
  const [previewZoom, setPreviewZoom] = useState<'fit' | 'actual'>('fit');

  const currentIndex = useMemo(() => {
    const idx = students.findIndex((s) => s.id === selectedStudentId);
    return idx >= 0 ? idx : 0;
  }, [students, selectedStudentId]);

  const student = students[currentIndex] ?? null;

  const summary = useMemo(() => {
    if (!student) return null;
    return computeStudentSummary(student, curriculum);
  }, [student, curriculum]);

  if (!student || !summary) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-10 text-center">
        <FileText className="mx-auto mb-3 h-8 w-8 text-slate-400" />
        <h2 className="text-lg font-semibold text-slate-900">Belum Ada Data Siswa</h2>
        <p className="mt-1 text-sm text-slate-600">
          Tambahkan siswa terlebih dahulu untuk mulai mengisi nilai rapor dan mencetak dokumen.
        </p>
        <button
          type="button"
          onClick={onOpenAddStudentModal}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Tambah Siswa Pertama
        </button>
      </div>
    );
  }

  const handleScoreChange = (
    section: ScoreSectionKey,
    subjectId: string,
    rawValue: string
  ) => {
    const trimmed = rawValue.trim();
    let parsed: number | null = null;
    if (trimmed !== '') {
      const num = Number(trimmed);
      if (!Number.isNaN(num)) {
        parsed = Math.max(0, Math.min(100, Math.round(num)));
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

  const handleTopicChange = (
    section: ScoreSectionKey,
    subjectId: string,
    topicValue: string
  ) => {
    const existing = student[section][subjectId] ?? { grade: null };
    onUpdateStudent({
      ...student,
      [section]: {
        ...student[section],
        [subjectId]: {
          ...existing,
          topic: topicValue,
        },
      },
    });
  };

  const handleFillEmptyWithKkm = (
    section: ScoreSectionKey,
    defs: SubjectDefinition[]
  ) => {
    const nextSection = { ...student[section] };
    defs.forEach((def) => {
      const curr = nextSection[def.id];
      if (!curr || curr.grade === null || curr.grade === undefined) {
        nextSection[def.id] = {
          ...curr,
          grade: def.kkm,
        };
      }
    });
    onUpdateStudent({
      ...student,
      [section]: nextSection,
    });
  };

  const handleQualityChange = (qcId: string, grade: QualityGrade) => {
    onUpdateStudent({
      ...student,
      qualityControl: {
        ...student.qualityControl,
        [qcId]: grade,
      },
    });
  };

  const handleAttendanceChange = (
    field: 'unexcused' | 'permission' | 'sick',
    value: number
  ) => {
    const safeVal = Math.max(0, Math.min(365, Math.round(value)));
    onUpdateStudent({
      ...student,
      attendance: {
        ...student.attendance,
        [field]: safeVal,
      },
    });
  };

  const applyNotesTemplate = () => {
    const callName = student.nickname.trim() || student.name.split(' ')[0] || 'Anakda';
    onUpdateStudent({
      ...student,
      notes: `Alhamdulillah Anakda ${callName} mempunyai komitmen yang tinggi untuk belajar dengan teliti dan menggunakan waktu secara efisien. ${callName} selalu berusaha untuk positif, jujur dan tekun, serta mandiri dalam mengerjakan tugas. Semoga terus ditingkatkan dan jangan lupa berdo'a kepada Allah 'Azza wa Jalla agar diberi kecerdasan dan kemudahan dalam menuntut ilmu. BarakALLAHU Fikum wa JazakALLAHU Khairan`,
    });
  };

  const goPrev = () => {
    const prevIdx = currentIndex > 0 ? currentIndex - 1 : students.length - 1;
    onSelectStudent(students[prevIdx].id);
  };

  const goNext = () => {
    const nextIdx = currentIndex < students.length - 1 ? currentIndex + 1 : 0;
    onSelectStudent(students[nextIdx].id);
  };

  const tabs: { id: EditorTab; label: string }[] = [
    { id: 'membaca', label: 'Membaca' },
    { id: 'tahfizh', label: 'Tahfizh' },
    { id: 'hadits', label: 'Hadits' },
    { id: 'doa', label: "Do'a" },
    { id: 'qc', label: 'QC & Absen' },
    { id: 'identitas', label: 'Identitas & Catatan' },
  ];

  const renderScoreList = (
    sectionKey: ScoreSectionKey,
    defs: SubjectDefinition[],
    allowTopicEdit: boolean
  ) => {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <p className="text-xs text-slate-500">
            Isi nilai 0–100. Nilai di bawah KKM ditandai untuk perhatian khusus.
          </p>
          <button
            type="button"
            onClick={() => handleFillEmptyWithKkm(sectionKey, defs)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3 w-3" />
            Isi Kosong = KKM
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {defs.map((def, idx) => {
            const entry = student[sectionKey][def.id];
            const gradeVal = entry?.grade ?? null;
            const topicVal =
              entry?.topic !== undefined ? entry.topic : def.defaultTopic ?? '';
            const isBelowKkm =
              gradeVal !== null && gradeVal < def.kkm;
            const isPassed =
              gradeVal !== null && gradeVal >= def.kkm;

            return (
              <div key={def.id} className="py-2.5 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono-tabular text-xs text-slate-400">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-sm font-medium text-slate-900">
                        {def.subject}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 pl-6 text-xs text-slate-500">
                      <span className="tabular-nums">KKM {def.kkm}</span>
                      {isBelowKkm && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-amber-700">
                            Belum Tuntas (&lt; KKM)
                          </span>
                        </>
                      )}
                      {isPassed && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-emerald-700">
                            Tuntas
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0">
                    <label className="sr-only" htmlFor={`grade-${def.id}`}>
                      Nilai {def.subject}
                    </label>
                    <input
                      id={`grade-${def.id}`}
                      type="number"
                      min={0}
                      max={100}
                      placeholder="-"
                      value={gradeVal === null ? '' : gradeVal}
                      onChange={(e) =>
                        handleScoreChange(sectionKey, def.id, e.target.value)
                      }
                      className={`font-mono-tabular w-20 rounded-lg border px-2.5 py-1.5 text-center text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-600/20 ${
                        isBelowKkm
                          ? 'border-amber-300 bg-amber-50 text-amber-900 focus:border-amber-600'
                          : 'border-slate-200 bg-white text-slate-900 focus:border-emerald-700'
                      }`}
                    />
                  </div>
                </div>

                {allowTopicEdit && (
                  <div className="mt-2 pl-6">
                    <input
                      type="text"
                      value={topicVal}
                      placeholder="Materi / halaman / ayat..."
                      onChange={(e) =>
                        handleTopicChange(sectionKey, def.id, e.target.value)
                      }
                      className="w-full rounded-md border border-slate-200 bg-slate-50/70 px-2.5 py-1 text-xs text-slate-700 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:outline-none"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Workspace Student Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={goPrev}
              title="Siswa Sebelumnya"
              aria-label="Siswa Sebelumnya"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <select
              aria-label="Pilih Peserta Didik"
              value={student.id}
              onChange={(e) => onSelectStudent(e.target.value)}
              className="h-9 min-w-[230px] max-w-[300px] rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-emerald-700 focus:outline-none"
            >
              {students.map((s, idx) => (
                <option key={s.id} value={s.id}>
                  {idx + 1}. {s.name} ({s.nis})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={goNext}
              title="Siswa Berikutnya"
              aria-label="Siswa Berikutnya"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenAddStudentModal}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Siswa Baru
          </button>

          <div className="hidden items-center gap-2 pl-2 text-xs text-slate-500 sm:flex tabular-nums">
            <span>
              Rata-rata:{' '}
              <strong className="font-semibold text-slate-900">
                {summary.overallAverage !== null ? summary.overallAverage : '—'}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Tuntas KKM:{' '}
              <strong className="font-semibold text-slate-900">
                {summary.totalPassedKkm}/{summary.totalSubjects}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Absen:{' '}
              <strong className="font-semibold text-slate-900">
                {summary.totalAbsences} hari
              </strong>
            </span>
          </div>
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
            onClick={() => {
              const safeName = student.name.replace(/[^a-zA-Z0-9_-]/g, '_');
              void exportRaporExcel(
                [student],
                curriculum,
                school,
                `Rapor_${safeName}.xlsx`
              );
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
            Excel Rapor
          </button>
          <button
            type="button"
            onClick={() => {
              const safeName = student.name.replace(/[^a-zA-Z0-9_-]/g, '_');
              void exportRaporPdf(
                [student],
                curriculum,
                school,
                `Rapor_${safeName}.pdf`
              );
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <FileDown className="h-3.5 w-3.5 text-red-700" />
            PDF Rapor
          </button>
          <button
            type="button"
            onClick={onPrintAll}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak Semua ({students.length})
          </button>
          <button
            type="button"
            onClick={onPrintSingle}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak Rapor
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Left Editor | Right Live A4 Preview */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[460px_1fr]">
        {/* Left Editor Panel */}
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-4 pt-3 pb-2.5">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 truncate">
                  {student.name}
                </h2>
                <p className="text-xs text-slate-500 tabular-nums">
                  NIS {student.nis} · Kelas {school.className}
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
                {summary.totalFilled}/{summary.totalSubjects} terisi
              </span>
            </div>

            {/* Segmented Tab Bar */}
            <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[720px] overflow-y-auto p-4">
            {activeTab === 'membaca' &&
              renderScoreList('membaca', curriculum.membaca, true)}

            {activeTab === 'tahfizh' &&
              renderScoreList('tahfizh', curriculum.tahfizh, true)}

            {activeTab === 'hadits' &&
              renderScoreList('hadits', curriculum.hadits, false)}

            {activeTab === 'doa' &&
              renderScoreList('doaHarian', curriculum.doaHarian, false)}

            {activeTab === 'qc' && (
              <div className="space-y-6">
                {/* Quality Control */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                    Quality Control
                  </h3>
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {curriculum.qualityControl.map((qc) => {
                      const currentGrade = student.qualityControl[qc.id] ?? '';
                      return (
                        <div
                          key={qc.id}
                          className="flex items-center justify-between gap-3 px-3.5 py-3"
                        >
                          <span className="text-sm font-medium text-slate-900">
                            {qc.subject}
                          </span>
                          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                            {(['A', 'B', 'C', 'D'] as const).map((g) => (
                              <button
                                key={g}
                                type="button"
                                onClick={() =>
                                  handleQualityChange(
                                    qc.id,
                                    currentGrade === g ? '' : g
                                  )
                                }
                                className={`h-8 w-8 rounded-md text-xs font-semibold transition-colors ${
                                  currentGrade === g
                                    ? 'bg-emerald-700 text-white'
                                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                                }`}
                              >
                                {g}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Attendance */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                    Attendance (Ketidakhadiran)
                  </h3>
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {[
                      {
                        key: 'unexcused' as const,
                        label: 'Unexcused Absence',
                        sub: 'Tanpa Keterangan (Alpha)',
                      },
                      {
                        key: 'permission' as const,
                        label: 'Permission',
                        sub: 'Izin',
                      },
                      {
                        key: 'sick' as const,
                        label: 'Sick',
                        sub: 'Sakit',
                      },
                    ].map((item) => (
                      <div
                        key={item.key}
                        className="flex items-center justify-between gap-3 px-3.5 py-3"
                      >
                        <div>
                          <div className="text-sm font-medium text-slate-900">
                            {item.label}
                          </div>
                          <div className="text-xs text-slate-500">{item.sub}</div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleAttendanceChange(
                                item.key,
                                student.attendance[item.key] - 1
                              )
                            }
                            aria-label={`Kurangi ${item.label}`}
                            className="h-8 w-8 rounded-md border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min={0}
                            value={student.attendance[item.key]}
                            onChange={(e) =>
                              handleAttendanceChange(
                                item.key,
                                Number(e.target.value) || 0
                              )
                            }
                            className="font-mono-tabular h-8 w-14 rounded-md border border-slate-200 bg-white text-center text-sm font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleAttendanceChange(
                                item.key,
                                student.attendance[item.key] + 1
                              )
                            }
                            aria-label={`Tambah ${item.label}`}
                            className="h-8 w-8 rounded-md border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'identitas' && (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="student-name"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Nama Peserta Didik (Lengkap)
                  </label>
                  <input
                    id="student-name"
                    type="text"
                    value={student.name}
                    onChange={(e) =>
                      onUpdateStudent({
                        ...student,
                        name: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="student-nickname"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Nama Panggilan (untuk Catatan)
                    </label>
                    <input
                      id="student-nickname"
                      type="text"
                      value={student.nickname}
                      onChange={(e) =>
                        onUpdateStudent({ ...student, nickname: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="student-nis"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      NIS / Nomor Induk
                    </label>
                    <input
                      id="student-nis"
                      type="text"
                      value={student.nis}
                      onChange={(e) =>
                        onUpdateStudent({ ...student, nis: e.target.value })
                      }
                      className="font-mono-tabular w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label
                      htmlFor="student-notes"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Notes (Catatan Wali Kelas)
                    </label>
                    <button
                      type="button"
                      onClick={applyNotesTemplate}
                      className="text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
                    >
                      Gunakan Template Catatan
                    </button>
                  </div>
                  <textarea
                    id="student-notes"
                    rows={6}
                    value={student.notes}
                    onChange={(e) =>
                      onUpdateStudent({ ...student, notes: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm leading-relaxed text-slate-900 focus:border-emerald-700 focus:outline-none"
                    placeholder="Tulis catatan perkembangan ananda..."
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right Live A4 Preview */}
        <section className="rounded-xl border border-slate-200 bg-slate-100/80 p-4">
          <div className="mb-3 flex items-center justify-between gap-4">
            <div className="text-xs text-slate-600">
              <span className="font-semibold text-slate-900">Pratinjau Dokumen Rapor A4</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>Sesuai format cetak resmi sekolah</span>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-200/80 p-0.5">
              <button
                type="button"
                onClick={() => setPreviewZoom('fit')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  previewZoom === 'fit'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sesuaikan Lebar
              </button>
              <button
                type="button"
                onClick={() => setPreviewZoom('actual')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  previewZoom === 'actual'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Ukuran Penuh
              </button>
            </div>
          </div>

          <div
            className={
              previewZoom === 'actual'
                ? 'overflow-x-auto pb-2'
                : 'overflow-hidden'
            }
          >
            <div
              className={
                previewZoom === 'actual' ? 'min-w-[794px]' : 'w-full'
              }
            >
              <RaporDocument
                student={student}
                school={school}
                curriculum={curriculum}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
