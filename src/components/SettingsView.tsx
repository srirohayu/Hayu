import React, { useState } from 'react';
import { Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import {
  CurriculumConfig,
  SchoolSettings,
  SubjectDefinition,
} from '../types/rapor';
import { SchoolEmblem } from './SchoolEmblem';

interface SettingsViewProps {
  school: SchoolSettings;
  curriculum: CurriculumConfig;
  onUpdateSchool: (next: SchoolSettings) => void;
  onUpdateCurriculum: (next: CurriculumConfig) => void;
  onResetDefaults: () => void;
}

type CurriculumTab = 'membaca' | 'tahfizh' | 'hadits' | 'doaHarian' | 'qualityControl';

export const SettingsView: React.FC<SettingsViewProps> = ({
  school,
  curriculum,
  onUpdateSchool,
  onUpdateCurriculum,
  onResetDefaults,
}) => {
  const [activeTab, setActiveTab] = useState<CurriculumTab>('membaca');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateSchool({ ...school, customLogoDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubjectUpdate = (
    section: Exclude<CurriculumTab, 'qualityControl'>,
    id: string,
    patch: Partial<SubjectDefinition>
  ) => {
    onUpdateCurriculum({
      ...curriculum,
      [section]: curriculum[section].map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  const handleAddSubject = (section: Exclude<CurriculumTab, 'qualityControl'>) => {
    const newItem: SubjectDefinition = {
      id: `${section}-${Date.now()}`,
      subject: 'Materi Baru',
      defaultTopic: section === 'membaca' || section === 'tahfizh' ? '' : undefined,
      kkm: 80,
      hasTopic: section === 'membaca' || section === 'tahfizh',
    };
    onUpdateCurriculum({
      ...curriculum,
      [section]: [...curriculum[section], newItem],
    });
  };

  const handleRemoveSubject = (
    section: Exclude<CurriculumTab, 'qualityControl'>,
    id: string
  ) => {
    onUpdateCurriculum({
      ...curriculum,
      [section]: curriculum[section].filter((item) => item.id !== id),
    });
  };

  const handleQcUpdate = (id: string, subject: string) => {
    onUpdateCurriculum({
      ...curriculum,
      qualityControl: curriculum.qualityControl.map((q) =>
        q.id === id ? { ...q, subject } : q
      ),
    });
  };

  const handleAddQc = () => {
    onUpdateCurriculum({
      ...curriculum,
      qualityControl: [
        ...curriculum.qualityControl,
        { id: `qc-${Date.now()}`, subject: 'Aspek Baru' },
      ],
    });
  };

  const handleRemoveQc = (id: string) => {
    onUpdateCurriculum({
      ...curriculum,
      qualityControl: curriculum.qualityControl.filter((q) => q.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">
            Pengaturan Sekolah &amp; Kurikulum
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Sesuaikan kop rapor, tanda tangan wali kelas/kepala sekolah, serta daftar materi &amp; KKM.
          </p>
        </div>

        <div className="shrink-0">
          {confirmReset ? (
            <div className="inline-flex items-center gap-2">
              <span className="text-xs text-slate-600">Reset semua data?</span>
              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
              >
                Ya, Reset Awal
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Data Contoh
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-start">
        {/* School Identity & Signature Settings */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2.5">
            Identitas Sekolah &amp; Penandatanganan
          </h2>

          {/* Logo Upload */}
          <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-1">
              <SchoolEmblem
                className="h-14 w-14"
                customLogoDataUrl={school.customLogoDataUrl}
                schoolName={school.schoolName}
              />
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-700">Logo Sekolah (Kop &amp; Watermark)</div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  <Upload className="h-3.5 w-3.5" />
                  Unggah Logo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {school.customLogoDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSchool({ ...school, customLogoDataUrl: null })
                    }
                    className="text-xs font-medium text-slate-500 hover:text-slate-800"
                  >
                    Pakai Logo Bawaan
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Nama Sekolah
              </label>
              <input
                type="text"
                value={school.schoolName}
                onChange={(e) =>
                  onUpdateSchool({ ...school, schoolName: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Alamat Sekolah (Gunakan Enter untuk baris baru)
              </label>
              <textarea
                rows={3}
                value={school.schoolAddress}
                onChange={(e) =>
                  onUpdateSchool({ ...school, schoolAddress: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Kelas
              </label>
              <input
                type="text"
                value={school.className}
                onChange={(e) =>
                  onUpdateSchool({ ...school, className: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Tahun Pelajaran
              </label>
              <input
                type="text"
                value={school.academicYear}
                onChange={(e) =>
                  onUpdateSchool({ ...school, academicYear: e.target.value })
                }
                className="font-mono-tabular w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Judul Semester (Kop)
              </label>
              <input
                type="text"
                value={school.semesterLabel}
                onChange={(e) =>
                  onUpdateSchool({ ...school, semesterLabel: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Semester (Identitas)
              </label>
              <input
                type="text"
                value={school.semesterNumber}
                onChange={(e) =>
                  onUpdateSchool({ ...school, semesterNumber: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Diberikan di (Rekap)
              </label>
              <input
                type="text"
                value={school.givenAt ?? 'Bara'}
                onChange={(e) =>
                  onUpdateSchool({ ...school, givenAt: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Kota (Tanda Tangan)
              </label>
              <input
                type="text"
                value={school.city}
                onChange={(e) =>
                  onUpdateSchool({ ...school, city: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Tanggal Rapor
              </label>
              <input
                type="text"
                value={school.reportDate}
                onChange={(e) =>
                  onUpdateSchool({ ...school, reportDate: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Jabatan Kepala Sekolah
              </label>
              <input
                type="text"
                value={school.principalTitle}
                onChange={(e) =>
                  onUpdateSchool({ ...school, principalTitle: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Nama Kepala Sekolah
              </label>
              <input
                type="text"
                value={school.principalName}
                onChange={(e) =>
                  onUpdateSchool({ ...school, principalName: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Jabatan Wali Kelas
              </label>
              <input
                type="text"
                value={school.teacherTitle}
                onChange={(e) =>
                  onUpdateSchool({ ...school, teacherTitle: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Nama Wali Kelas
              </label>
              <input
                type="text"
                value={school.teacherName}
                onChange={(e) =>
                  onUpdateSchool({ ...school, teacherName: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Email Tujuan Rekaman Data
              </label>
              <input
                type="email"
                value={school.recordEmail ?? 'tkitalhafizhassunnah@gmail.com'}
                onChange={(e) =>
                  onUpdateSchool({ ...school, recordEmail: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Curriculum & KKM Editor */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Daftar Materi &amp; Standar KKM
            </h2>
            <button
              type="button"
              onClick={() =>
                activeTab === 'qualityControl'
                  ? handleAddQc()
                  : handleAddSubject(activeTab)
              }
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Baris
            </button>
          </div>

          <div className="mb-4 flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: 'membaca', label: 'Membaca' },
                { id: 'tahfizh', label: 'Tahfizh' },
                { id: 'hadits', label: 'Hadits' },
                { id: 'doaHarian', label: "Do'a Harian" },
                { id: 'qualityControl', label: 'Quality Control' },
              ] as const
            ).map((tab) => (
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

          {activeTab === 'qualityControl' ? (
            <div className="space-y-2.5">
              {curriculum.qualityControl.map((qc, idx) => (
                <div key={qc.id} className="flex items-center gap-2">
                  <span className="font-mono-tabular w-6 text-xs text-slate-400">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={qc.subject}
                    onChange={(e) => handleQcUpdate(qc.id, e.target.value)}
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-emerald-700 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveQc(qc.id)}
                    aria-label="Hapus item"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="max-h-[480px] space-y-2.5 overflow-y-auto pr-1">
              {curriculum[activeTab].map((item, idx) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-100 bg-slate-50/50 p-2"
                >
                  <span className="font-mono-tabular w-6 text-center text-xs text-slate-400">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={item.subject}
                    onChange={(e) =>
                      handleSubjectUpdate(activeTab, item.id, {
                        subject: e.target.value,
                      })
                    }
                    placeholder="Nama Materi / Surat / Doa"
                    className="min-w-[160px] flex-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm focus:border-emerald-700 focus:outline-none"
                  />
                  {item.hasTopic && (
                    <input
                      type="text"
                      value={item.defaultTopic ?? ''}
                      onChange={(e) =>
                        handleSubjectUpdate(activeTab, item.id, {
                          defaultTopic: e.target.value,
                        })
                      }
                      placeholder="Topic standar"
                      className="w-36 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-700 focus:outline-none"
                    />
                  )}
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-slate-500">KKM</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={item.kkm}
                      onChange={(e) =>
                        handleSubjectUpdate(activeTab, item.id, {
                          kkm: Number(e.target.value) || 0,
                        })
                      }
                      className="font-mono-tabular w-16 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-center text-sm focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveSubject(activeTab, item.id)}
                    aria-label={`Hapus ${item.subject}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
