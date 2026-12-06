import { AppData, CurriculumConfig, SchoolSettings, StudentRecord } from '../types/rapor';

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  schoolName: 'TK IT AL HAFIZH',
  schoolAddress:
    'Jl. Lintas Sumbawa, Gang Pesantren,\nDusun Muncul Baru, Bara,\nKecamatan Woja, Dompu.',
  className: 'TK IT A',
  semesterLabel: 'SEMESTER GENAP',
  semesterNumber: '2 (Dua)',
  academicYear: '2025 / 2026',
  givenAt: 'Bara',
  city: 'Dompu',
  reportDate: '27 Juni 2026',
  principalName: 'Feny Vidya, S.E',
  principalTitle: 'Kepala TK IT Al-Hafizh',
  teacherName: 'Mufida Faridah, S.Ak',
  teacherTitle: 'Wali Kelas,',
  customLogoDataUrl: null,
  recordEmail: 'tkitalhafizhassunnah@gmail.com',
};

export const DEFAULT_CURRICULUM: CurriculumConfig = {
  membaca: [
    { id: 'mem-1', subject: "Iqro'", defaultTopic: "Iqro' 1, Halaman 15 - 16", kkm: 80, hasTopic: true },
    { id: 'mem-2', subject: 'Baca', defaultTopic: 'Jilid 2, Halaman 7 - 8', kkm: 80, hasTopic: true },
    { id: 'mem-3', subject: 'Menulis', defaultTopic: '', kkm: 80, hasTopic: true },
    { id: 'mem-4', subject: 'Berhitung', defaultTopic: '', kkm: 80, hasTopic: true },
  ],
  tahfizh: [
    { id: 'tah-1', subject: 'Surat An Naas', defaultTopic: 'Ayat 1 - 6', kkm: 80, hasTopic: true },
    { id: 'tah-2', subject: 'Surat Al Falaq', defaultTopic: 'Ayat 1 - 5', kkm: 80, hasTopic: true },
    { id: 'tah-3', subject: 'Surat Al Ikhlas', defaultTopic: 'Ayat 1 - 4', kkm: 80, hasTopic: true },
    { id: 'tah-4', subject: 'Surat Al Lahab', defaultTopic: 'Ayat 1 - 5', kkm: 80, hasTopic: true },
    { id: 'tah-5', subject: 'Surat An Nasr', defaultTopic: 'Ayat 1 - 3', kkm: 80, hasTopic: true },
  ],
  hadits: [
    { id: 'had-1', subject: 'Hadis 1 Pemahaman Agama', kkm: 80 },
    { id: 'had-2', subject: 'Hadis 2 Hakikat Puasa', kkm: 80 },
    { id: 'had-3', subject: 'Hadis 3 Hakikat Doa', kkm: 80 },
    { id: 'had-4', subject: 'Hadis 4 Memberi Hadiah', kkm: 80 },
    { id: 'had-5', subject: 'Hadis 5 Rasa Malu', kkm: 80 },
    { id: 'had-6', subject: 'Hadis 6 Menjaga Lisan', kkm: 80 },
    { id: 'had-7', subject: 'Hadis 7 Hakikat Kebaikan', kkm: 80 },
    { id: 'had-8', subject: 'Hadis 8 Larangan Marah', kkm: 80 },
  ],
  doaHarian: [
    { id: 'doa-1', subject: 'Doa sebelum belajar', kkm: 80 },
    { id: 'doa-2', subject: 'Doa Kafaratul Majelis', kkm: 80 },
    { id: 'doa-3', subject: 'Doa Masuk Rumah Ketika ada Penghuninya', kkm: 80 },
    { id: 'doa-4', subject: 'Doa Masuk Rumah Ketika tdk ada Penghuninya', kkm: 80 },
    { id: 'doa-5', subject: 'Doa Keluar Rumah', kkm: 80 },
    { id: 'doa-6', subject: 'Doa Naik kendaraan', kkm: 80 },
    { id: 'doa-7', subject: 'Doa sebelum tidur', kkm: 80 },
    { id: 'doa-8', subject: 'Doa bangun tidur', kkm: 80 },
    { id: 'doa-9', subject: 'Doa Masuk WC', kkm: 80 },
    { id: 'doa-10', subject: 'Doa Keluar WC', kkm: 80 },
    { id: 'doa-11', subject: 'Doa sebelum makan', kkm: 80 },
    { id: 'doa-12', subject: 'Doa sesudah makan', kkm: 80 },
    { id: 'doa-13', subject: 'Doa kedua orang tua', kkm: 80 },
    { id: 'doa-14', subject: 'Doa Mengenakan pakaian', kkm: 80 },
    { id: 'doa-15', subject: 'Doa melepaskan pakaian', kkm: 80 },
  ],
  qualityControl: [
    { id: 'qc-1', subject: 'Ibadah Aplikatif' },
    { id: 'qc-2', subject: 'Akhlak Aplikatif' },
  ],
};

function makeScoreMap(ids: string[], grades: (number | null)[], topics?: Record<string, string>) {
  const map: Record<string, { grade: number | null; topic?: string }> = {};
  ids.forEach((id, idx) => {
    map[id] = {
      grade: grades[idx] ?? null,
      ...(topics && topics[id] !== undefined ? { topic: topics[id] } : {}),
    };
  });
  return map;
}

const MEMBACA_IDS = DEFAULT_CURRICULUM.membaca.map((s) => s.id);
const TAHFIZH_IDS = DEFAULT_CURRICULUM.tahfizh.map((s) => s.id);
const HADITS_IDS = DEFAULT_CURRICULUM.hadits.map((s) => s.id);
const DOA_IDS = DEFAULT_CURRICULUM.doaHarian.map((s) => s.id);

export const DEFAULT_STUDENTS: StudentRecord[] = [
  {
    id: 'std-1',
    nis: '2025001',
    name: 'ADINDA ASKAYRA',
    nickname: 'Naira',
    membaca: makeScoreMap(MEMBACA_IDS, [90, 88, 86, 85], {
      'mem-1': "Iqro' 1, Halaman 15 - 16",
      'mem-2': 'Jilid 2, Halaman 7 - 8',
      'mem-3': '',
      'mem-4': '',
    }),
    tahfizh: makeScoreMap(TAHFIZH_IDS, [92, 90, 88, 86, 85]),
    hadits: makeScoreMap(HADITS_IDS, [88, 86, 87, 85, 84, 86, 85, 88]),
    doaHarian: makeScoreMap(DOA_IDS, [92, 88, 85, 84, 88, 86, 90, 90, 88, 88, 92, 92, 94, 86, 85]),
    qualityControl: { 'qc-1': 'A', 'qc-2': 'B' },
    attendance: { unexcused: 3, permission: 1, sick: 6 },
    notes:
      "Alhamdulillah Anakda Naira mempunyai komitmen yang tinggi untuk belajar dengan teliti dan menggunakan waktu secara efisien. Naira selalu berusaha untuk positif, jujur dan tekun, serta mandiri dalam mengerjakan tugas. Semoga terus ditingkatkan dan jangan lupa berdo'a kepada Allah 'Azza wa Jalla agar diberi kecerdasan dan kemudahan dalam menuntut ilmu. BarakALLAHU Fikum wa JazakALLAHU Khairan",
  },
  {
    id: 'std-2',
    nis: '2025002',
    name: 'MUHAMMAD FATIH AL-GHAZALI',
    nickname: 'Fatih',
    membaca: makeScoreMap(MEMBACA_IDS, [92, 90, 88, 91], {
      'mem-1': "Iqro' 2, Halaman 4 - 5",
      'mem-2': 'Jilid 2, Halaman 12 - 14',
      'mem-3': 'Menulis Huruf Hijaiyah',
      'mem-4': 'Penjumlahan 1 - 20',
    }),
    tahfizh: makeScoreMap(TAHFIZH_IDS, [95, 92, 94, 90, 89]),
    hadits: makeScoreMap(HADITS_IDS, [90, 88, 90, 89, 87, 88, 90, 88]),
    doaHarian: makeScoreMap(DOA_IDS, [94, 90, 88, 87, 90, 89, 92, 92, 90, 90, 94, 93, 95, 89, 88]),
    qualityControl: { 'qc-1': 'A', 'qc-2': 'A' },
    attendance: { unexcused: 0, permission: 1, sick: 2 },
    notes:
      "Alhamdulillah Anakda Fatih menunjukkan antusiasme yang sangat baik dalam kegiatan hafalan Al-Qur'an dan pembelajaran di kelas. Fatih senantiasa bersikap ramah kepada teman dan tertib mengikuti arahan ustadzah. Semoga Allah 'Azza wa Jalla senantiasa memberkahi langkah Fatih menjadi anak shalih yang cerdas dan berakhlak mulia.",
  },
  {
    id: 'std-3',
    nis: '2025003',
    name: 'AISYAH HUMAIRA ZAHRA',
    nickname: 'Aisyah',
    membaca: makeScoreMap(MEMBACA_IDS, [88, 86, 90, 84], {
      'mem-1': "Iqro' 1, Halaman 22 - 23",
      'mem-2': 'Jilid 1, Halaman 18 - 19',
      'mem-3': 'Menebalkan & Menulis Kata',
      'mem-4': 'Mengenal Bilangan 1 - 20',
    }),
    tahfizh: makeScoreMap(TAHFIZH_IDS, [90, 89, 92, 87, 86]),
    hadits: makeScoreMap(HADITS_IDS, [86, 85, 88, 86, 85, 87, 86, 84]),
    doaHarian: makeScoreMap(DOA_IDS, [90, 86, 85, 84, 88, 85, 90, 89, 88, 87, 92, 90, 93, 86, 85]),
    qualityControl: { 'qc-1': 'A', 'qc-2': 'A' },
    attendance: { unexcused: 0, permission: 2, sick: 1 },
    notes:
      "Alhamdulillah Anakda Aisyah memiliki ketelitian dan kerapian yang sangat baik dalam menulis serta menyimak bacaan. Aisyah selalu berusaha sabar, jujur, dan peduli terhadap teman-temannya. Teruslah bersemangat dalam menuntut ilmu dan berdo'a kepada Allah 'Azza wa Jalla. BarakALLAHU Fikum.",
  },
  {
    id: 'std-4',
    nis: '2025004',
    name: 'RAYYANZA MALIK IBRAHIM',
    nickname: 'Rayyan',
    membaca: makeScoreMap(MEMBACA_IDS, [82, 78, 80, 84], {
      'mem-1': "Iqro' 1, Halaman 9 - 10",
      'mem-2': 'Jilid 1, Halaman 10 - 11',
      'mem-3': '',
      'mem-4': '',
    }),
    tahfizh: makeScoreMap(TAHFIZH_IDS, [85, 82, 84, 78, 76]),
    hadits: makeScoreMap(HADITS_IDS, [82, 80, 81, 79, 80, 78, 81, 80]),
    doaHarian: makeScoreMap(DOA_IDS, [85, 82, 80, 78, 82, 81, 84, 84, 82, 80, 86, 85, 88, 80, 79]),
    qualityControl: { 'qc-1': 'B', 'qc-2': 'B' },
    attendance: { unexcused: 1, permission: 2, sick: 4 },
    notes:
      "Alhamdulillah Anakda Rayyan mengalami perkembangan yang menggembirakan dalam keberanian melafalkan doa harian dan berinteraksi bersama teman. Di rumah perlu terus dibiasakan mengulang bacaan Iqro' dan murojaah surat pendek secara rutin. Semoga Allah 'Azza wa Jalla memberikan kemudahan dan kelancaran bagi Rayyan.",
  },
  {
    id: 'std-5',
    nis: '2025005',
    name: 'KHADIJAH AZZAHRA PUTRI',
    nickname: 'Khadijah',
    membaca: makeScoreMap(MEMBACA_IDS, [94, 92, 91, 90], {
      'mem-1': "Iqro' 2, Halaman 14 - 15",
      'mem-2': 'Jilid 2, Halaman 20 - 21',
      'mem-3': 'Menulis Kalimat Sederhana',
      'mem-4': 'Berhitung Penjumlahan',
    }),
    tahfizh: makeScoreMap(TAHFIZH_IDS, [96, 94, 95, 92, 91]),
    hadits: makeScoreMap(HADITS_IDS, [92, 90, 91, 90, 89, 92, 91, 90]),
    doaHarian: makeScoreMap(DOA_IDS, [95, 92, 90, 89, 92, 91, 94, 94, 92, 91, 95, 94, 96, 90, 90]),
    qualityControl: { 'qc-1': 'A', 'qc-2': 'A' },
    attendance: { unexcused: 0, permission: 0, sick: 1 },
    notes:
      "Alhamdulillah Anakda Khadijah senantiasa menunjukkan kedisiplinan dan kemandirian yang luar biasa dalam setiap kegiatan pembelajaran. Hafalan surat dan haditsnya sangat lancar serta mampu mempraktikkan adab islami dengan baik. Semoga terus istiqamah dan menjadi anak shalihah kebanggaan orang tua.",
  },
  {
    id: 'std-6',
    nis: '2025006',
    name: 'UMAR AL-FARUQ HIDAYAT',
    nickname: 'Umar',
    membaca: makeScoreMap(MEMBACA_IDS, [84, 82, 81, 86], {
      'mem-1': "Iqro' 1, Halaman 12 - 13",
      'mem-2': 'Jilid 1, Halaman 14 - 15',
      'mem-3': '',
      'mem-4': '',
    }),
    tahfizh: makeScoreMap(TAHFIZH_IDS, [88, 85, 86, 82, 81]),
    hadits: makeScoreMap(HADITS_IDS, [84, 82, 83, 82, 80, 82, 84, 81]),
    doaHarian: makeScoreMap(DOA_IDS, [88, 84, 82, 80, 85, 83, 86, 87, 84, 83, 88, 87, 90, 82, 81]),
    qualityControl: { 'qc-1': 'A', 'qc-2': 'B' },
    attendance: { unexcused: 1, permission: 1, sick: 3 },
    notes:
      "Alhamdulillah Anakda Umar aktif mengikuti kegiatan belajar dan cepat memahami materi berhitung serta hafalan hadits pilihan. Semoga ke depan Umar semakin fokus saat menyimak dan terbiasa murojaah di rumah. BarakALLAHU Fikum wa JazakALLAHU Khairan.",
  },
];

export const DEFAULT_APP_DATA: AppData = {
  school: DEFAULT_SCHOOL_SETTINGS,
  curriculum: DEFAULT_CURRICULUM,
  students: DEFAULT_STUDENTS,
};

export function createEmptyStudent(
  name: string,
  nickname: string,
  nis: string,
  curriculum: CurriculumConfig
): StudentRecord {
  const emptySection = (items: { id: string; defaultTopic?: string }[]) => {
    const res: Record<string, { grade: number | null; topic?: string }> = {};
    items.forEach((item) => {
      res[item.id] = {
        grade: null,
        ...(item.defaultTopic !== undefined ? { topic: item.defaultTopic } : {}),
      };
    });
    return res;
  };

  const qc: Record<string, ''> = {};
  curriculum.qualityControl.forEach((q) => {
    qc[q.id] = '';
  });

  const callName = nickname.trim() || name.trim().split(' ')[0] || 'Anakda';

  return {
    id: `std-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    nis,
    name: name.toUpperCase(),
    nickname: callName,
    membaca: emptySection(curriculum.membaca),
    tahfizh: emptySection(curriculum.tahfizh),
    hadits: emptySection(curriculum.hadits),
    doaHarian: emptySection(curriculum.doaHarian),
    qualityControl: qc,
    attendance: { unexcused: 0, permission: 0, sick: 0 },
    notes: `Alhamdulillah Anakda ${callName} menunjukkan perkembangan belajar yang baik selama semester ini. Semoga terus ditingkatkan semangat belajarnya dan jangan lupa berdo'a kepada Allah 'Azza wa Jalla agar diberi kecerdasan dan kemudahan dalam menuntut ilmu. BarakALLAHU Fikum wa JazakALLAHU Khairan`,
  };
}
