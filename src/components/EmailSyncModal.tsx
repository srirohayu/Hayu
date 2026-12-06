import React, { useState } from 'react';
import { CheckCircle2, LogOut, Mail, Send, X } from 'lucide-react';
import { User } from 'firebase/auth';
import { CurriculumConfig, SchoolSettings, StudentRecord } from '../types/rapor';
import { googleSignIn, logout, sendReportRecordEmail } from '../services/gmailSync';

interface EmailSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  hasToken: boolean;
  onAuthChange: (user: User | null, hasToken: boolean) => void;
  students: StudentRecord[];
  curriculum: CurriculumConfig;
  school: SchoolSettings;
  onUpdateRecipientEmail: (email: string) => void;
  onSyncSuccess: (sentAt: string) => void;
  lastSyncedAt: string | null;
  pendingChangesCount: number;
}

export const EmailSyncModal: React.FC<EmailSyncModalProps> = ({
  isOpen,
  onClose,
  user,
  hasToken,
  onAuthChange,
  students,
  curriculum,
  school,
  onUpdateRecipientEmail,
  onSyncSuccess,
  lastSyncedAt,
  pendingChangesCount,
}) => {
  const [note, setNote] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const targetEmail = school.recordEmail || 'tkitalhafizhassunnah@gmail.com';

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsLoggingIn(true);
    try {
      const res = await googleSignIn();
      onAuthChange(res.user, true);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Gagal masuk dengan akun Google.';
      setErrorMsg(msg);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    onAuthChange(null, false);
    setSuccessMsg(null);
  };

  const handleConfirmSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSending(true);
    try {
      const result = await sendReportRecordEmail({
        recipientEmail: targetEmail,
        students,
        curriculum,
        school,
        changeNote: note.trim() || undefined,
      });
      setSuccessMsg(
        `Rekaman seluruh data rapor (${students.length} siswa + lampiran Excel) berhasil dikirim ke ${targetEmail}.`
      );
      setNote('');
      onSyncSuccess(result.sentAt);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim email.';
      setErrorMsg(msg);
      if (msg.includes('masuk ulang') || msg.includes('masuk dengan akun Google')) {
        onAuthChange(user, false);
      }
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <Mail className="h-5 w-5 text-emerald-700" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Rekam Data ke Email Sekolah
              </h2>
              <p className="text-xs text-slate-500">
                Kirim rekaman nilai rapor, catatan, dan file Excel (.xlsx) ke email sekolah.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* Status Summary */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 space-y-1">
            <div className="flex items-center justify-between">
              <span>Data yang akan direkam:</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {students.length} siswa · {curriculum.membaca.length + curriculum.tahfizh.length + curriculum.hadits.length + curriculum.doaHarian.length} materi/siswa
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Lampiran otomatis:</span>
              <span className="font-medium text-slate-900">
                Rekapan_Rapot_{school.className}.xlsx
              </span>
            </div>
            {lastSyncedAt && (
              <div className="flex items-center justify-between text-slate-500">
                <span>Terakhir direkam:</span>
                <span>{lastSyncedAt}</span>
              </div>
            )}
            {pendingChangesCount > 0 && (
              <div className="text-amber-700 font-medium">
                Terdapat {pendingChangesCount} pembaruan input sejak rekaman terakhir.
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Auth Gate or Confirmation Form */}
          {!hasToken ? (
            <div className="space-y-3 rounded-lg border border-slate-200 p-4 text-center">
              <p className="text-xs text-slate-600">
                Masuk dengan akun Google Anda agar aplikasi dapat mengirim rekaman data ke{' '}
                <strong className="text-slate-900">{targetEmail}</strong> melalui Gmail.
              </p>
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isLoggingIn}
                  className="inline-flex items-center gap-3 rounded-md border border-[#747775] bg-white px-4 py-2.5 text-sm font-medium text-[#1F1F1F] transition-colors hover:bg-slate-50 disabled:opacity-60"
                >
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    className="h-5 w-5"
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                    <path fill="none" d="M0 0h48v48H0z" />
                  </svg>
                  <span>{isLoggingIn ? 'Menghubungkan...' : 'Sign in with Google'}</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleConfirmSend} className="space-y-3.5">
              <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs">
                <span className="text-slate-600">
                  Pengirim: <strong className="text-slate-900">{user?.email || 'Akun Google'}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800"
                >
                  <LogOut className="h-3 w-3" />
                  Ganti Akun
                </button>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Email Tujuan Rekaman
                </label>
                <input
                  type="email"
                  required
                  value={targetEmail}
                  onChange={(e) => onUpdateRecipientEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Catatan Pembaruan (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Input nilai Tahfizh & Doa kelas A1"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
              </div>

              <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                Konfirmasi: Email berisi ringkasan seluruh siswa beserta file Excel (.xlsx) akan dikirim ke{' '}
                <strong>{targetEmail}</strong>.
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSending}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  {isSending ? 'Mengirim ke Gmail...' : 'Konfirmasi & Kirim Rekaman'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
