import React, { useMemo, useState } from 'react';
import { Calendar, Filter, Pencil, Search, Trash2, X } from 'lucide-react';
import { AttendanceRecord, AttendanceStatus, Teacher, UserRole } from '../types';
import { formatFullDateID, formatShortDateID, formatTime24, isValidTime24 } from '../utils/dateFormat';
import { ConfirmModal } from './ConfirmModal';
import { StatusBadge } from './StatusBadge';

interface AttendanceHistoryPageProps {
  teachers: Teacher[];
  records: AttendanceRecord[];
  role: UserRole;
  currentGuruId?: string;
  onUpdateAttendance: (updated: AttendanceRecord) => void;
  onDeleteAttendance: (recordId: string) => void;
}

const STATUS_FILTERS: Array<'Semua' | AttendanceStatus> = [
  'Semua',
  'Hadir',
  'Izin',
  'Sakit',
  'Alfa',
];

const STATUS_EDIT_OPTIONS: AttendanceStatus[] = ['Hadir', 'Izin', 'Sakit', 'Alfa'];

export const AttendanceHistoryPage: React.FC<AttendanceHistoryPageProps> = ({
  teachers,
  records,
  role,
  currentGuruId,
  onUpdateAttendance,
  onDeleteAttendance,
}) => {
  const isAdmin = role === 'admin';
  const isGuru = role === 'guru';
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | AttendanceStatus>('Semua');

  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [editTanggal, setEditTanggal] = useState('');
  const [editStatus, setEditStatus] = useState<AttendanceStatus>('Hadir');
  const [editJamMasuk, setEditJamMasuk] = useState('');
  const [editJamPulang, setEditJamPulang] = useState('');
  const [editKeterangan, setEditKeterangan] = useState('');
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});

  const [deleteTarget, setDeleteTarget] = useState<AttendanceRecord | null>(null);

  const teacherMap = useMemo(() => {
    const map = new Map<string, Teacher>();
    teachers.forEach((t) => map.set(t.id, t));
    return map;
  }, [teachers]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records
      .filter((rec) => {
        if (isGuru) {
          if (!currentGuruId || rec.guruId !== currentGuruId) return false;
        }
        const teacher = teacherMap.get(rec.guruId);
        if (!teacher) return false;
        if (!isGuru && q && !teacher.nama.toLowerCase().includes(q)) return false;
        if (dateFilter && rec.tanggal !== dateFilter) return false;
        if (statusFilter !== 'Semua' && rec.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (b.tanggal !== a.tanggal) return b.tanggal.localeCompare(a.tanggal);
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [records, teacherMap, isGuru, currentGuruId, searchQuery, dateFilter, statusFilter]);

  const openEditModal = (rec: AttendanceRecord) => {
    if (!isAdmin) return;
    setEditingRecord(rec);
    setEditTanggal(rec.tanggal);
    setEditStatus(rec.status);
    setEditJamMasuk(rec.jamMasuk);
    setEditJamPulang(rec.jamPulang);
    setEditKeterangan(rec.keterangan);
    setEditErrors({});
  };

  const closeEditModal = () => {
    setEditingRecord(null);
    setEditErrors({});
  };

  const handleEditStatusChange = (nextStatus: AttendanceStatus) => {
    setEditStatus(nextStatus);
    if (nextStatus !== 'Hadir') {
      setEditJamMasuk('');
      setEditJamPulang('');
    }
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord || !isAdmin) return;

    const errs: Record<string, string> = {};
    if (!editTanggal) {
      errs.tanggal = 'Tanggal wajib diisi.';
    } else {
      const conflict = records.find(
        (r) =>
          r.id !== editingRecord.id &&
          r.guruId === editingRecord.guruId &&
          r.tanggal === editTanggal
      );
      if (conflict) {
        errs.tanggal = 'Sudah terdapat absensi lain untuk guru ini pada tanggal tersebut.';
      }
    }

    const cleanMasuk = editJamMasuk.trim();
    const cleanPulang = editJamPulang.trim();

    if (editStatus === 'Hadir') {
      if (!cleanMasuk) {
        errs.jamMasuk = 'Jam masuk wajib diisi untuk status Hadir.';
      } else if (!isValidTime24(cleanMasuk)) {
        errs.jamMasuk = 'Gunakan format 24 jam HH:mm yang valid.';
      }
      if (cleanPulang && !isValidTime24(cleanPulang)) {
        errs.jamPulang = 'Gunakan format 24 jam HH:mm yang valid.';
      }
    } else {
      if (cleanMasuk && !isValidTime24(cleanMasuk)) {
        errs.jamMasuk = 'Gunakan format 24 jam HH:mm yang valid.';
      }
      if (cleanPulang && !isValidTime24(cleanPulang)) {
        errs.jamPulang = 'Gunakan format 24 jam HH:mm yang valid.';
      }
    }

    if (
      cleanMasuk &&
      cleanPulang &&
      isValidTime24(cleanMasuk) &&
      isValidTime24(cleanPulang) &&
      cleanPulang < cleanMasuk
    ) {
      errs.jamPulang = 'Jam pulang tidak boleh lebih awal dari jam masuk.';
    }

    setEditErrors(errs);
    if (Object.keys(errs).length > 0) return;

    onUpdateAttendance({
      ...editingRecord,
      tanggal: editTanggal,
      status: editStatus,
      jamMasuk: cleanMasuk,
      jamPulang: cleanPulang,
      keterangan: editKeterangan.trim(),
      updatedAt: new Date().toISOString(),
    });
    closeEditModal();
  };

  const resetFilters = () => {
    setSearchQuery('');
    setDateFilter('');
    setStatusFilter('Semua');
  };

  const hasActiveFilters = Boolean(searchQuery || dateFilter || statusFilter !== 'Semua');

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <div className="rounded-xl border border-[#A78BFA]/35 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isGuru ? 'Riwayat Absensi Pribadi' : 'Riwayat Absensi Guru'}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              {isGuru
                ? `Menampilkan ${filteredRecords.length} catatan kehadiran Anda`
                : `Menampilkan ${filteredRecords.length} catatan kehadiran ${
                    !isAdmin ? '· Mode pantau Kepala Sekolah' : ''
                  }`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search by Teacher Name (Admin & Kepala Sekolah only) */}
            {!isGuru && (
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6D28D9]/70" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama guru..."
                  aria-label="Cari riwayat berdasarkan nama guru"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3.5 pl-9 text-sm text-slate-900 transition-colors placeholder:text-slate-400 focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none sm:w-56"
                />
              </div>
            )}

            {/* Filter by Date */}
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-[#6D28D9]/20">
              <Calendar className="h-4 w-4 text-[#6D28D9]" />
              <input
                type="date"
                aria-label="Filter berdasarkan tanggal"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="font-mono text-xs text-slate-800 focus:outline-none sm:text-sm"
              />
            </div>

            {/* Filter by Status */}
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-[#6D28D9]/20">
              <Filter className="h-4 w-4 text-[#6D28D9]" />
              <select
                aria-label="Filter berdasarkan status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'Semua' | AttendanceStatus)}
                className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none sm:text-sm"
              >
                {STATUS_FILTERS.map((st) => (
                  <option key={st} value={st}>
                    {st === 'Semua' ? 'Semua Status' : st}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-[#A78BFA]/45 bg-[#EDE9FE]/50 px-3 py-2 text-xs font-semibold text-[#4C1D95] transition-colors hover:bg-[#EDE9FE]"
              >
                Reset Filter
              </button>
            )}
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="overflow-hidden rounded-xl border border-[#A78BFA]/35 bg-white">
        {filteredRecords.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-slate-800">
              Tidak ada data riwayat absensi yang sesuai.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Ubah kriteria pencarian, filter tanggal, atau filter status kehadiran.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F9FAFB] text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3.5">Nama Guru</th>
                  <th className="px-4 py-3.5">Tanggal</th>
                  <th className="px-4 py-3.5">Jam Masuk</th>
                  <th className="px-4 py-3.5">Jam Pulang</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Keterangan</th>
                  {isAdmin && <th className="px-5 py-3.5 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((rec) => {
                  const teacher = teacherMap.get(rec.guruId);
                  if (!teacher) return null;

                  return (
                    <tr key={rec.id} className="transition-colors hover:bg-[#F9FAFB]">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900 whitespace-nowrap">
                          {teacher.nama}
                        </p>
                        <p className="font-mono text-xs text-slate-500 tabular-nums">
                          {teacher.nip}
                        </p>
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
                      <td className="max-w-xs px-4 py-3.5 text-slate-600">
                        <span className="line-clamp-2">{rec.keterangan || '—'}</span>
                      </td>
                      {isAdmin && (
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(rec)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#A78BFA] hover:bg-[#EDE9FE]/50 hover:text-[#4C1D95]"
                            >
                              <Pencil className="h-3.5 w-3.5 text-[#6D28D9]" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(rec)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Attendance Modal (Admin Only) */}
      {editingRecord && isAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-attendance-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#A78BFA]/40 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 id="edit-attendance-title" className="text-base font-bold text-slate-900">
                  Edit Catatan Absensi
                </h3>
                <p className="mt-0.5 text-xs font-medium text-[#6D28D9]">
                  {teacherMap.get(editingRecord.guruId)?.nama}
                </p>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                aria-label="Tutup modal edit absensi"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-[#EDE9FE]/60 hover:text-[#4C1D95]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-5 space-y-4" noValidate>
              <div>
                <label htmlFor="edit-tanggal" className="block text-xs font-semibold text-slate-700">
                  Tanggal
                </label>
                <input
                  id="edit-tanggal"
                  type="date"
                  value={editTanggal}
                  onChange={(e) => setEditTanggal(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-sm text-slate-900 transition-colors focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
                />
                {editErrors.tanggal && (
                  <p className="mt-1 text-xs text-red-600">{editErrors.tanggal}</p>
                )}
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700">Status Kehadiran</span>
                <div className="mt-1.5 grid grid-cols-4 gap-2">
                  {STATUS_EDIT_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleEditStatusChange(opt)}
                      className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors ${
                        editStatus === opt
                          ? 'border-[#6D28D9] bg-[#6D28D9] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-[#A78BFA]/60 hover:bg-[#EDE9FE]/40 hover:text-[#4C1D95]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="edit-masuk" className="block text-xs font-semibold text-slate-700">
                    Jam Masuk (24 Jam)
                  </label>
                  <input
                    id="edit-masuk"
                    type="text"
                    maxLength={5}
                    value={editJamMasuk}
                    onChange={(e) => setEditJamMasuk(e.target.value)}
                    placeholder={editStatus === 'Hadir' ? '07:00' : 'Kosongkan'}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-sm text-slate-900 transition-colors focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
                  />
                  {editErrors.jamMasuk && (
                    <p className="mt-1 text-xs text-red-600">{editErrors.jamMasuk}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="edit-pulang"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Jam Pulang (24 Jam)
                  </label>
                  <input
                    id="edit-pulang"
                    type="text"
                    maxLength={5}
                    value={editJamPulang}
                    onChange={(e) => setEditJamPulang(e.target.value)}
                    placeholder={editStatus === 'Hadir' ? '14:30' : 'Kosongkan'}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-sm text-slate-900 transition-colors focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
                  />
                  {editErrors.jamPulang && (
                    <p className="mt-1 text-xs text-red-600">{editErrors.jamPulang}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-keterangan"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Keterangan
                </label>
                <textarea
                  id="edit-keterangan"
                  rows={2}
                  value={editKeterangan}
                  onChange={(e) => setEditKeterangan(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 transition-colors focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-[#F9FAFB]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#6D28D9] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4C1D95]"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Hapus Riwayat Absensi?"
        description={
          deleteTarget
            ? `Anda akan menghapus catatan absensi ${
                teacherMap.get(deleteTarget.guruId)?.nama ?? 'guru'
              } pada ${formatFullDateID(deleteTarget.tanggal)}.`
            : ''
        }
        confirmLabel="Ya, Hapus Absensi"
        onConfirm={() => {
          if (deleteTarget && isAdmin) {
            onDeleteAttendance(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
