import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { CurriculumConfig, SchoolSettings, StudentRecord } from '../types/rapor';
import { computeAllStudentSummaries, formatSemesterShort } from '../utils/calculations';
import { buildRecapWorkbookBuffer } from '../utils/excelExport';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const SCOPES = ['https://www.googleapis.com/auth/gmail.send'];

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: (user: User | null) => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user && cachedAccessToken) {
      if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
    } else if (!isSigningIn) {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure(user);
    }
  });
};

export const googleSignIn = async (): Promise<{
  user: User;
  accessToken: string;
}> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Token akses Gmail tidak diperoleh. Silakan coba masuk kembali.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => cachedAccessToken;

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function utf8ToBase64(str: string): string {
  const encoder = new TextEncoder();
  return uint8ArrayToBase64(encoder.encode(str));
}

function toBase64Url(base64: string): string {
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function encodeMimeSubject(subject: string): string {
  return `=?UTF-8?B?${utf8ToBase64(subject)}?=`;
}

export async function sendReportRecordEmail(params: {
  recipientEmail: string;
  students: StudentRecord[];
  curriculum: CurriculumConfig;
  school: SchoolSettings;
  changeNote?: string;
}): Promise<{ messageId: string; sentAt: string }> {
  const token = getAccessToken();
  if (!token) {
    throw new Error('Silakan masuk dengan akun Google terlebih dahulu.');
  }

  const { recipientEmail, students, curriculum, school, changeNote } = params;
  const cleanRecipient = recipientEmail.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanRecipient)) {
    throw new Error('Alamat email tujuan tidak valid.');
  }

  const summaries = computeAllStudentSummaries(students, curriculum);
  const semShort = formatSemesterShort(school.semesterLabel);
  const qc1Id = curriculum.qualityControl[0]?.id ?? 'qc-1';
  const qc2Id = curriculum.qualityControl[1]?.id ?? 'qc-2';
  const nowStr = new Date().toLocaleString('id-ID', {
    dateStyle: 'full',
    timeStyle: 'short',
  });

  const subject = `[Rekaman Rapor] ${school.schoolName} - Kelas ${school.className} (${semShort} ${school.academicYear})`;

  const rowsHtml = students
    .map((s, idx) => {
      const sum = summaries[s.id];
      return `
        <tr>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">${idx + 1}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">${escapeHtml(s.nis)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;font-weight:600;">${escapeHtml(s.name)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">${sum.membaca.average ?? 0}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">${sum.tahfizh.average ?? 0}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">${sum.doaHarian.average ?? 0}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">${sum.hadits.average ?? 0}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;background:#fef08a;font-weight:700;">${sum.categorySumJml}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;background:#fef08a;font-weight:700;">${sum.categoryIp}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">${sum.rank ?? '-'}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">${escapeHtml(s.qualityControl[qc1Id] || '-')}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">${escapeHtml(s.qualityControl[qc2Id] || '-')}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">${s.attendance.unexcused}/${s.attendance.permission}/${s.attendance.sick}</td>
        </tr>`;
    })
    .join('');

  const htmlBody = `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;font-size:13px;line-height:1.5;">
      <h2 style="margin:0 0 6px 0;color:#065f46;">Rekaman Data Rapor — ${escapeHtml(school.schoolName)}</h2>
      <p style="margin:0 0 12px 0;color:#475569;">
        Kelas: <strong>${escapeHtml(school.className)}</strong> ·
        ${escapeHtml(school.semesterLabel)} ·
        Tahun Pelajaran: <strong>${escapeHtml(school.academicYear)}</strong><br/>
        Wali Kelas: ${escapeHtml(school.teacherName)} · Kepala Sekolah: ${escapeHtml(school.principalName)}<br/>
        Waktu Rekam: ${escapeHtml(nowStr)}
      </p>
      ${changeNote ? `<p style="margin:0 0 12px 0;"><strong>Catatan Pembaruan:</strong> ${escapeHtml(changeNote)}</p>` : ''}
      <table style="border-collapse:collapse;width:100%;font-size:12px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="border:1px solid #cbd5e1;padding:6px 8px;">No</th>
            <th style="border:1px solid #cbd5e1;padding:6px 8px;">NIS</th>
            <th style="border:1px solid #cbd5e1;padding:6px 8px;text-align:left;">Nama Siswa</th>
            <th style="border:1px solid #cbd5e1;padding:6px 8px;">Membaca</th>
            <th style="border:1px solid #cbd5e1;padding:6px 8px;">Tahfizh</th>
            <th style="border:1px solid #cbd5e1;padding:6px 8px;">Do'a Harian</th>
            <th style="border:1px solid #cbd5e1;padding:6px 8px;">Hadits</th>
            <th style="border:1px solid #cbd5e1;padding:6px 8px;background:#facc15;">Jml</th>
            <th style="border:1px solid #cbd5e1;padding:6px 8px;background:#facc15;">IP</th>
            <th style="border:1px solid #cbd5e1;padding:6px 8px;">Peringkat</th>
            <th style="border:1px solid #cbd5e1;padding:6px 8px;">Ibadah</th>
            <th style="border:1px solid #cbd5e1;padding:6px 8px;">Akhlak</th>
            <th style="border:1px solid #cbd5e1;padding:6px 8px;">Absen (A/I/S)</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <p style="margin-top:14px;color:#475569;font-size:12px;">
        File Excel lengkap (<strong>Rekapan_Rapot.xlsx</strong> beserta rincian nilai tiap materi) terlampir pada email ini.
      </p>
    </div>
  `;

  const excelBytes = await buildRecapWorkbookBuffer(students, curriculum, school);
  const excelBase64 = uint8ArrayToBase64(excelBytes);
  const safeClass = school.className.replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeYear = school.academicYear.replace(/[^a-zA-Z0-9_-]/g, '_');
  const attachmentName = `Rekapan_Rapot_${safeClass}_${safeYear}.xlsx`;

  const boundary = `rapor_boundary_${Date.now()}`;
  const mimeParts = [
    `To: ${cleanRecipient}`,
    `Subject: ${encodeMimeSubject(subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    utf8ToBase64(htmlBody),
    '',
    `--${boundary}`,
    `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet; name="${attachmentName}"`,
    'Content-Transfer-Encoding: base64',
    `Content-Disposition: attachment; filename="${attachmentName}"`,
    '',
    excelBase64.replace(/.{76}/g, '$&\r\n'),
    '',
    `--${boundary}--`,
  ];

  const rawMime = mimeParts.join('\r\n');
  const encodedMessage = toBase64Url(utf8ToBase64(rawMime));

  const res = await fetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw: encodedMessage }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    if (res.status === 401 || res.status === 403) {
      cachedAccessToken = null;
      throw new Error('Sesi Google telah berakhir atau izin Gmail belum diberikan. Silakan masuk ulang.');
    }
    throw new Error(`Gagal mengirim ke Gmail (${res.status}): ${errText}`);
  }

  const json = (await res.json()) as { id?: string };
  return {
    messageId: json.id ?? 'sent',
    sentAt: nowStr,
  };
}
