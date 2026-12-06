import React from 'react';
import { CurriculumConfig, SchoolSettings, StudentRecord } from '../types/rapor';
import { SchoolEmblem } from './SchoolEmblem';

interface RaporDocumentProps {
  student: StudentRecord;
  school: SchoolSettings;
  curriculum: CurriculumConfig;
  isPrintPage?: boolean;
}

export const RaporDocument: React.FC<RaporDocumentProps> = ({
  student,
  school,
  curriculum,
  isPrintPage = false,
}) => {
  const addressLines = school.schoolAddress.split('\n').filter((l) => l.trim().length > 0);

  return (
    <div
      className={`rapor-sheet relative mx-auto w-full max-w-[794px] bg-white px-8 py-7 text-black ${
        isPrintPage
          ? 'rapor-print-page'
          : 'border border-slate-300 shadow-[0_2px_16px_rgba(15,23,42,0.08)]'
      }`}
    >
      {/* Subtle Center Watermark Emblem (authentic official school report seal) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
      >
        <SchoolEmblem
          className="h-[340px] w-[340px] opacity-[0.13]"
          customLogoDataUrl={school.customLogoDataUrl}
          schoolName={school.schoolName}
        />
      </div>

      <div className="relative z-10">
        {/* Header Kop Rapor */}
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="flex w-16 shrink-0 items-center justify-center">
            <SchoolEmblem
              className="h-16 w-16"
              customLogoDataUrl={school.customLogoDataUrl}
              schoolName={school.schoolName}
            />
          </div>
          <div className="flex-1 text-center leading-tight">
            <h1 className="text-[14px] font-bold tracking-wide uppercase">
              RAPOR PESERTA DIDIK
            </h1>
            <p className="text-[14px] font-bold uppercase">{school.schoolName}</p>
            <p className="text-[13.5px] font-bold uppercase">{school.semesterLabel}</p>
          </div>
          <div className="w-16 shrink-0" aria-hidden="true" />
        </div>

        {/* Identitas Peserta Didik */}
        <div className="mb-3 grid grid-cols-[1.45fr_1fr] gap-6 text-[11px] leading-[1.35]">
          <div>
            <table className="w-full border-collapse">
              <tbody>
                <tr>
                  <td className="w-[118px] align-top py-[1px]">Nama Peserta Didik</td>
                  <td className="w-[10px] align-top py-[1px]">:</td>
                  <td className="align-top py-[1px] font-semibold uppercase">{student.name}</td>
                </tr>
                <tr>
                  <td className="align-top py-[1px]">Nama Sekolah</td>
                  <td className="align-top py-[1px]">:</td>
                  <td className="align-top py-[1px] uppercase">{school.schoolName}</td>
                </tr>
                <tr>
                  <td className="align-top py-[1px]">Alamat Sekolah</td>
                  <td className="align-top py-[1px]">:</td>
                  <td className="align-top py-[1px]">
                    {addressLines.map((line, i) => (
                      <div key={i}>{line}</div>
                    ))}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div>
            <table className="w-full border-collapse">
              <tbody>
                <tr>
                  <td className="w-[96px] align-top py-[1px]">NIS</td>
                  <td className="w-[10px] align-top py-[1px]">:</td>
                  <td className="align-top py-[1px] tabular-nums">{student.nis || '-'}</td>
                </tr>
                <tr>
                  <td className="align-top py-[1px]">Kelas</td>
                  <td className="align-top py-[1px]">:</td>
                  <td className="align-top py-[1px]">{school.className}</td>
                </tr>
                <tr>
                  <td className="align-top py-[1px]">Semester</td>
                  <td className="align-top py-[1px]">:</td>
                  <td className="align-top py-[1px]">{school.semesterNumber}</td>
                </tr>
                <tr>
                  <td className="align-top py-[1px]">Tahun Pelajaran</td>
                  <td className="align-top py-[1px]">:</td>
                  <td className="align-top py-[1px] tabular-nums">{school.academicYear}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* SECTION 1: MEMBACA */}
        <div className="mb-3">
          <h2 className="mb-0.5 text-[11.5px] font-bold uppercase tracking-wide">MEMBACA</h2>
          <table className="w-full border-collapse border-[1.5px] border-black text-[11px]">
            <thead>
              <tr className="font-bold">
                <th className="w-[34px] border border-black px-1.5 py-0.5 text-center">No.</th>
                <th className="w-[155px] border border-black px-2 py-0.5 text-center">Subject</th>
                <th className="border border-black px-2 py-0.5 text-center">Topic</th>
                <th className="w-[54px] border border-black px-1.5 py-0.5 text-center">KKM</th>
                <th className="w-[68px] border border-black px-1.5 py-0.5 text-center">Grade</th>
              </tr>
            </thead>
            <tbody>
              {curriculum.membaca.map((item, idx) => {
                const entry = student.membaca[item.id];
                const topic = entry?.topic !== undefined ? entry.topic : item.defaultTopic ?? '';
                const grade = entry?.grade;
                return (
                  <tr key={item.id}>
                    <td className="border border-black px-1.5 py-[2px] text-center tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="border border-black px-2 py-[2px]">{item.subject}</td>
                    <td className="border border-black px-2 py-[2px]">{topic}</td>
                    <td className="border border-black px-1.5 py-[2px] text-center tabular-nums">
                      {item.kkm}
                    </td>
                    <td className="rapor-grade-cell border border-black px-1.5 py-[2px] text-center font-semibold tabular-nums">
                      {grade !== null && grade !== undefined ? grade : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* MIDDLE 2-COLUMN GRID: Left (TAHFIZH, HADITS, QUALITY CONTROL) | Right (DO'A HARIAN, Attendance) */}
        <div className="mb-2.5 grid grid-cols-[46%_1fr] gap-3 items-stretch">
          {/* LEFT COLUMN */}
          <div className="flex flex-col justify-between gap-2.5">
            <div>
              {/* TAHFIZH */}
              <div className="mb-2.5">
                <h2 className="mb-0.5 text-[11.5px] font-bold uppercase tracking-wide">TAHFIZH</h2>
                <table className="w-full border-collapse border-[1.5px] border-black text-[10.5px]">
                  <thead>
                    <tr className="font-bold">
                      <th className="w-[26px] border border-black px-1 py-0.5 text-center">No.</th>
                      <th className="border border-black px-1.5 py-0.5 text-center">Subject</th>
                      <th className="w-[62px] border border-black px-1 py-0.5 text-center">Topic</th>
                      <th className="w-[36px] border border-black px-1 py-0.5 text-center">KKM</th>
                      <th className="w-[42px] border border-black px-1 py-0.5 text-center">Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {curriculum.tahfizh.map((item, idx) => {
                      const entry = student.tahfizh[item.id];
                      const topic = entry?.topic !== undefined ? entry.topic : item.defaultTopic ?? '';
                      const grade = entry?.grade;
                      return (
                        <tr key={item.id}>
                          <td className="border border-black px-1 py-[2px] text-center tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="border border-black px-1.5 py-[2px]">{item.subject}</td>
                          <td className="border border-black px-1 py-[2px] text-center">{topic}</td>
                          <td className="border border-black px-1 py-[2px] text-center tabular-nums">
                            {item.kkm}
                          </td>
                          <td className="rapor-grade-cell border border-black px-1 py-[2px] text-center font-semibold tabular-nums">
                            {grade !== null && grade !== undefined ? grade : ''}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* HADITS */}
              <div>
                <h2 className="mb-0.5 text-[11.5px] font-bold uppercase tracking-wide">HADITS</h2>
                <table className="w-full border-collapse border-[1.5px] border-black text-[10.5px]">
                  <thead>
                    <tr className="font-bold">
                      <th className="w-[26px] border border-black px-1 py-0.5 text-center">No.</th>
                      <th className="border border-black px-1.5 py-0.5 text-center">Subject</th>
                      <th className="w-[38px] border border-black px-1 py-0.5 text-center">KKM</th>
                      <th className="w-[42px] border border-black px-1 py-0.5 text-center">Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {curriculum.hadits.map((item, idx) => {
                      const grade = student.hadits[item.id]?.grade;
                      return (
                        <tr key={item.id}>
                          <td className="border border-black px-1 py-[2px] text-center tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="border border-black px-1.5 py-[2px]">{item.subject}</td>
                          <td className="border border-black px-1 py-[2px] text-center tabular-nums">
                            {item.kkm}
                          </td>
                          <td className="rapor-grade-cell border border-black px-1 py-[2px] text-center font-semibold tabular-nums">
                            {grade !== null && grade !== undefined ? grade : ''}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* QUALITY CONTROL */}
            <div>
              <h2 className="mb-0.5 text-[11.5px] font-bold uppercase tracking-wide">
                QUALITY CONTROL
              </h2>
              <table className="w-full border-collapse border-[1.5px] border-black text-[10.5px]">
                <thead>
                  <tr className="font-bold">
                    <th className="w-[26px] border border-black px-1 py-0.5 text-center">No</th>
                    <th className="border border-black px-1.5 py-0.5 text-center">Subject</th>
                    <th className="w-[48px] border border-black px-1 py-0.5 text-center">Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {curriculum.qualityControl.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="border border-black px-1 py-[2px] text-center tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="border border-black px-1.5 py-[2px] text-center">
                        {item.subject}
                      </td>
                      <td className="border border-black px-1 py-[2px] text-center font-semibold">
                        {student.qualityControl[item.id] || ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="flex flex-col justify-between gap-2.5">
            {/* DO'A HARIAN */}
            <div>
              <h2 className="mb-0.5 text-[11.5px] font-bold uppercase tracking-wide">
                DO&apos;A HARIAN
              </h2>
              <table className="w-full border-collapse border-[1.5px] border-black text-[10.5px]">
                <thead>
                  <tr className="font-bold">
                    <th className="w-[28px] border border-black px-1 py-0.5 text-center">No.</th>
                    <th className="border border-black px-1.5 py-0.5 text-center">Subject</th>
                    <th className="w-[44px] border border-black px-1 py-0.5 text-center">KKM</th>
                    <th className="w-[52px] border border-black px-1 py-0.5 text-center">Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {curriculum.doaHarian.map((item, idx) => {
                    const grade = student.doaHarian[item.id]?.grade;
                    return (
                      <tr key={item.id}>
                        <td className="border border-black px-1 py-[2px] text-center tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="border border-black px-1.5 py-[2px]">{item.subject}</td>
                        <td className="border border-black px-1 py-[2px] text-center tabular-nums">
                          {item.kkm}
                        </td>
                        <td className="rapor-grade-cell border border-black px-1 py-[2px] text-center font-semibold tabular-nums">
                          {grade !== null && grade !== undefined ? grade : ''}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* ATTENDANCE */}
            <div>
              <table className="w-full border-collapse border-[1.5px] border-black text-[10.5px]">
                <thead>
                  <tr className="font-bold">
                    <th className="w-[28px] border border-black px-1 py-0.5 text-center">No</th>
                    <th className="border border-black px-1.5 py-0.5 text-center">Attendance</th>
                    <th className="w-[96px] border border-black px-1 py-0.5 text-center" />
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black px-1 py-[2px] text-center tabular-nums">1</td>
                    <td className="border border-black px-1.5 py-[2px]">Unexcused Absence</td>
                    <td className="border border-black px-1 py-[2px] text-center tabular-nums">
                      {student.attendance.unexcused}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black px-1 py-[2px] text-center tabular-nums">2</td>
                    <td className="border border-black px-1.5 py-[2px]">Permission</td>
                    <td className="border border-black px-1 py-[2px] text-center tabular-nums">
                      {student.attendance.permission}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black px-1 py-[2px] text-center tabular-nums">3</td>
                    <td className="border border-black px-1.5 py-[2px]">Sick</td>
                    <td className="border border-black px-1 py-[2px] text-center tabular-nums">
                      {student.attendance.sick}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* NOTES */}
        <div className="mb-4">
          <div className="mb-0.5 text-center text-[11.5px] font-bold">Notes</div>
          <div className="min-h-[58px] border-[1.5px] border-black px-3 py-1.5 text-center text-[10.5px] leading-[1.35]">
            {student.notes || '—'}
          </div>
        </div>

        {/* SIGNATURE FOOTER */}
        <div className="flex items-start justify-between px-6 text-[11px] leading-[1.35]">
          <div className="pt-4 text-center">
            <p>{school.principalTitle}</p>
            <div className="h-14" />
            <p>( {school.principalName} )</p>
          </div>
          <div className="pr-8 text-center">
            <p>
              {school.city}, {school.reportDate}
            </p>
            <p>{school.teacherTitle}</p>
            <div className="h-14" />
            <p>( {school.teacherName} )</p>
          </div>
        </div>
      </div>
    </div>
  );
};
