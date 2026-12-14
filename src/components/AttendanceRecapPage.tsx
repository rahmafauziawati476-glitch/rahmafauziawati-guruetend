import React, { useMemo, useState } from 'react';
import { Calendar, Search } from 'lucide-react';
import { AttendanceRecord, RecapPeriodMode, Teacher } from '../types';
import {
  formatFullDateID,
  formatMonthYearID,
  formatShortDateID,
  getMonthRangeISO,
  getTodayISO,
  getWeekRangeISO,
} from '../utils/dateFormat';

interface AttendanceRecapPageProps {
  teachers: Teacher[];
  records: AttendanceRecord[];
}

export const AttendanceRecapPage: React.FC<AttendanceRecapPageProps> = ({
  teachers,
  records,
}) => {
  const todayISO = getTodayISO();
  const [periodMode, setPeriodMode] = useState<RecapPeriodMode>('bulanan');
  const [dailyDate, setDailyDate] = useState<string>(todayISO);
  const [weeklyDate, setWeeklyDate] = useState<string>(todayISO);
  const [monthlyValue, setMonthlyValue] = useState<string>(todayISO.slice(0, 7));
  const [searchQuery, setSearchQuery] = useState<string>('');

  const { rangeStart, rangeEnd, periodLabel } = useMemo(() => {
    if (periodMode === 'harian') {
      return {
        rangeStart: dailyDate,
        rangeEnd: dailyDate,
        periodLabel: formatFullDateID(dailyDate),
      };
    }
    if (periodMode === 'mingguan') {
      const { start, end } = getWeekRangeISO(weeklyDate);
      return {
        rangeStart: start,
        rangeEnd: end,
        periodLabel: `${formatShortDateID(start)} – ${formatShortDateID(end)}`,
      };
    }
    const { start, end } = getMonthRangeISO(monthlyValue);
    return {
      rangeStart: start,
      rangeEnd: end,
      periodLabel: formatMonthYearID(monthlyValue),
    };
  }, [periodMode, dailyDate, weeklyDate, monthlyValue]);

  const periodRecords = useMemo(() => {
    return records.filter(
      (rec) => rec.tanggal >= rangeStart && rec.tanggal <= rangeEnd
    );
  }, [records, rangeStart, rangeEnd]);

  const recapRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teachers
      .filter((t) => (!q ? true : t.nama.toLowerCase().includes(q)))
      .map((teacher) => {
        const teacherRecs = periodRecords.filter((r) => r.guruId === teacher.id);
        let hadir = 0;
        let izin = 0;
        let sakit = 0;
        let alfa = 0;

        teacherRecs.forEach((r) => {
          if (r.status === 'Hadir') hadir += 1;
          else if (r.status === 'Izin') izin += 1;
          else if (r.status === 'Sakit') sakit += 1;
          else if (r.status === 'Alfa') alfa += 1;
        });

        const total = hadir + izin + sakit + alfa;
        const pct = total > 0 ? Math.round((hadir / total) * 100) : 0;

        return {
          teacher,
          hadir,
          izin,
          sakit,
          alfa,
          total,
          pct,
        };
      });
  }, [teachers, periodRecords, searchQuery]);

  const totals = useMemo(() => {
    return recapRows.reduce(
      (acc, row) => ({
        hadir: acc.hadir + row.hadir,
        izin: acc.izin + row.izin,
        sakit: acc.sakit + row.sakit,
        alfa: acc.alfa + row.alfa,
        total: acc.total + row.total,
      }),
      { hadir: 0, izin: 0, sakit: 0, alfa: 0, total: 0 }
    );
  }, [recapRows]);

  const overallAttendanceRate =
    totals.total > 0 ? Math.round((totals.hadir / totals.total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Period Mode & Date Controls */}
      <div className="rounded-xl border border-[#A78BFA]/35 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Rekapitulasi Kehadiran Guru</h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Periode aktif: <span className="font-semibold text-[#4C1D95]">{periodLabel}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Segmented Period Tabs */}
            <div className="flex items-center gap-1 rounded-xl bg-[#EDE9FE]/60 p-1">
              {(
                [
                  { id: 'harian', label: 'Harian' },
                  { id: 'mingguan', label: 'Mingguan' },
                  { id: 'bulanan', label: 'Bulanan' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPeriodMode(tab.id)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    periodMode === tab.id
                      ? 'bg-[#6D28D9] text-white shadow-sm'
                      : 'text-[#4C1D95] hover:bg-white/70'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Period Picker */}
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-[#6D28D9]/20">
              <Calendar className="h-4 w-4 text-[#6D28D9]" />
              {periodMode === 'harian' && (
                <input
                  type="date"
                  aria-label="Pilih tanggal rekap harian"
                  value={dailyDate}
                  onChange={(e) => {
                    if (e.target.value) setDailyDate(e.target.value);
                  }}
                  className="font-mono text-xs text-slate-800 focus:outline-none sm:text-sm"
                />
              )}
              {periodMode === 'mingguan' && (
                <input
                  type="date"
                  aria-label="Pilih tanggal dalam minggu"
                  value={weeklyDate}
                  onChange={(e) => {
                    if (e.target.value) setWeeklyDate(e.target.value);
                  }}
                  className="font-mono text-xs text-slate-800 focus:outline-none sm:text-sm"
                />
              )}
              {periodMode === 'bulanan' && (
                <input
                  type="month"
                  aria-label="Pilih bulan rekap"
                  value={monthlyValue}
                  onChange={(e) => {
                    if (e.target.value) setMonthlyValue(e.target.value);
                  }}
                  className="font-mono text-xs text-slate-800 focus:outline-none sm:text-sm"
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-xl border border-[#A78BFA]/40 bg-white p-4">
          <span className="text-xs font-semibold text-slate-500">Total Hadir</span>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {totals.hadir}
          </p>
        </div>
        <div className="rounded-xl border border-[#A78BFA]/40 bg-white p-4">
          <span className="text-xs font-semibold text-slate-500">Total Izin</span>
          <p className="mt-2 font-mono text-2xl font-bold text-sky-700 tabular-nums">
            {totals.izin}
          </p>
        </div>
        <div className="rounded-xl border border-[#A78BFA]/40 bg-white p-4">
          <span className="text-xs font-semibold text-slate-500">Total Sakit</span>
          <p className="mt-2 font-mono text-2xl font-bold text-amber-700 tabular-nums">
            {totals.sakit}
          </p>
        </div>
        <div className="rounded-xl border border-[#A78BFA]/40 bg-white p-4">
          <span className="text-xs font-semibold text-slate-500">Total Alfa</span>
          <p className="mt-2 font-mono text-2xl font-bold text-red-700 tabular-nums">
            {totals.alfa}
          </p>
        </div>
        <div className="col-span-2 rounded-xl border border-[#A78BFA]/40 bg-white p-4 lg:col-span-1">
          <span className="text-xs font-semibold text-slate-500">Persentase Hadir</span>
          <p className="mt-2 font-mono text-2xl font-bold text-[#4C1D95] tabular-nums">
            {overallAttendanceRate}%
          </p>
        </div>
      </div>

      {/* Per-Teacher Recap Table */}
      <div className="overflow-hidden rounded-xl border border-[#A78BFA]/35 bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-bold text-slate-900">Rekap Kehadiran Per Guru</h3>
            <p className="text-xs text-slate-500">
              Rincian jumlah Hadir, Izin, Sakit, dan Alfa masing-masing guru pada periode terpilih
            </p>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6D28D9]/70" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama guru..."
              aria-label="Cari guru pada rekap"
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3.5 pl-9 text-xs text-slate-900 transition-colors placeholder:text-slate-400 focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none sm:w-56 sm:text-sm"
            />
          </div>
        </div>

        {recapRows.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-slate-800">
              Tidak ada data guru untuk ditampilkan.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F9FAFB] text-xs font-semibold text-slate-600">
                  <th className="w-14 px-5 py-3.5 text-center">No</th>
                  <th className="px-4 py-3.5">Nama Guru</th>
                  <th className="px-4 py-3.5">Mata Pelajaran</th>
                  <th className="px-4 py-3.5 text-right text-emerald-700">Hadir</th>
                  <th className="px-4 py-3.5 text-right text-sky-700">Izin</th>
                  <th className="px-4 py-3.5 text-right text-amber-700">Sakit</th>
                  <th className="px-4 py-3.5 text-right text-red-700">Alfa</th>
                  <th className="px-4 py-3.5 text-right">Total Tercatat</th>
                  <th className="px-5 py-3.5 text-right">Kehadiran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recapRows.map((row, idx) => (
                  <tr key={row.teacher.id} className="transition-colors hover:bg-[#F9FAFB]">
                    <td className="px-5 py-3.5 text-center font-mono text-xs text-slate-500 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900 whitespace-nowrap">
                        {row.teacher.nama}
                      </p>
                      <p className="font-mono text-xs text-slate-500 tabular-nums">
                        {row.teacher.nip}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                      {row.teacher.mataPelajaran}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                      {row.hadir}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-sky-700 tabular-nums">
                      {row.izin}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-amber-700 tabular-nums">
                      {row.sakit}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-red-700 tabular-nums">
                      {row.alfa}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-sm text-slate-700 tabular-nums">
                      {row.total}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-sm font-bold text-[#6D28D9] tabular-nums">
                      {row.total > 0 ? `${row.pct}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
