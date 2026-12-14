import React, { useMemo, useState } from 'react';
import { Calendar, Download, Filter, Printer } from 'lucide-react';
import { AttendanceRecord, AttendanceStatus, Teacher, UserSession } from '../types';
import {
  formatDateID,
  formatMonthYearID,
  formatShortDateID,
  formatTime24,
  getMonthRangeISO,
  getTodayISO,
  getWeekRangeISO,
} from '../utils/dateFormat';
import { StatusBadge } from './StatusBadge';

interface ReportsPageProps {
  teachers: Teacher[];
  records: AttendanceRecord[];
  session: UserSession;
  onNotifySuccess: (title: string, description: string) => void;
}

function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({
  teachers,
  records,
  session,
  onNotifySuccess,
}) => {
  const todayISO = getTodayISO();
  const currentMonthRange = getMonthRangeISO(todayISO.slice(0, 7));

  const [startDate, setStartDate] = useState<string>(currentMonthRange.start);
  const [endDate, setEndDate] = useState<string>(currentMonthRange.end);
  const [statusFilter, setStatusFilter] = useState<'Semua' | AttendanceStatus>('Semua');

  const teacherMap = useMemo(() => {
    const map = new Map<string, Teacher>();
    teachers.forEach((t) => map.set(t.id, t));
    return map;
  }, [teachers]);

  const filteredRecords = useMemo(() => {
    return records
      .filter((rec) => {
        if (!teacherMap.has(rec.guruId)) return false;
        if (startDate && rec.tanggal < startDate) return false;
        if (endDate && rec.tanggal > endDate) return false;
        if (statusFilter !== 'Semua' && rec.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.tanggal !== b.tanggal) return a.tanggal.localeCompare(b.tanggal);
        const nameA = teacherMap.get(a.guruId)?.nama ?? '';
        const nameB = teacherMap.get(b.guruId)?.nama ?? '';
        return nameA.localeCompare(nameB);
      });
  }, [records, teacherMap, startDate, endDate, statusFilter]);

  const summary = useMemo(() => {
    let hadir = 0;
    let izin = 0;
    let sakit = 0;
    let alfa = 0;
    filteredRecords.forEach((r) => {
      if (r.status === 'Hadir') hadir += 1;
      else if (r.status === 'Izin') izin += 1;
      else if (r.status === 'Sakit') sakit += 1;
      else if (r.status === 'Alfa') alfa += 1;
    });
    return {
      hadir,
      izin,
      sakit,
      alfa,
      total: filteredRecords.length,
    };
  }, [filteredRecords]);

  const applyPreset = (preset: 'today' | 'week' | 'month' | 'all') => {
    if (preset === 'today') {
      setStartDate(todayISO);
      setEndDate(todayISO);
    } else if (preset === 'week') {
      const { start, end } = getWeekRangeISO(todayISO);
      setStartDate(start);
      setEndDate(end);
    } else if (preset === 'month') {
      const { start, end } = getMonthRangeISO(todayISO.slice(0, 7));
      setStartDate(start);
      setEndDate(end);
    } else {
      setStartDate('');
      setEndDate('');
    }
  };

  const periodText = useMemo(() => {
    if (startDate && endDate) {
      if (startDate === endDate) return formatDateID(startDate);
      return `${formatDateID(startDate)} s.d. ${formatDateID(endDate)}`;
    }
    if (startDate) return `Mulai ${formatDateID(startDate)}`;
    if (endDate) return `Sampai ${formatDateID(endDate)}`;
    return 'Seluruh Periode Tersimpan';
  }, [startDate, endDate]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadCsv = () => {
    const headers = [
      'No',
      'Nama Guru',
      'NIP',
      'Jabatan',
      'Mata Pelajaran',
      'Tanggal',
      'Jam Masuk',
      'Jam Pulang',
      'Status Kehadiran',
      'Keterangan',
    ];

    const rows = filteredRecords.map((rec, idx) => {
      const teacher = teacherMap.get(rec.guruId);
      return [
        String(idx + 1),
        teacher?.nama ?? '',
        teacher?.nip ?? '',
        teacher?.jabatan ?? '',
        teacher?.mataPelajaran ?? '',
        formatDateID(rec.tanggal),
        formatTime24(rec.jamMasuk),
        formatTime24(rec.jamPulang),
        rec.status,
        rec.keterangan || '-',
      ]
        .map(escapeCsvCell)
        .join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const filenameParts = ['laporan-absensi-guru'];
    if (startDate) filenameParts.push(startDate);
    if (endDate && endDate !== startDate) filenameParts.push(endDate);
    const filename = `${filenameParts.join('_')}.csv`;

    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    onNotifySuccess(
      'Laporan CSV Berhasil Diunduh',
      `${filteredRecords.length} baris data absensi diekspor ke ${filename}.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Filter & Export Controls (Hidden on Print) */}
      <div className="rounded-xl border border-[#A78BFA]/35 bg-white p-5 print:hidden">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Laporan Kehadiran Guru</h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Pilih rentang tanggal laporan, cetak langsung melalui browser, atau unduh dalam format CSV.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={filteredRecords.length === 0}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-[#A78BFA] hover:bg-[#EDE9FE]/50 hover:text-[#4C1D95] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="h-4 w-4 text-[#6D28D9]" />
              <span>Unduh CSV</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={filteredRecords.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4C1D95] disabled:cursor-not-allowed disabled:bg-slate-300 whitespace-nowrap"
            >
              <Printer className="h-4 w-4" />
              <span>Cetak Laporan</span>
            </button>
          </div>
        </div>

        {/* Period Filters */}
        <div className="mt-4 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-[#6D28D9]/20">
              <Calendar className="h-4 w-4 text-[#6D28D9]" />
              <span className="text-xs text-slate-500">Dari:</span>
              <input
                type="date"
                aria-label="Dari tanggal"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="font-mono text-xs text-slate-800 focus:outline-none sm:text-sm"
              />
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-[#6D28D9]/20">
              <Calendar className="h-4 w-4 text-[#6D28D9]" />
              <span className="text-xs text-slate-500">Sampai:</span>
              <input
                type="date"
                aria-label="Sampai tanggal"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="font-mono text-xs text-slate-800 focus:outline-none sm:text-sm"
              />
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-[#6D28D9]/20">
              <Filter className="h-4 w-4 text-[#6D28D9]" />
              <select
                aria-label="Filter status laporan"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'Semua' | AttendanceStatus)}
                className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none sm:text-sm"
              >
                <option value="Semua">Semua Status</option>
                <option value="Hadir">Hadir</option>
                <option value="Izin">Izin</option>
                <option value="Sakit">Sakit</option>
                <option value="Alfa">Alfa</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset('today')}
              className="rounded-lg border border-slate-200 bg-[#F9FAFB] px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#A78BFA]/60 hover:bg-[#EDE9FE]/50 hover:text-[#4C1D95]"
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => applyPreset('week')}
              className="rounded-lg border border-slate-200 bg-[#F9FAFB] px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#A78BFA]/60 hover:bg-[#EDE9FE]/50 hover:text-[#4C1D95]"
            >
              Minggu Ini
            </button>
            <button
              type="button"
              onClick={() => applyPreset('month')}
              className="rounded-lg border border-slate-200 bg-[#F9FAFB] px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#A78BFA]/60 hover:bg-[#EDE9FE]/50 hover:text-[#4C1D95]"
            >
              Bulan {formatMonthYearID(todayISO.slice(0, 7))}
            </button>
            <button
              type="button"
              onClick={() => applyPreset('all')}
              className="rounded-lg border border-slate-200 bg-[#F9FAFB] px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#A78BFA]/60 hover:bg-[#EDE9FE]/50 hover:text-[#4C1D95]"
            >
              Semua Periode
            </button>
          </div>
        </div>
      </div>

      {/* Printable Report Sheet */}
      <div className="rounded-xl border border-[#A78BFA]/35 bg-white p-6 sm:p-8 print:border-0 print:p-0">
        {/* Formal Report Header */}
        <div className="border-b-2 border-[#4C1D95] pb-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold tracking-wider text-[#6D28D9] uppercase">
                EDUATTEND · SISTEM INFORMASI ABSENSI GURU
              </p>
              <h3 className="mt-1 text-xl font-bold text-slate-900">
                Laporan Rekapitulasi Kehadiran Tenaga Pendidik
              </h3>
            </div>
            <div className="text-left text-xs text-slate-600 sm:text-right">
              <p>
                Periode: <span className="font-semibold text-slate-900">{periodText}</span>
              </p>
              <p className="mt-0.5">
                Tanggal Cetak: <span className="font-semibold text-slate-900">{formatDateID(todayISO)}</span>
              </p>
              <p className="mt-0.5">
                Dicetak Oleh: <span className="font-semibold text-slate-900">{session.namaLengkap}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl border border-[#A78BFA]/30 bg-[#F9FAFB] px-4 py-3">
            <span className="text-xs text-slate-500">Total Catatan</span>
            <p className="mt-1 font-mono text-lg font-bold text-[#4C1D95] tabular-nums">
              {summary.total}
            </p>
          </div>
          <div className="rounded-xl border border-[#A78BFA]/30 bg-[#F9FAFB] px-4 py-3">
            <span className="text-xs text-slate-500">Hadir</span>
            <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
              {summary.hadir}
            </p>
          </div>
          <div className="rounded-xl border border-[#A78BFA]/30 bg-[#F9FAFB] px-4 py-3">
            <span className="text-xs text-slate-500">Izin</span>
            <p className="mt-1 font-mono text-lg font-bold text-sky-700 tabular-nums">
              {summary.izin}
            </p>
          </div>
          <div className="rounded-xl border border-[#A78BFA]/30 bg-[#F9FAFB] px-4 py-3">
            <span className="text-xs text-slate-500">Sakit</span>
            <p className="mt-1 font-mono text-lg font-bold text-amber-700 tabular-nums">
              {summary.sakit}
            </p>
          </div>
          <div className="col-span-2 rounded-xl border border-[#A78BFA]/30 bg-[#F9FAFB] px-4 py-3 sm:col-span-1">
            <span className="text-xs text-slate-500">Alfa</span>
            <p className="mt-1 font-mono text-lg font-bold text-red-700 tabular-nums">
              {summary.alfa}
            </p>
          </div>
        </div>

        {/* Report Table */}
        <div className="mt-6 overflow-x-auto">
          {filteredRecords.length === 0 ? (
            <div className="rounded-xl border border-slate-200 py-10 text-center">
              <p className="text-sm font-semibold text-slate-800">
                Tidak ada data absensi pada periode laporan yang dipilih.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Ubah rentang tanggal atau pilih "Semua Periode" untuk melihat laporan yang tersedia.
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-y border-slate-200 bg-[#F9FAFB] text-xs font-semibold text-slate-700">
                  <th className="w-12 px-3 py-3 text-center">No</th>
                  <th className="px-3 py-3">Nama Guru</th>
                  <th className="px-3 py-3">NIP</th>
                  <th className="px-3 py-3">Tanggal</th>
                  <th className="px-3 py-3">Masuk</th>
                  <th className="px-3 py-3">Pulang</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredRecords.map((rec, idx) => {
                  const teacher = teacherMap.get(rec.guruId);
                  if (!teacher) return null;
                  return (
                    <tr key={rec.id}>
                      <td className="px-3 py-2.5 text-center font-mono text-xs text-slate-500 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-900 whitespace-nowrap">
                        {teacher.nama}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {teacher.nip}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-700 whitespace-nowrap">
                        {formatShortDateID(rec.tanggal)}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatTime24(rec.jamMasuk)}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatTime24(rec.jamPulang)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <StatusBadge status={rec.status} />
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-600">
                        {rec.keterangan || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Official Print Signature Block */}
        <div className="mt-10 hidden grid-cols-2 gap-8 pt-6 text-xs text-slate-800 print:grid">
          <div className="text-center">
            <p>Mengetahui,</p>
            <p className="font-semibold">Kepala Sekolah</p>
            <div className="h-16" />
            <p className="font-bold underline">Dr. Suryanto, M.Pd.</p>
          </div>
          <div className="text-center">
            <p>Dibuat pada {formatDateID(todayISO)}</p>
            <p className="font-semibold">Bagian Tata Usaha</p>
            <div className="h-16" />
            <p className="font-bold underline">Rina Kusuma, S.E.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
