export type QualityGrade = 'A' | 'B' | 'C' | 'D' | '';

export interface SubjectDefinition {
  id: string;
  subject: string;
  defaultTopic?: string;
  kkm: number;
  hasTopic?: boolean;
}

export interface QualityControlDefinition {
  id: string;
  subject: string;
}

export interface CurriculumConfig {
  membaca: SubjectDefinition[];
  tahfizh: SubjectDefinition[];
  hadits: SubjectDefinition[];
  doaHarian: SubjectDefinition[];
  qualityControl: QualityControlDefinition[];
}

export interface SchoolSettings {
  schoolName: string;
  schoolAddress: string;
  className: string;
  semesterLabel: string;
  semesterNumber: string;
  academicYear: string;
  givenAt: string;
  city: string;
  reportDate: string;
  principalName: string;
  principalTitle: string;
  teacherName: string;
  teacherTitle: string;
  customLogoDataUrl: string | null;
  recordEmail: string;
}

export interface StudentScoreEntry {
  grade: number | null;
  topic?: string;
}

export interface AttendanceRecord {
  unexcused: number;
  permission: number;
  sick: number;
}

export interface StudentRecord {
  id: string;
  nis: string;
  name: string;
  nickname: string;
  membaca: Record<string, StudentScoreEntry>;
  tahfizh: Record<string, StudentScoreEntry>;
  hadits: Record<string, StudentScoreEntry>;
  doaHarian: Record<string, StudentScoreEntry>;
  qualityControl: Record<string, QualityGrade>;
  attendance: AttendanceRecord;
  notes: string;
}

export interface AppData {
  school: SchoolSettings;
  curriculum: CurriculumConfig;
  students: StudentRecord[];
}

export type AppPage = 'rapor' | 'rekap' | 'siswa' | 'pengaturan';
