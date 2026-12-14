import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, UserPlus, X } from 'lucide-react';
import { AttendanceRecord, Teacher, UserRole } from '../types';
import { ConfirmModal } from './ConfirmModal';

interface TeachersPageProps {
  teachers: Teacher[];
  records: AttendanceRecord[];
  role: UserRole;
  onAddTeacher: (teacher: Omit<Teacher, 'id'>) => void;
  onUpdateTeacher: (teacher: Teacher) => void;
  onDeleteTeacher: (teacherId: string) => void;
}

interface FormErrors {
  nama?: string;
  nip?: string;
  jabatan?: string;
  mataPelajaran?: string;
  noTelepon?: string;
}

const EMPTY_FORM: Omit<Teacher, 'id'> = {
  nama: '',
  nip: '',
  jabatan: '',
  mataPelajaran: '',
  noTelepon: '',
};

export const TeachersPage: React.FC<TeachersPageProps> = ({
  teachers,
  records,
  role,
  onAddTeacher,
  onUpdateTeacher,
  onDeleteTeacher,
}) => {
  const isAdmin = role === 'admin';
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [formData, setFormData] = useState<Omit<Teacher, 'id'>>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [deleteTarget, setDeleteTarget] = useState<Teacher | null>(null);

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter((t) => t.nama.toLowerCase().includes(q));
  }, [teachers, searchQuery]);

  const openAddModal = () => {
    if (!isAdmin) return;
    setEditingTeacher(null);
    setFormData(EMPTY_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (teacher: Teacher) => {
    if (!isAdmin) return;
    setEditingTeacher(teacher);
    setFormData({
      nama: teacher.nama,
      nip: teacher.nip,
      jabatan: teacher.jabatan,
      mataPelajaran: teacher.mataPelajaran,
      noTelepon: teacher.noTelepon,
    });
    setErrors({});
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingTeacher(null);
    setErrors({});
  };

  const validateForm = (): boolean => {
    const nextErrors: FormErrors = {};
    const nama = formData.nama.trim();
    const nip = formData.nip.trim();
    const jabatan = formData.jabatan.trim();
    const mapel = formData.mataPelajaran.trim();
    const telp = formData.noTelepon.trim();

    if (!nama || nama.length < 3) {
      nextErrors.nama = 'Nama guru wajib diisi minimal 3 karakter.';
    }

    if (!nip) {
      nextErrors.nip = 'NIP wajib diisi.';
    } else if (!/^\d{8,18}$/.test(nip)) {
      nextErrors.nip = 'NIP harus berupa 8 hingga 18 digit angka.';
    } else {
      const duplicate = teachers.find(
        (t) => t.nip === nip && t.id !== editingTeacher?.id
      );
      if (duplicate) {
        nextErrors.nip = `NIP sudah terdaftar atas nama ${duplicate.nama}.`;
      }
    }

    if (!jabatan) {
      nextErrors.jabatan = 'Jabatan wajib diisi.';
    }

    if (!mapel) {
      nextErrors.mataPelajaran = 'Mata pelajaran wajib diisi.';
    }

    if (!telp) {
      nextErrors.noTelepon = 'Nomor telepon wajib diisi.';
    } else if (!/^(\+62|62|0)\d{8,13}$/.test(telp.replace(/[\s-]/g, ''))) {
      nextErrors.noTelepon = 'Nomor telepon tidak valid (contoh: 081234567890).';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    if (!validateForm()) return;

    const cleanedData: Omit<Teacher, 'id'> = {
      nama: formData.nama.trim(),
      nip: formData.nip.trim(),
      jabatan: formData.jabatan.trim(),
      mataPelajaran: formData.mataPelajaran.trim(),
      noTelepon: formData.noTelepon.replace(/[\s-]/g, '').trim(),
    };

    if (editingTeacher) {
      onUpdateTeacher({ id: editingTeacher.id, ...cleanedData });
    } else {
      onAddTeacher(cleanedData);
    }
    closeModal();
  };

  const deleteAttendanceCount = useMemo(() => {
    if (!deleteTarget) return 0;
    return records.filter((r) => r.guruId === deleteTarget.id).length;
  }, [deleteTarget, records]);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#A78BFA]/35 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Daftar Tenaga Pendidik</h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Total {teachers.length} guru terdaftar ·{' '}
            {isAdmin ? 'Admin dapat menambah, mengubah, dan menghapus data' : 'Mode lihat untuk Kepala Sekolah'}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6D28D9]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama guru..."
              aria-label="Cari berdasarkan nama guru"
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3.5 pl-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none sm:w-64"
            />
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4C1D95] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Guru</span>
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#A78BFA]/35 bg-white">
        {filteredTeachers.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-slate-800">
              {teachers.length === 0
                ? 'Belum ada data guru tersimpan.'
                : `Tidak ditemukan guru dengan nama "${searchQuery}".`}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {teachers.length === 0 && isAdmin
                ? 'Klik tombol "Tambah Guru" untuk menambahkan data tenaga pendidik pertama.'
                : 'Coba ubah kata kunci pencarian Anda.'}
            </p>
            {teachers.length === 0 && isAdmin && (
              <button
                type="button"
                onClick={openAddModal}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4C1D95]"
              >
                <UserPlus className="h-4 w-4" />
                <span>Tambah Guru Pertama</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F9FAFB] text-xs font-semibold text-slate-600">
                  <th className="w-16 px-5 py-3.5 text-center">No</th>
                  <th className="px-4 py-3.5">Nama Guru</th>
                  <th className="px-4 py-3.5">NIP</th>
                  <th className="px-4 py-3.5">Jabatan</th>
                  <th className="px-4 py-3.5">Mata Pelajaran</th>
                  <th className="px-4 py-3.5">Nomor Telepon</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTeachers.map((teacher, index) => (
                  <tr key={teacher.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 text-center font-mono text-xs text-slate-500 tabular-nums">
                      {index + 1}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                      {teacher.nama}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {teacher.nip}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                      {teacher.jabatan}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                      {teacher.mataPelajaran}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {teacher.noTelepon}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {isAdmin ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(teacher)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#A78BFA] hover:bg-[#EDE9FE]/50 hover:text-[#4C1D95]"
                          >
                            <Pencil className="h-3.5 w-3.5 text-[#6D28D9]" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(teacher)}
                            className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Hanya Lihat</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Teacher Modal */}
      {modalOpen && isAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="teacher-modal-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 id="teacher-modal-title" className="text-base font-bold text-slate-900">
                {editingTeacher ? 'Edit Data Guru' : 'Tambah Data Guru Baru'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Tutup formulir guru"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              <div>
                <label htmlFor="guru-nama" className="block text-xs font-semibold text-slate-700">
                  Nama Lengkap Guru <span className="text-red-600">*</span>
                </label>
                <input
                  id="guru-nama"
                  type="text"
                  value={formData.nama}
                  onChange={(e) => setFormData((prev) => ({ ...prev, nama: e.target.value }))}
                  placeholder="Contoh: Siti Rahmawati, S.Pd."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
                />
                {errors.nama && <p className="mt-1 text-xs text-red-600">{errors.nama}</p>}
              </div>

              <div>
                <label htmlFor="guru-nip" className="block text-xs font-semibold text-slate-700">
                  NIP (Nomor Induk Pegawai) <span className="text-red-600">*</span>
                </label>
                <input
                  id="guru-nip"
                  type="text"
                  inputMode="numeric"
                  value={formData.nip}
                  onChange={(e) => setFormData((prev) => ({ ...prev, nip: e.target.value }))}
                  placeholder="Contoh: 198409122009022007"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
                />
                {errors.nip && <p className="mt-1 text-xs text-red-600">{errors.nip}</p>}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="guru-jabatan"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Jabatan <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="guru-jabatan"
                    type="text"
                    value={formData.jabatan}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, jabatan: e.target.value }))
                    }
                    placeholder="Contoh: Guru Mata Pelajaran"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
                  />
                  {errors.jabatan && <p className="mt-1 text-xs text-red-600">{errors.jabatan}</p>}
                </div>

                <div>
                  <label
                    htmlFor="guru-mapel"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Mata Pelajaran <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="guru-mapel"
                    type="text"
                    value={formData.mataPelajaran}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, mataPelajaran: e.target.value }))
                    }
                    placeholder="Contoh: Bahasa Indonesia"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
                  />
                  {errors.mataPelajaran && (
                    <p className="mt-1 text-xs text-red-600">{errors.mataPelajaran}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="guru-telp" className="block text-xs font-semibold text-slate-700">
                  Nomor Telepon <span className="text-red-600">*</span>
                </label>
                <input
                  id="guru-telp"
                  type="tel"
                  value={formData.noTelepon}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, noTelepon: e.target.value }))
                  }
                  placeholder="Contoh: 081234567890"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
                />
                {errors.noTelepon && (
                  <p className="mt-1 text-xs text-red-600">{errors.noTelepon}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#6D28D9] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4C1D95]"
                >
                  {editingTeacher ? 'Simpan Perubahan' : 'Simpan Data Guru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Hapus Data Guru?"
        description={
          deleteTarget
            ? `Anda akan menghapus data "${deleteTarget.nama}" (NIP ${deleteTarget.nip}).${
                deleteAttendanceCount > 0
                  ? ` Sebanyak ${deleteAttendanceCount} riwayat absensi terkait juga akan ikut dihapus agar data tetap konsisten.`
                  : ''
              }`
            : ''
        }
        confirmLabel="Ya, Hapus Guru"
        onConfirm={() => {
          if (deleteTarget && isAdmin) {
            onDeleteTeacher(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
