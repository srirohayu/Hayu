import React, { useMemo, useState } from 'react';
import { Edit3, FileText, Plus, Search, Trash2, Users } from 'lucide-react';
import { CurriculumConfig, StudentRecord } from '../types/rapor';
import { computeAllStudentSummaries } from '../utils/calculations';

interface StudentsViewProps {
  students: StudentRecord[];
  curriculum: CurriculumConfig;
  onOpenRapor: (studentId: string) => void;
  onAddStudent: (name: string, nickname: string, nis: string) => void;
  onBulkAddStudents: (entries: { name: string; nickname: string; nis: string }[]) => void;
  onUpdateStudentMeta: (id: string, name: string, nickname: string, nis: string) => void;
  onDeleteStudent: (id: string) => void;
}

export const StudentsView: React.FC<StudentsViewProps> = ({
  students,
  curriculum,
  onOpenRapor,
  onAddStudent,
  onBulkAddStudents,
  onUpdateStudentMeta,
  onDeleteStudent,
}) => {
  const [search, setSearch] = useState('');
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: '', nickname: '', nis: '' });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [newNickname, setNewNickname] = useState('');
  const [newNis, setNewNis] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const summaries = useMemo(
    () => computeAllStudentSummaries(students, curriculum),
    [students, curriculum]
  );

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.nickname.toLowerCase().includes(q)
    );
  }, [students, search]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const autoNis =
      newNis.trim() || `2025${String(students.length + 1).padStart(3, '0')}`;
    const autoNick = newNickname.trim() || newName.trim().split(' ')[0];
    onAddStudent(newName.trim(), autoNick, autoNis);
    setNewName('');
    setNewNickname('');
    setNewNis('');
    setShowAddForm(false);
  };

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = bulkText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    const entries = lines.map((line, i) => {
      const parts = line.split(/[,\t;]/).map((p) => p.trim());
      const name = parts[0];
      const nickname = parts[1] || name.split(' ')[0];
      const nis =
        parts[2] || `2025${String(students.length + i + 1).padStart(3, '0')}`;
      return { name, nickname, nis };
    });
    onBulkAddStudents(entries);
    setBulkText('');
    setShowBulkModal(false);
  };

  const startEdit = (student: StudentRecord) => {
    setEditingId(student.id);
    setEditForm({
      name: student.name,
      nickname: student.nickname,
      nis: student.nis,
    });
  };

  const saveEdit = (id: string) => {
    if (!editForm.name.trim()) return;
    onUpdateStudentMeta(id, editForm.name.trim(), editForm.nickname.trim(), editForm.nis.trim());
    setEditingId(null);
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">
            Data Peserta Didik
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 tabular-nums">
            Total {students.length} peserta didik terdaftar · Klik nama atau Buka Rapor untuk mengisi nilai
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowBulkModal(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Users className="h-3.5 w-3.5" />
            Tambah Massal
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Siswa
          </button>
        </div>
      </div>

      {/* Inline Add Student Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-xl border border-emerald-200 bg-white p-5"
        >
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Tambah Peserta Didik Baru
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_180px_140px_auto]">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: ZAINAB AL-KUBRA"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Nama Panggilan
              </label>
              <input
                type="text"
                placeholder="Contoh: Zainab"
                value={newNickname}
                onChange={(e) => setNewNickname(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                NIS (Opsional)
              </label>
              <input
                type="text"
                placeholder="Otomatis"
                value={newNis}
                onChange={(e) => setNewNis(e.target.value)}
                className="font-mono-tabular h-9 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>
            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="h-9 rounded-lg bg-emerald-700 px-4 text-xs font-medium text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
              >
                Simpan
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Batal
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search + Roster Table */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama atau NIS..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
            />
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            Menampilkan {filteredStudents.length} dari {students.length} siswa
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="w-12 px-4 py-3 text-center">No</th>
                <th className="w-28 px-3 py-3">NIS</th>
                <th className="px-3 py-3">Nama Peserta Didik</th>
                <th className="px-3 py-3">Panggilan</th>
                <th className="px-3 py-3 text-right">Rata-rata</th>
                <th className="px-3 py-3">Ketuntasan KKM</th>
                <th className="px-3 py-3 text-center">QC (Ibadah/Akhlak)</th>
                <th className="px-3 py-3 text-right">Absensi (A/I/S)</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-sm text-slate-500">
                    Tidak ada peserta didik yang cocok dengan pencarian Anda.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student, idx) => {
                  const sum = summaries[student.id];
                  const isEditing = editingId === student.id;
                  const qcValues = curriculum.qualityControl
                    .map((q) => student.qualityControl[q.id] || '-')
                    .join(' / ');

                  return (
                    <tr
                      key={student.id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="font-mono-tabular px-4 py-3 text-center text-xs text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="font-mono-tabular px-3 py-3 text-xs text-slate-600">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editForm.nis}
                            onChange={(e) =>
                              setEditForm({ ...editForm, nis: e.target.value })
                            }
                            className="w-24 rounded border border-slate-300 px-2 py-1 text-xs"
                          />
                        ) : (
                          student.nis
                        )}
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-900">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editForm.name}
                            onChange={(e) =>
                              setEditForm({ ...editForm, name: e.target.value })
                            }
                            className="w-full min-w-[180px] rounded border border-slate-300 px-2 py-1 text-sm"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenRapor(student.id)}
                            className="text-left font-semibold text-slate-900 hover:text-emerald-700"
                          >
                            {student.name}
                          </button>
                        )}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editForm.nickname}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                nickname: e.target.value,
                              })
                            }
                            className="w-28 rounded border border-slate-300 px-2 py-1 text-sm"
                          />
                        ) : (
                          student.nickname
                        )}
                      </td>
                      <td className="font-mono-tabular px-3 py-3 text-right font-semibold text-slate-900">
                        {sum.overallAverage !== null ? sum.overallAverage : '—'}
                      </td>
                      <td className="px-3 py-3 text-xs tabular-nums">
                        {sum.totalFilled === 0 ? (
                          <span className="text-slate-400">Belum diisi</span>
                        ) : sum.totalBelowKkm > 0 ? (
                          <span className="font-medium text-amber-700">
                            {sum.totalPassedKkm}/{sum.totalFilled} tuntas ({sum.totalBelowKkm} &lt; KKM)
                          </span>
                        ) : (
                          <span className="font-medium text-emerald-700">
                            Tuntas ({sum.totalPassedKkm}/{sum.totalFilled})
                          </span>
                        )}
                      </td>
                      <td className="font-mono-tabular px-3 py-3 text-center text-xs font-medium text-slate-700">
                        {qcValues}
                      </td>
                      <td className="font-mono-tabular px-3 py-3 text-right text-xs text-slate-600">
                        {student.attendance.unexcused} / {student.attendance.permission} /{' '}
                        {student.attendance.sick}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => saveEdit(student.id)}
                              className="rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-800"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                            >
                              Batal
                            </button>
                          </div>
                        ) : confirmDeleteId === student.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteStudent(student.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700"
                            >
                              Yakin Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenRapor(student.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Buka Rapor
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit(student)}
                              title="Edit Nama/NIS"
                              aria-label={`Edit ${student.name}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(student.id)}
                              title="Hapus Siswa"
                              aria-label={`Hapus ${student.name}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bulk Add Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 className="text-base font-semibold text-slate-900">
              Tambah Siswa Secara Massal
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Masukkan satu nama siswa per baris. Opsional: pisahkan dengan koma untuk Nama Panggilan dan NIS (contoh: <span className="font-mono-tabular">Zainab Al-Kubra, Zainab, 2025007</span>).
            </p>
            <form onSubmit={handleBulkSubmit} className="mt-4 space-y-4">
              <textarea
                rows={7}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'Zainab Al-Kubra, Zainab, 2025007\nAli Bin Abi Thalib, Ali, 2025008\nBilal bin Rabah'}
                className="w-full rounded-lg border border-slate-200 p-3 text-sm focus:border-emerald-700 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBulkModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800"
                >
                  Tambahkan Siswa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
