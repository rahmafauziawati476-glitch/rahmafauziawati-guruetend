import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Save } from 'lucide-react';
import { AttendanceRecord, AttendanceStatus, NavPage, Teacher } from '../types';
import { formatFullDateID, getTodayISO, isValidTime24 } from '../utils/dateFormat';
import { StatusBadge } from './StatusBadge';

interface AttendanceEntryPageProps {
  teachers: Teacher[];
  records: AttendanceRecord[];
  preselectedTeacherId?: string;
  preselectedDate?: string;
  onSaveAttendance: (entry: Omit<AttendanceRecord, 'id' | 'updatedAt'>) => void;
  onNavigate: (page: NavPage) => void;
}

const STATUS_OPTIONS: AttendanceStatus[] = ['Hadir', 'Izin', 'Sakit', 'Alfa'];

export const AttendanceEntryPage: React.FC<AttendanceEntryPageProps> = ({
  teachers,
  records,
  preselectedTeacherId,
  preselectedDate,
  onSaveAttendance,
  onNavigate,
}) => {
  const todayISO = getTodayISO();

  const [guruId, setGuruId] = useState<string>(preselectedTeacherId || teachers[0]?.id || '');
  const [tanggal, setTanggal] = useState<string>(preselectedDate || todayISO);
  const [status, setStatus] = useState<AttendanceStatus>('Hadir');
  const [jamMasuk, setJamMasuk] = useState<string>('07:00');
  const [jamPulang, setJamPulang] = useState<string>('14:30');
  const [keterangan, setKeterangan] = useState<string>('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (preselectedTeacherId) {
      setGuruId(preselectedTeacherId);
    } else if (!guruId && teachers.length > 0) {
      setGuruId(teachers[0].id);
    }
  }, [preselectedTeacherId, teachers, guruId]);

  useEffect(() => {
    if (preselectedDate) {
      setTanggal(preselectedDate);
    }
  }, [preselectedDate]);

  // Clear or restore time defaults when switching status
  const handleStatusChange = (nextStatus: AttendanceStatus) => {
    setStatus(nextStatus);
    setFormErrors((prev) => {
      const copy = { ...prev };
      delete copy.jamMasuk;
      delete copy.jamPulang;
      return copy;
    });
    if (nextStatus !== 'Hadir') {
      setJamMasuk('');
      setJamPulang('');
    } else {
      if (!jamMasuk) setJamMasuk('07:00');
      if (!jamPulang) setJamPulang('14:30');
    }
  };

  // Duplicate check: 1 teacher can only have 1 record per date
  const duplicateRecord = useMemo(() => {
    if (!guruId || !tanggal) return undefined;
    return records.find((r) => r.guruId === guruId && r.tanggal === tanggal);
  }, [records, guruId, tanggal]);

  // Daily checklist for the chosen date
  const dateRecordMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    records
      .filter((r) => r.tanggal === tanggal)
      .forEach((r) => map.set(r.guruId, r));
    return map;
  }, [records, tanggal]);

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};

    if (!guruId) {
      nextErrors.guruId = 'Silakan pilih nama guru terlebih dahulu.';
    }
    if (!tanggal) {
      nextErrors.tanggal = 'Tanggal absensi wajib diisi.';
    }
    if (duplicateRecord) {
      nextErrors.duplicate =
        'Guru ini sudah memiliki catatan absensi pada tanggal yang dipilih. Satu guru hanya diperbolehkan satu catatan per tanggal.';
    }

    const cleanMasuk = jamMasuk.trim();
    const cleanPulang = jamPulang.trim();

    if (status === 'Hadir') {
      if (!cleanMasuk) {
        nextErrors.jamMasuk = 'Jam masuk wajib diisi untuk status Hadir (format 24 jam, contoh 07:00).';
      } else if (!isValidTime24(cleanMasuk)) {
        nextErrors.jamMasuk = 'Gunakan format 24 jam HH:mm yang valid (00:00 - 23:59).';
      }

      if (cleanPulang && !isValidTime24(cleanPulang)) {
        nextErrors.jamPulang = 'Gunakan format 24 jam HH:mm yang valid (00:00 - 23:59).';
      }
    } else {
      if (cleanMasuk && !isValidTime24(cleanMasuk)) {
        nextErrors.jamMasuk = 'Gunakan format 24 jam HH:mm yang valid (00:00 - 23:59).';
      }
      if (cleanPulang && !isValidTime24(cleanPulang)) {
        nextErrors.jamPulang = 'Gunakan format 24 jam HH:mm yang valid (00:00 - 23:59).';
      }
    }

    if (
      cleanMasuk &&
      cleanPulang &&
      isValidTime24(cleanMasuk) &&
      isValidTime24(cleanPulang) &&
      cleanPulang < cleanMasuk
    ) {
      nextErrors.jamPulang = 'Jam pulang tidak boleh lebih awal dari jam masuk.';
    }

    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    onSaveAttendance({
      guruId,
      tanggal,
      jamMasuk: jamMasuk.trim(),
      jamPulang: jamPulang.trim(),
      status,
      keterangan: keterangan.trim(),
    });

    // Reset keterangan & automatically advance selection to next unrecorded teacher on that date
    setKeterangan('');
    setFormErrors({});
    const nextUnrecorded = teachers.find(
      (t) => t.id !== guruId && !dateRecordMap.has(t.id)
    );
    if (nextUnrecorded) {
      setGuruId(nextUnrecorded.id);
    }
  };

  if (teachers.length === 0) {
    return (
      <div className="rounded-xl border border-[#A78BFA]/35 bg-white p-10 text-center">
        <p className="text-base font-bold text-slate-900">Belum Ada Data Guru</p>
        <p className="mt-1.5 text-sm text-slate-600">
          Silakan tambahkan data guru terlebih dahulu sebelum mencatat absensi.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('teachers')}
          className="mt-5 rounded-xl bg-[#6D28D9] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4C1D95]"
        >
          Buka Menu Data Guru
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Attendance Recording Form */}
      <div className="rounded-xl border border-[#A78BFA]/35 bg-white p-6 lg:col-span-7">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-lg font-bold text-slate-900">Pencatatan Absensi Guru</h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Catat kehadiran harian tenaga pendidik menggunakan format waktu 24 jam.
          </p>
        </div>

        {duplicateRecord && (
          <div
            role="alert"
            className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div>
                <p className="font-semibold">Absensi Sudah Tercatat</p>
                <p className="mt-0.5 text-xs text-amber-800">
                  Guru ini sudah tercatat berstatus <strong>{duplicateRecord.status}</strong> pada{' '}
                  {formatFullDateID(tanggal)}. Pencatatan ganda dicegah otomatis.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('attendance-history')}
              className="shrink-0 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
            >
              Ubah di Riwayat
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="absen-guru" className="block text-xs font-semibold text-slate-700">
                Nama Guru <span className="text-red-600">*</span>
              </label>
              <select
                id="absen-guru"
                value={guruId}
                onChange={(e) => setGuruId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nama} — {t.mataPelajaran}
                  </option>
                ))}
              </select>
              {formErrors.guruId && (
                <p className="mt-1 text-xs text-red-600">{formErrors.guruId}</p>
              )}
            </div>

            <div>
              <label htmlFor="absen-tanggal" className="block text-xs font-semibold text-slate-700">
                Tanggal <span className="text-red-600">*</span>
              </label>
              <input
                id="absen-tanggal"
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 transition-colors focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
              />
              <p className="mt-1 text-xs text-slate-500">{formatFullDateID(tanggal)}</p>
              {formErrors.tanggal && (
                <p className="mt-1 text-xs text-red-600">{formErrors.tanggal}</p>
              )}
            </div>
          </div>

          {/* Status Kehadiran */}
          <div>
            <span className="block text-xs font-semibold text-slate-700">
              Status Kehadiran <span className="text-red-600">*</span>
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {STATUS_OPTIONS.map((opt) => {
                const isSelected = status === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleStatusChange(opt)}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${
                      isSelected
                        ? 'border-[#6D28D9] bg-[#6D28D9] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-[#A78BFA]/60 hover:bg-[#EDE9FE]/40 hover:text-[#4C1D95]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Jam Masuk & Jam Pulang (24-Hour) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="absen-masuk"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Jam Masuk (24 Jam) {status === 'Hadir' && <span className="text-red-600">*</span>}
                </label>
                {status !== 'Hadir' && (
                  <span className="text-[11px] text-slate-500">Opsional</span>
                )}
              </div>
              <div className="relative mt-1.5">
                <Clock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6D28D9]/70" />
                <input
                  id="absen-masuk"
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  value={jamMasuk}
                  onChange={(e) => setJamMasuk(e.target.value)}
                  placeholder={status === 'Hadir' ? '07:00' : 'Kosongkan jika tidak hadir'}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3.5 pl-9 font-mono text-sm text-slate-900 transition-colors placeholder:font-sans placeholder:text-slate-400 focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
                />
              </div>
              {formErrors.jamMasuk && (
                <p className="mt-1 text-xs text-red-600">{formErrors.jamMasuk}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="absen-pulang"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Jam Pulang (24 Jam)
                </label>
                <span className="text-[11px] text-slate-500">
                  {status === 'Hadir' ? 'Format HH:mm' : 'Opsional'}
                </span>
              </div>
              <div className="relative mt-1.5">
                <Clock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6D28D9]/70" />
                <input
                  id="absen-pulang"
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  value={jamPulang}
                  onChange={(e) => setJamPulang(e.target.value)}
                  placeholder={status === 'Hadir' ? '14:30' : 'Kosongkan jika tidak hadir'}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3.5 pl-9 font-mono text-sm text-slate-900 transition-colors placeholder:font-sans placeholder:text-slate-400 focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
                />
              </div>
              {formErrors.jamPulang && (
                <p className="mt-1 text-xs text-red-600">{formErrors.jamPulang}</p>
              )}
            </div>
          </div>

          {/* Keterangan */}
          <div>
            <label
              htmlFor="absen-keterangan"
              className="block text-xs font-semibold text-slate-700"
            >
              Keterangan
            </label>
            <textarea
              id="absen-keterangan"
              rows={3}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Contoh: Hadir tepat waktu, tugas dinas luar, atau surat keterangan dokter..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors placeholder:text-slate-400 focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={Boolean(duplicateRecord)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4C1D95] disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Save className="h-4 w-4" />
              <span>Simpan Absensi</span>
            </button>
          </div>
        </form>
      </div>

      {/* Right: Teacher Recording Status Checklist for Selected Date */}
      <div className="rounded-xl border border-[#A78BFA]/35 bg-white p-6 lg:col-span-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Status Tanggal Terpilih</h3>
            <p className="mt-0.5 text-xs text-slate-500">{formatFullDateID(tanggal)}</p>
          </div>
          <span className="font-mono text-xs font-bold text-[#4C1D95] tabular-nums">
            {dateRecordMap.size} / {teachers.length}
          </span>
        </div>

        <ul className="mt-4 max-h-[440px] divide-y divide-slate-100 overflow-y-auto">
          {teachers.map((teacher) => {
            const rec = dateRecordMap.get(teacher.id);
            const isActiveSelection = teacher.id === guruId;
            return (
              <li
                key={teacher.id}
                className={`flex items-center justify-between gap-3 py-3 transition-colors ${
                  isActiveSelection ? 'bg-[#EDE9FE]/55 px-2.5 -mx-2.5 rounded-xl' : ''
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{teacher.nama}</p>
                  <p className="truncate text-xs text-slate-500">{teacher.mataPelajaran}</p>
                </div>

                {rec ? (
                  <StatusBadge status={rec.status} />
                ) : (
                  <button
                    type="button"
                    onClick={() => setGuruId(teacher.id)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      isActiveSelection
                        ? 'border-[#6D28D9] bg-[#6D28D9] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-[#A78BFA] hover:bg-[#EDE9FE]/40 hover:text-[#4C1D95]'
                    }`}
                  >
                    {isActiveSelection ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Dipilih</span>
                      </>
                    ) : (
                      <span>Pilih</span>
                    )}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};
