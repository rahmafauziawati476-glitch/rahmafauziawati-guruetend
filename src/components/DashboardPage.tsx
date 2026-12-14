import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  HeartPulse,
  Users,
  XCircle,
} from 'lucide-react';
import { AttendanceRecord, NavPage, Teacher, UserRole } from '../types';
import {
  formatAxisDateID,
  formatFullDateID,
  formatShortDateID,
  formatTime24,
  getTodayISO,
  shiftDateISO,
} from '../utils/dateFormat';
import { StatusBadge } from './StatusBadge';

interface DashboardPageProps {
  teachers: Teacher[];
  records: AttendanceRecord[];
  role: UserRole;
  onNavigate: (page: NavPage) => void;
  onQuickRecordTeacher: (teacherId: string, date: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  teachers,
  records,
  role,
  onNavigate,
  onQuickRecordTeacher,
}) => {
  const todayISO = getTodayISO();
  const [selectedDate, setSelectedDate] = useState<string>(todayISO);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const teacherMap = useMemo(() => {
    const map = new Map<string, Teacher>();
    teachers.forEach((t) => map.set(t.id, t));
    return map;
  }, [teachers]);

  // Only valid records tied to existing teachers
  const validRecords = useMemo(
    () => records.filter((r) => teacherMap.has(r.guruId)),
    [records, teacherMap]
  );

  // Records for selected date (defaults to today)
  const dailyRecords = useMemo(
    () => validRecords.filter((r) => r.tanggal === selectedDate),
    [validRecords, selectedDate]
  );

  const stats = useMemo(() => {
    let hadir = 0;
    let izin = 0;
    let sakit = 0;
    let alfa = 0;

    dailyRecords.forEach((rec) => {
      if (rec.status === 'Hadir') hadir += 1;
      else if (rec.status === 'Izin') izin += 1;
      else if (rec.status === 'Sakit') sakit += 1;
      else if (rec.status === 'Alfa') alfa += 1;
    });

    const recordedGuruIds = new Set(dailyRecords.map((r) => r.guruId));
    const unrecordedTeachers = teachers.filter((t) => !recordedGuruIds.has(t.id));

    return {
      totalGuru: teachers.length,
      hadir,
      izin,
      sakit,
      alfa,
      recordedCount: dailyRecords.length,
      unrecordedTeachers,
    };
  }, [teachers, dailyRecords]);

  // 7-day chart series ending on selectedDate
  const chartData = useMemo(() => {
    const days: Array<{
      date: string;
      axisLabel: string;
      fullLabel: string;
      hadir: number;
      izin: number;
      sakit: number;
      alfa: number;
      total: number;
    }> = [];

    for (let i = -6; i <= 0; i += 1) {
      const dateISO = shiftDateISO(selectedDate, i);
      const dayRecs = validRecords.filter((r) => r.tanggal === dateISO);
      let hadir = 0;
      let izin = 0;
      let sakit = 0;
      let alfa = 0;

      dayRecs.forEach((r) => {
        if (r.status === 'Hadir') hadir += 1;
        else if (r.status === 'Izin') izin += 1;
        else if (r.status === 'Sakit') sakit += 1;
        else if (r.status === 'Alfa') alfa += 1;
      });

      days.push({
        date: dateISO,
        axisLabel: formatAxisDateID(dateISO),
        fullLabel: formatShortDateID(dateISO),
        hadir,
        izin,
        sakit,
        alfa,
        total: hadir + izin + sakit + alfa,
      });
    }
    return days;
  }, [selectedDate, validRecords]);

  const maxChartCount = useMemo(() => {
    const maxVal = Math.max(teachers.length, ...chartData.map((d) => d.total), 1);
    return maxVal;
  }, [teachers.length, chartData]);

  // Latest activity sorted by tanggal desc, then updatedAt desc
  const latestActivities = useMemo(() => {
    return [...validRecords]
      .sort((a, b) => {
        if (b.tanggal !== a.tanggal) return b.tanggal.localeCompare(a.tanggal);
        return b.updatedAt.localeCompare(a.updatedAt);
      })
      .slice(0, 7);
  }, [validRecords]);

  const activeChartDay =
    chartData.find((d) => d.date === hoveredDay) || chartData[chartData.length - 1];

  const attendanceRate =
    stats.totalGuru > 0 ? Math.round((stats.hadir / stats.totalGuru) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#A78BFA]/35 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Ringkasan Kehadiran Guru
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Data statistik untuk tanggal{' '}
            <span className="font-semibold text-[#6D28D9]">{formatFullDateID(selectedDate)}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2">
            <Calendar className="h-4 w-4 text-[#6D28D9]" />
            <input
              type="date"
              aria-label="Pilih tanggal statistik dashboard"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="font-mono text-xs font-medium text-slate-800 focus:outline-none sm:text-sm"
            />
          </div>
          {selectedDate !== todayISO && (
            <button
              type="button"
              onClick={() => setSelectedDate(todayISO)}
              className="rounded-xl border border-[#A78BFA]/50 bg-[#EDE9FE]/50 px-3.5 py-2 text-xs font-semibold text-[#4C1D95] transition-colors hover:bg-[#EDE9FE] whitespace-nowrap"
            >
              Hari Ini
            </button>
          )}
          {role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('attendance-entry')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4C1D95] whitespace-nowrap sm:text-sm"
            >
              <ClipboardCheck className="h-4 w-4" />
              <span>Catat Absensi</span>
            </button>
          )}
        </div>
      </div>

      {/* 5 Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-[#A78BFA]/40 bg-white p-5 transition-colors hover:border-[#A78BFA]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Guru</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EDE9FE] text-[#6D28D9]">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-[#4C1D95] tabular-nums">
            {stats.totalGuru}
          </p>
          <p className="mt-1 text-xs text-slate-500">Tenaga pendidik terdaftar</p>
        </div>

        <div className="rounded-xl border border-[#A78BFA]/40 bg-white p-5 transition-colors hover:border-[#A78BFA]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Guru Hadir</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-emerald-700 tabular-nums">
            {stats.hadir}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.totalGuru > 0 ? `${attendanceRate}% dari total guru` : 'Belum ada data guru'}
          </p>
        </div>

        <div className="rounded-xl border border-[#A78BFA]/40 bg-white p-5 transition-colors hover:border-[#A78BFA]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Guru Izin</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-sky-700 tabular-nums">
            {stats.izin}
          </p>
          <p className="mt-1 text-xs text-slate-500">Izin resmi / dinas</p>
        </div>

        <div className="rounded-xl border border-[#A78BFA]/40 bg-white p-5 transition-colors hover:border-[#A78BFA]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Guru Sakit</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <HeartPulse className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-amber-700 tabular-nums">
            {stats.sakit}
          </p>
          <p className="mt-1 text-xs text-slate-500">Keterangan sakit</p>
        </div>

        <div className="rounded-xl border border-[#A78BFA]/40 bg-white p-5 transition-colors hover:border-[#A78BFA]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Guru Alfa</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-700">
              <XCircle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-red-700 tabular-nums">
            {stats.alfa}
          </p>
          <p className="mt-1 text-xs text-slate-500">Tanpa keterangan</p>
        </div>
      </div>

      {/* Middle Section: Attendance Chart & Today's Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 7-Day Attendance Chart */}
        <div className="rounded-xl border border-[#A78BFA]/35 bg-white p-6 lg:col-span-7">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Grafik Statistik Kehadiran (7 Hari Terakhir)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Arahkan kursor ke batang tanggal untuk melihat rincian jumlah kehadiran
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />
                Hadir
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-sky-600" />
                Izin
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
                Sakit
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-red-600" />
                Alfa
              </span>
            </div>
          </div>

          {/* Interactive Stacked Bar Chart */}
          <div className="mt-6">
            <div className="grid h-56 grid-cols-7 items-end gap-3 border-b border-slate-200 pt-4 pb-2">
              {chartData.map((day) => {
                const isSelected = day.date === activeChartDay.date;
                const hHadir = (day.hadir / maxChartCount) * 100;
                const hIzin = (day.izin / maxChartCount) * 100;
                const hSakit = (day.sakit / maxChartCount) * 100;
                const hAlfa = (day.alfa / maxChartCount) * 100;

                return (
                  <button
                    key={day.date}
                    type="button"
                    onMouseEnter={() => setHoveredDay(day.date)}
                    onFocus={() => setHoveredDay(day.date)}
                    onClick={() => setHoveredDay(day.date)}
                    className={`group flex h-full flex-col items-center justify-end rounded-lg px-1 pt-2 transition-colors focus:outline-none ${
                      isSelected ? 'bg-[#EDE9FE]/55' : 'hover:bg-[#F9FAFB]'
                    }`}
                  >
                    <span className="mb-1.5 font-mono text-[11px] font-semibold text-slate-600 tabular-nums">
                      {day.total}
                    </span>
                    <div className="flex h-40 w-full max-w-[38px] flex-col-reverse overflow-hidden rounded-md bg-slate-100">
                      {day.hadir > 0 && (
                        <div
                          style={{ height: `${hHadir}%` }}
                          className="w-full bg-emerald-600 transition-all"
                        />
                      )}
                      {day.izin > 0 && (
                        <div
                          style={{ height: `${hIzin}%` }}
                          className="w-full bg-sky-600 transition-all"
                        />
                      )}
                      {day.sakit > 0 && (
                        <div
                          style={{ height: `${hSakit}%` }}
                          className="w-full bg-amber-500 transition-all"
                        />
                      )}
                      {day.alfa > 0 && (
                        <div
                          style={{ height: `${hAlfa}%` }}
                          className="w-full bg-red-600 transition-all"
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="mt-2 grid grid-cols-7 gap-3 text-center">
              {chartData.map((day) => (
                <span
                  key={day.date}
                  className={`font-mono text-[11px] ${
                    day.date === activeChartDay.date
                      ? 'font-bold text-[#6D28D9]'
                      : 'text-slate-500'
                  }`}
                >
                  {day.axisLabel}
                </span>
              ))}
            </div>
          </div>

          {/* Focused Day Breakdown Strip */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#F9FAFB] px-4 py-3 text-xs">
            <span className="font-semibold text-slate-800">
              Rincian {activeChartDay.fullLabel}:
            </span>
            <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
              <span className="text-emerald-700">Hadir: {activeChartDay.hadir}</span>
              <span className="text-sky-700">Izin: {activeChartDay.izin}</span>
              <span className="text-amber-700">Sakit: {activeChartDay.sakit}</span>
              <span className="text-red-700">Alfa: {activeChartDay.alfa}</span>
            </div>
          </div>
        </div>

        {/* Today's Attendance Summary */}
        <div className="flex flex-col justify-between rounded-xl border border-[#A78BFA]/35 bg-white p-6 lg:col-span-5">
          <div>
            <h3 className="text-base font-bold text-slate-900">Ringkasan Absensi Hari Terpilih</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Cakupan pencatatan dan daftar guru yang belum tercatat
            </p>

            {/* Progress Bar */}
            <div className="mt-5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-700">Status Pencatatan</span>
                <span className="font-mono font-bold text-[#6D28D9] tabular-nums">
                  {stats.recordedCount} / {stats.totalGuru} Guru
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#EDE9FE]">
                <div
                  className="h-full rounded-full bg-[#6D28D9] transition-all"
                  style={{
                    width: `${
                      stats.totalGuru > 0
                        ? Math.min(100, Math.round((stats.recordedCount / stats.totalGuru) * 100))
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>

            {/* Unrecorded Teachers */}
            <div className="mt-6">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-slate-700">
                  Belum Tercatat ({stats.unrecordedTeachers.length})
                </h4>
              </div>

              {stats.unrecordedTeachers.length === 0 ? (
                <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-medium text-emerald-800">
                  Seluruh guru terdaftar sudah memiliki catatan absensi pada tanggal ini.
                </div>
              ) : (
                <ul className="mt-3 max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
                  {stats.unrecordedTeachers.map((teacher) => (
                    <li
                      key={teacher.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">{teacher.nama}</p>
                        <p className="truncate text-xs text-slate-500">{teacher.mataPelajaran}</p>
                      </div>
                      {role === 'admin' ? (
                        <button
                          type="button"
                          onClick={() => onQuickRecordTeacher(teacher.id, selectedDate)}
                          className="shrink-0 rounded-lg border border-[#A78BFA]/60 bg-[#EDE9FE]/60 px-2.5 py-1 text-xs font-semibold text-[#4C1D95] transition-colors hover:bg-[#6D28D9] hover:text-white"
                        >
                          Catat
                        </button>
                      ) : (
                        <span className="shrink-0 text-xs text-slate-400">Belum diabsen</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => onNavigate('attendance-recap')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9] hover:text-[#4C1D95] hover:underline"
            >
              <span>Buka Rekap Kehadiran Lengkap</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Latest Attendance Activity Table */}
      <div className="rounded-xl border border-[#A78BFA]/35 bg-white">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-bold text-slate-900">Aktivitas Absensi Terbaru</h3>
            <p className="text-xs text-slate-500">
              Menampilkan 7 pencatatan absensi terakhir yang tersimpan
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('attendance-history')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9] hover:text-[#4C1D95] hover:underline whitespace-nowrap"
          >
            <span>Lihat Semua Riwayat</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {latestActivities.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-medium text-slate-700">Belum ada aktivitas absensi.</p>
            <p className="mt-1 text-xs text-slate-500">
              Catatan absensi yang disimpan akan muncul secara otomatis di sini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F9FAFB] text-xs font-semibold text-slate-600">
                  <th className="px-6 py-3">Nama Guru</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Jam Masuk</th>
                  <th className="px-4 py-3">Jam Pulang</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-6 py-3">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {latestActivities.map((rec) => {
                  const teacher = teacherMap.get(rec.guruId);
                  if (!teacher) return null;
                  return (
                    <tr key={rec.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-slate-900">{teacher.nama}</p>
                        <p className="text-xs text-slate-500">{teacher.mataPelajaran}</p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-slate-700">
                        {formatShortDateID(rec.tanggal)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatTime24(rec.jamMasuk)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatTime24(rec.jamPulang)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StatusBadge status={rec.status} />
                      </td>
                      <td className="max-w-xs truncate px-6 py-3.5 text-slate-600" title={rec.keterangan}>
                        {rec.keterangan || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
