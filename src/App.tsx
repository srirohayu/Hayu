/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Printer } from 'lucide-react';
import { EmailSyncModal } from './components/EmailSyncModal';
import { RaporDocument } from './components/RaporDocument';
import { RaporEditorView } from './components/RaporEditorView';
import { RecapView } from './components/RecapView';
import { SettingsView } from './components/SettingsView';
import { StudentsView } from './components/StudentsView';
import { createEmptyStudent, DEFAULT_APP_DATA } from './data/defaults';
import { initAuth } from './services/gmailSync';
import { AppData, AppPage, CurriculumConfig, SchoolSettings, StudentRecord } from './types/rapor';

const STORAGE_KEY = 'rapor_tk_alhafizh_data_v1';

function loadInitialData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      if (parsed && parsed.school && parsed.curriculum && Array.isArray(parsed.students)) {
        parsed.school = {
          ...parsed.school,
          schoolName:
            parsed.school.schoolName === 'TK ISLAM TERPADU AL-HAFIZH'
              ? 'TK IT AL HAFIZH'
              : parsed.school.schoolName,
          givenAt: parsed.school.givenAt ?? 'Bara',
          recordEmail: parsed.school.recordEmail ?? 'tkitalhafizhassunnah@gmail.com',
        };
        return parsed;
      }
    }
  } catch {
    // Fallback to default dataset if storage is unreadable
  }
  return DEFAULT_APP_DATA;
}

export default function App() {
  const [data, setData] = useState<AppData>(loadInitialData);
  const [activePage, setActivePage] = useState<AppPage>('rapor');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    () => loadInitialData().students[0]?.id ?? ''
  );
  const [printMode, setPrintMode] = useState<'single' | 'all' | 'recap'>('single');
  const [showAddModal, setShowAddModal] = useState(false);
  const [modalName, setModalName] = useState('');
  const [modalNickname, setModalNickname] = useState('');
  const [modalNis, setModalNis] = useState('');
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [hasGmailToken, setHasGmailToken] = useState(false);
  const [pendingChangesCount, setPendingChangesCount] = useState(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user) => {
        setAuthUser(user);
        setHasGmailToken(true);
      },
      (user) => {
        setAuthUser(user);
        setHasGmailToken(false);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }, [data]);

  const currentStudent =
    data.students.find((s) => s.id === selectedStudentId) ?? data.students[0] ?? null;

  const triggerPrint = (mode: 'single' | 'all' | 'recap') => {
    setPrintMode(mode);
    window.setTimeout(() => {
      window.print();
    }, 80);
  };

  const handleUpdateStudent = (updated: StudentRecord) => {
    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === updated.id ? updated : s)),
    }));
    setPendingChangesCount((c) => c + 1);
  };

  const handleAddStudent = (name: string, nickname: string, nis: string) => {
    const next = createEmptyStudent(name, nickname, nis, data.curriculum);
    setData((prev) => ({
      ...prev,
      students: [...prev.students, next],
    }));
    setSelectedStudentId(next.id);
    setPendingChangesCount((c) => c + 1);
  };

  const handleBulkAddStudents = (
    entries: { name: string; nickname: string; nis: string }[]
  ) => {
    const created = entries.map((e) =>
      createEmptyStudent(e.name, e.nickname, e.nis, data.curriculum)
    );
    setData((prev) => ({
      ...prev,
      students: [...prev.students, ...created],
    }));
    if (created[0]) {
      setSelectedStudentId(created[0].id);
    }
    setPendingChangesCount((c) => c + created.length);
  };

  const handleUpdateStudentMeta = (
    id: string,
    name: string,
    nickname: string,
    nis: string
  ) => {
    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === id
          ? { ...s, name: name.toUpperCase(), nickname, nis }
          : s
      ),
    }));
    setPendingChangesCount((c) => c + 1);
  };

  const handleDeleteStudent = (id: string) => {
    setData((prev) => {
      const remaining = prev.students.filter((s) => s.id !== id);
      if (selectedStudentId === id) {
        setSelectedStudentId(remaining[0]?.id ?? '');
      }
      return {
        ...prev,
        students: remaining,
      };
    });
    setPendingChangesCount((c) => c + 1);
  };

  const handleUpdateSchool = (school: SchoolSettings) => {
    setData((prev) => ({ ...prev, school }));
    setPendingChangesCount((c) => c + 1);
  };

  const handleUpdateCurriculum = (curriculum: CurriculumConfig) => {
    setData((prev) => ({ ...prev, curriculum }));
    setPendingChangesCount((c) => c + 1);
  };

  const handleResetDefaults = () => {
    setData(DEFAULT_APP_DATA);
    setSelectedStudentId(DEFAULT_APP_DATA.students[0]?.id ?? '');
    setPendingChangesCount((c) => c + 1);
  };

  const handleOpenRapor = (studentId: string) => {
    setSelectedStudentId(studentId);
    setActivePage('rapor');
  };

  const handleQuickModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalName.trim()) return;
    const autoNis =
      modalNis.trim() || `2025${String(data.students.length + 1).padStart(3, '0')}`;
    const autoNick = modalNickname.trim() || modalName.trim().split(' ')[0];
    handleAddStudent(modalName.trim(), autoNick, autoNis);
    setModalName('');
    setModalNickname('');
    setModalNis('');
    setShowAddModal(false);
  };

  const navItems: { id: AppPage; label: string }[] = [
    { id: 'rapor', label: 'Input Rapor' },
    { id: 'rekap', label: 'Rekap Nilai' },
    { id: 'siswa', label: 'Data Siswa' },
    { id: 'pengaturan', label: 'Pengaturan' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActivePage('rapor')}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Rapor Al-Hafizh
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav
            aria-label="Navigasi Utama"
            className="flex items-center gap-6 overflow-x-auto text-sm font-medium"
          >
            {navItems.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActivePage(item.id)}
                  className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-emerald-700 text-emerald-800'
                      : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() =>
                triggerPrint(activePage === 'rekap' ? 'recap' : 'single')
              }
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" />
              {activePage === 'rekap' ? 'Cetak Rekap' : 'Cetak Rapor'}
            </button>
          </div>
        </div>
      </header>

      {/* Interactive App Viewport */}
      <main
        className={`mx-auto max-w-[1440px] px-6 py-6 ${
          printMode === 'recap' ? '' : 'no-print'
        }`}
      >
        {activePage === 'rapor' && (
          <RaporEditorView
            students={data.students}
            selectedStudentId={currentStudent?.id ?? ''}
            onSelectStudent={setSelectedStudentId}
            onUpdateStudent={handleUpdateStudent}
            onOpenAddStudentModal={() => setShowAddModal(true)}
            onPrintSingle={() => triggerPrint('single')}
            onPrintAll={() => triggerPrint('all')}
            onOpenEmailSync={() => setShowEmailModal(true)}
            pendingChangesCount={pendingChangesCount}
            school={data.school}
            curriculum={data.curriculum}
          />
        )}

        {activePage === 'rekap' && (
          <RecapView
            students={data.students}
            school={data.school}
            curriculum={data.curriculum}
            onUpdateStudent={handleUpdateStudent}
            onOpenRapor={handleOpenRapor}
            onPrintRecap={() => triggerPrint('recap')}
            onOpenEmailSync={() => setShowEmailModal(true)}
            pendingChangesCount={pendingChangesCount}
          />
        )}

        {activePage === 'siswa' && (
          <StudentsView
            students={data.students}
            curriculum={data.curriculum}
            onOpenRapor={handleOpenRapor}
            onAddStudent={handleAddStudent}
            onBulkAddStudents={handleBulkAddStudents}
            onUpdateStudentMeta={handleUpdateStudentMeta}
            onDeleteStudent={handleDeleteStudent}
          />
        )}

        {activePage === 'pengaturan' && (
          <SettingsView
            school={data.school}
            curriculum={data.curriculum}
            onUpdateSchool={handleUpdateSchool}
            onUpdateCurriculum={handleUpdateCurriculum}
            onResetDefaults={handleResetDefaults}
          />
        )}
      </main>

      {/* Print-Only Output for Single or Batch A4 Report Cards */}
      {printMode !== 'recap' && (
        <div className="hidden print:block">
          {printMode === 'all' ? (
            data.students.map((student) => (
              <RaporDocument
                key={student.id}
                student={student}
                school={data.school}
                curriculum={data.curriculum}
                isPrintPage
              />
            ))
          ) : currentStudent ? (
            <RaporDocument
              student={currentStudent}
              school={data.school}
              curriculum={data.curriculum}
              isPrintPage
            />
          ) : null}
        </div>
      )}

      {/* Quick Add Student Modal */}
      {showAddModal && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 className="text-base font-semibold text-slate-900">
              Tambah Peserta Didik Baru
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Siswa baru otomatis memakai daftar materi &amp; KKM dari Pengaturan.
            </p>
            <form onSubmit={handleQuickModalSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Nama Lengkap Peserta Didik
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="Contoh: HAFSAH BINTI UMAR"
                  value={modalName}
                  onChange={(e) => setModalName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nama Panggilan
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Hafsah"
                    value={modalNickname}
                    onChange={(e) => setModalNickname(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    NIS (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="Otomatis"
                    value={modalNis}
                    onChange={(e) => setModalNis(e.target.value)}
                    className="font-mono-tabular w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800"
                >
                  Simpan &amp; Buka Rapor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Email Record Sync Confirmation Modal */}
      <EmailSyncModal
        isOpen={showEmailModal}
        onClose={() => setShowEmailModal(false)}
        user={authUser}
        hasToken={hasGmailToken}
        onAuthChange={(user, hasToken) => {
          setAuthUser(user);
          setHasGmailToken(hasToken);
        }}
        students={data.students}
        curriculum={data.curriculum}
        school={data.school}
        onUpdateRecipientEmail={(email) =>
          handleUpdateSchool({ ...data.school, recordEmail: email })
        }
        onSyncSuccess={(sentAt) => {
          setLastSyncedAt(sentAt);
          setPendingChangesCount(0);
        }}
        lastSyncedAt={lastSyncedAt}
        pendingChangesCount={pendingChangesCount}
      />
    </div>
  );
}
