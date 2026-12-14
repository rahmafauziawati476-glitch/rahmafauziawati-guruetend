import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  HeartPulse,
  LogIn,
  LogOut as LogOutIcon,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { AttendanceRecord, NavPage, Teacher } from '../types';
import {
  formatFullDateID,
  formatShortDateID,
  formatTime24,
  getCurrentTimeWithSeconds24,
  getTodayISO,
} from '../utils/dateFormat';
import { StatusBadge } from './StatusBadge';

interface TeacherDashboardPageProps {
  teacher: Teacher;
  records: AttendanceRecord[];
  onClockIn: () => void;
  onClockOut: () => void;
  onNavigate: (page: NavPage) => void;
}

export const TeacherDashboardPage: React.FC<TeacherDashboardPageProps> = ({
  teacher,
  records,
  onClockIn,
  onClockOut,
  onNavigate,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const todayISO = getTodayISO();
  const liveTime24 = getCurrentTimeWithSeconds24(now);

  // Filter strictly to this teacher's own records
  const myRecords = useMemo(
    () => records.filter((r) => r.guruId === teacher.id),
    [records, teacher.id]
  );

  const todayRecord = useMemo(
    () => myRecords.find((r) => r.tanggal === todayISO),
    [myRecords, todayISO]
  );

  const summary = useMemo(() => {
    let hadir = 0;
    let izin = 0;
    let sakit = 0;
    let alfa = 0;

    myRecords.forEach((rec) => {
      if (rec.status === 'Hadir') hadir += 1;
      else if (rec.status === 'Izin') izin += 1;
      else if (rec.status === 'Sakit') sakit += 1;
      else if (rec.status === 'Alfa') alfa += 1;
    });

    return {
      hadir,
      izin,
      sakit,
      alfa,
      total: myRecords.length,
    };
  }, [myRecords]);

  const recentRecords = useMemo(() => {
    return [...myRecords]
      .sort((a, b) => {
        if (b.tanggal !== a.tanggal) return b.tanggal.localeCompare(a.tanggal);
        return b.updatedAt.localeCompare(a.updatedAt);
      })
      .slice(0, 5);
  }, [myRecords]);

  const canClockIn = !todayRecord;
  const canClockOut = Boolean(
    todayRecord &&
      todayRecord.status === 'Hadir' &&
      todayRecord.jamMasuk &&
      !todayRecord.jamPulang
  );
  const isCompletedToday = Boolean(
    todayRecord && todayRecord.status === 'Hadir' && todayRecord.jamMasuk && todayRecord.jamPulang
  );

  return (
    <div className="space-y-6">
      {/* Teacher Identity & Live Clock Banner */}
      <div className="rounded-xl border border-[#A78BFA]/40 bg-[#4C1D95] p-6 text-white">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-medium text-[#EDE9FE]">Selamat Datang, Tenaga Pendidik</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">
              {teacher.nama}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#EDE9FE]/90">
              <span className="font-mono">NIP {teacher.nip}</span>
              <span aria-hidden="true">·</span>
              <span>{teacher.jabatan}</span>
              <span aria-hidden="true">·</span>
              <span>{teacher.mataPelajaran}</span>
            </div>
          </div>

          <div className="flex flex-col items-start rounded-xl bg-white/10 px-5 py-3.5 ring-1 ring-[#A78BFA]/40 md:items-end">
            <div className="flex items-center gap-2 text-xs text-[#EDE9FE]">
              <Calendar className="h-3.5 w-3.5 text-[#A78BFA]" />
              <span>{formatFullDateID(todayISO)}</span>
            </div>
            <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-white tabular-nums">
              {liveTime24}
            </p>
          </div>
        </div>
      </div>

      {/* Today's Attendance Status & Self Check-In/Out Controls */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#A78BFA]/40 bg-white p-6 lg:col-span-7">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-base font-bold text-slate-900">Absensi Hari Ini</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Tanggal dan waktu dicatat otomatis saat Anda menekan tombol absensi
              </p>
            </div>
            {todayRecord ? (
              <StatusBadge status={todayRecord.status} />
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
                <Clock className="h-3.5 w-3.5 text-slate-500" />
                <span>Belum Absen</span>
              </span>
            )}
          </div>

          {/* Today's Status, Jam Masuk, Jam Pulang */}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <span className="text-xs font-semibold text-slate-500">Status Hari Ini</span>
              <div className="mt-2">
                {todayRecord ? (
                  <StatusBadge status={todayRecord.status} />
                ) : (
                  <span className="text-sm font-bold text-slate-800">Belum Tercatat</span>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <span className="text-xs font-semibold text-slate-500">Jam Masuk</span>
              <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                {todayRecord ? formatTime24(todayRecord.jamMasuk) : '—'}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <span className="text-xs font-semibold text-slate-500">Jam Pulang</span>
              <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                {todayRecord ? formatTime24(todayRecord.jamPulang) : '—'}
              </p>
            </div>
          </div>

          {/* Action Buttons: Absen Masuk & Absen Pulang */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={onClockIn}
              disabled={!canClockIn}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#6D28D9] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#4C1D95] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              <LogIn className="h-4 w-4" />
              <span>Absen Masuk</span>
            </button>

            <button
              type="button"
              onClick={onClockOut}
              disabled={!canClockOut}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#6D28D9] bg-white px-5 py-3 text-sm font-semibold text-[#6D28D9] transition-colors hover:bg-[#EDE9FE]/60 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
            >
              <LogOutIcon className="h-4 w-4" />
              <span>Absen Pulang</span>
            </button>
          </div>

          {/* Guidance / Status Feedback */}
          <div className="mt-4 rounded-xl bg-[#F9FAFB] px-4 py-3 text-xs leading-relaxed text-slate-600">
            {!todayRecord && (
              <span>
                Anda belum melakukan absensi hari ini. Tekan tombol <strong>Absen Masuk</strong>{' '}
                untuk mencatat kehadiran Anda sekarang.
              </span>
            )}
            {canClockOut && (
              <span>
                Anda telah tercatat masuk pukul{' '}
                <strong className="font-mono text-[#4C1D95]">{todayRecord?.jamMasuk}</strong>. Tombol{' '}
                <strong>Absen Pulang</strong> siap digunakan saat jam kerja selesai.
              </span>
            )}
            {isCompletedToday && (
              <span className="font-medium text-emerald-700">
                Absensi hari ini sudah lengkap (Masuk {todayRecord?.jamMasuk} · Pulang{' '}
                {todayRecord?.jamPulang}). Catatan absensi tidak dapat diubah oleh akun guru.
              </span>
            )}
            {todayRecord && todayRecord.status !== 'Hadir' && (
              <span>
                Status Anda hari ini tercatat sebagai <strong>{todayRecord.status}</strong>
                {todayRecord.keterangan ? ` (${todayRecord.keterangan})` : ''}. Hubungi Tata Usaha
                apabila terdapat kesalahan pencatatan.
              </span>
            )}
          </div>
        </div>

        {/* Personal Attendance Summary Counts */}
        <div className="rounded-xl border border-[#A78BFA]/40 bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Ringkasan Kehadiran Pribadi</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Akumulasi seluruh catatan absensi Anda ({summary.total} hari tercatat)
              </p>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EDE9FE] text-[#6D28D9]">
              <UserCheck className="h-4 w-4" />
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3.5">
            <div className="rounded-xl border border-[#A78BFA]/35 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Hadir</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                {summary.hadir}
              </p>
            </div>

            <div className="rounded-xl border border-[#A78BFA]/35 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Izin</span>
                <FileText className="h-4 w-4 text-sky-600" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-sky-700 tabular-nums">
                {summary.izin}
              </p>
            </div>

            <div className="rounded-xl border border-[#A78BFA]/35 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Sakit</span>
                <HeartPulse className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-amber-700 tabular-nums">
                {summary.sakit}
              </p>
            </div>

            <div className="rounded-xl border border-[#A78BFA]/35 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Alfa</span>
                <XCircle className="h-4 w-4 text-red-600" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-red-700 tabular-nums">
                {summary.alfa}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Personal Recent Attendance Table */}
      <div className="rounded-xl border border-[#A78BFA]/35 bg-white">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-bold text-slate-900">Riwayat Absensi Terbaru Saya</h3>
            <p className="text-xs text-slate-500">
              Menampilkan maksimal 5 catatan kehadiran terakhir Anda
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('attendance-history')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9] hover:text-[#4C1D95] hover:underline whitespace-nowrap"
          >
            <span>Lihat Semua Riwayat Saya</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentRecords.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-semibold text-slate-800">Belum ada riwayat absensi.</p>
            <p className="mt-1 text-xs text-slate-500">
              Tekan tombol Absen Masuk untuk mulai mencatat kehadiran Anda.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F9FAFB] text-xs font-semibold text-slate-600">
                  <th className="px-6 py-3">Tanggal</th>
                  <th className="px-4 py-3">Jam Masuk</th>
                  <th className="px-4 py-3">Jam Pulang</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-6 py-3">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentRecords.map((rec) => (
                  <tr key={rec.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-medium text-slate-900 whitespace-nowrap">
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
                    <td className="max-w-md px-6 py-3.5 text-slate-600">
                      {rec.keterangan || '—'}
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
