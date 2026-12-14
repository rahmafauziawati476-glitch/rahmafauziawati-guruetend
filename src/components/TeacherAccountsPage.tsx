import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { Teacher, TeacherAccount } from '../types';
import { ConfirmModal } from './ConfirmModal';

interface TeacherAccountsPageProps {
  teachers: Teacher[];
  accounts: TeacherAccount[];
  onCreateAccount: (input: Omit<TeacherAccount, 'id' | 'createdAt'>) => void;
  onUpdateAccount: (updated: TeacherAccount) => void;
  onToggleAccountStatus: (accountId: string) => void;
  onDeleteAccount: (accountId: string) => void;
}

const RESERVED_USERNAMES = ['admin', 'kepala'];

export const TeacherAccountsPage: React.FC<TeacherAccountsPageProps> = ({
  teachers,
  accounts,
  onCreateAccount,
  onUpdateAccount,
  onToggleAccountStatus,
  onDeleteAccount,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<TeacherAccount | null>(null);
  const [formGuruId, setFormGuruId] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formShowPassword, setFormShowPassword] = useState(false);
  const [formIsActive, setFormIsActive] = useState(true);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [toggleTarget, setToggleTarget] = useState<TeacherAccount | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TeacherAccount | null>(null);

  const teacherMap = useMemo(() => {
    const map = new Map<string, Teacher>();
    teachers.forEach((t) => map.set(t.id, t));
    return map;
  }, [teachers]);

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accounts.filter((acc) => {
      const teacher = teacherMap.get(acc.guruId);
      if (!teacher) return false;
      if (statusFilter === 'active' && !acc.isActive) return false;
      if (statusFilter === 'inactive' && acc.isActive) return false;
      if (
        q &&
        !teacher.nama.toLowerCase().includes(q) &&
        !acc.username.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [accounts, teacherMap, searchQuery, statusFilter]);

  const teachersWithoutAccount = useMemo(() => {
    const usedIds = new Set(accounts.map((a) => a.guruId));
    return teachers.filter((t) => !usedIds.has(t.id));
  }, [teachers, accounts]);

  const openCreateModal = () => {
    setEditingAccount(null);
    setFormGuruId(teachersWithoutAccount[0]?.id || teachers[0]?.id || '');
    setFormUsername('');
    setFormPassword('');
    setFormShowPassword(false);
    setFormIsActive(true);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (account: TeacherAccount) => {
    setEditingAccount(account);
    setFormGuruId(account.guruId);
    setFormUsername(account.username);
    setFormPassword(account.password);
    setFormShowPassword(false);
    setFormIsActive(account.isActive);
    setFormErrors({});
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingAccount(null);
    setFormErrors({});
  };

  const validateForm = (): boolean => {
    const errs: Record<string, string> = {};
    const cleanUser = formUsername.trim().toLowerCase();
    const cleanPass = formPassword;

    if (!formGuruId) {
      errs.guruId = 'Silakan pilih data guru yang akan dihubungkan.';
    } else {
      const guruAlreadyLinked = accounts.find(
        (a) => a.guruId === formGuruId && a.id !== editingAccount?.id
      );
      if (guruAlreadyLinked) {
        errs.guruId = `Guru ini sudah terhubung dengan akun "${guruAlreadyLinked.username}".`;
      }
    }

    if (!cleanUser) {
      errs.username = 'Username wajib diisi.';
    } else if (!/^[a-z0-9._-]{4,24}$/.test(cleanUser)) {
      errs.username =
        'Username harus 4–24 karakter (huruf kecil, angka, titik, garis bawah, atau tanda hubung).';
    } else if (RESERVED_USERNAMES.includes(cleanUser)) {
      errs.username = 'Username tersebut sudah digunakan oleh akun sistem.';
    } else {
      const duplicateUser = accounts.find(
        (a) => a.username.toLowerCase() === cleanUser && a.id !== editingAccount?.id
      );
      if (duplicateUser) {
        errs.username = 'Username sudah digunakan oleh akun guru lain.';
      }
    }

    if (!cleanPass || cleanPass.length < 6) {
      errs.password = 'Password wajib diisi minimal 6 karakter.';
    }

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const cleanUser = formUsername.trim().toLowerCase();
    if (editingAccount) {
      onUpdateAccount({
        ...editingAccount,
        guruId: formGuruId,
        username: cleanUser,
        password: formPassword,
        isActive: formIsActive,
      });
    } else {
      onCreateAccount({
        guruId: formGuruId,
        username: cleanUser,
        password: formPassword,
        isActive: formIsActive,
      });
    }
    closeModal();
  };

  const toggleRevealPassword = (accountId: string) => {
    setRevealedIds((prev) => ({ ...prev, [accountId]: !prev[accountId] }));
  };

  const activeCount = accounts.filter((a) => a.isActive).length;
  const inactiveCount = accounts.length - activeCount;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="rounded-xl border border-[#A78BFA]/35 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Pengelolaan Akun Login Guru</h2>
            <p className="mt-0.5 text-sm text-slate-600">
              {accounts.length} akun terdaftar · {activeCount} aktif · {inactiveCount} nonaktif
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6D28D9]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama guru atau username..."
                aria-label="Cari akun guru"
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none sm:w-64"
              />
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-[#EDE9FE]/60 p-1">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'active', label: 'Aktif' },
                  { id: 'inactive', label: 'Nonaktif' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    statusFilter === tab.id
                      ? 'bg-[#6D28D9] text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#4C1D95]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={openCreateModal}
              disabled={teachers.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4C1D95] disabled:cursor-not-allowed disabled:bg-slate-300 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Buat Akun Guru</span>
            </button>
          </div>
        </div>
      </div>

      {/* Accounts Table */}
      <div className="overflow-hidden rounded-xl border border-[#A78BFA]/35 bg-white">
        {filteredAccounts.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-slate-800">
              {accounts.length === 0
                ? 'Belum ada akun login guru yang dibuat.'
                : 'Tidak ada akun guru yang sesuai dengan filter.'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {accounts.length === 0
                ? 'Klik "Buat Akun Guru" untuk menghubungkan data guru dengan username dan password.'
                : 'Coba ubah kata kunci pencarian atau filter status akun.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F9FAFB] text-xs font-semibold text-slate-600">
                  <th className="w-14 px-5 py-3.5 text-center">No</th>
                  <th className="px-4 py-3.5">Guru Terhubung</th>
                  <th className="px-4 py-3.5">Mata Pelajaran</th>
                  <th className="px-4 py-3.5">Username</th>
                  <th className="px-4 py-3.5">Password</th>
                  <th className="px-4 py-3.5">Status Akun</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAccounts.map((acc, idx) => {
                  const teacher = teacherMap.get(acc.guruId);
                  if (!teacher) return null;
                  const isRevealed = Boolean(revealedIds[acc.id]);

                  return (
                    <tr key={acc.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 text-center font-mono text-xs text-slate-500 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900 whitespace-nowrap">
                          {teacher.nama}
                        </p>
                        <p className="font-mono text-xs text-slate-500 tabular-nums">
                          {teacher.nip}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                        {teacher.mataPelajaran}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#6D28D9] whitespace-nowrap">
                        {acc.username}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2 font-mono text-xs text-slate-700">
                          <span>{isRevealed ? acc.password : '••••••••'}</span>
                          <button
                            type="button"
                            onClick={() => toggleRevealPassword(acc.id)}
                            aria-label={
                              isRevealed ? 'Sembunyikan password' : 'Tampilkan password'
                            }
                            className="rounded p-1 text-slate-400 transition-colors hover:bg-[#EDE9FE] hover:text-[#6D28D9]"
                          >
                            {isRevealed ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {acc.isActive ? (
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Aktif</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Nonaktif</span>
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(acc)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#A78BFA] hover:bg-[#EDE9FE]/50 hover:text-[#4C1D95]"
                          >
                            <Pencil className="h-3.5 w-3.5 text-[#6D28D9]" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setToggleTarget(acc)}
                            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                              acc.isActive
                                ? 'border-amber-200 bg-white text-amber-700 hover:bg-amber-50'
                                : 'border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            <Power className="h-3.5 w-3.5" />
                            <span>{acc.isActive ? 'Nonaktifkan' : 'Aktifkan'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(acc)}
                            className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Account Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-modal-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EDE9FE] text-[#6D28D9]">
                  <KeyRound className="h-4 w-4" />
                </div>
                <h3 id="account-modal-title" className="text-base font-bold text-slate-900">
                  {editingAccount ? 'Edit Akun Guru' : 'Buat Akun Guru Baru'}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Tutup modal akun guru"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-[#EDE9FE] hover:text-[#6D28D9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              <div>
                <label htmlFor="acc-guru" className="block text-xs font-semibold text-slate-700">
                  Hubungkan dengan Data Guru <span className="text-red-600">*</span>
                </label>
                <select
                  id="acc-guru"
                  value={formGuruId}
                  onChange={(e) => setFormGuruId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
                >
                  {teachers.map((t) => {
                    const alreadyHasAcc = accounts.some(
                      (a) => a.guruId === t.id && a.id !== editingAccount?.id
                    );
                    return (
                      <option key={t.id} value={t.id}>
                        {t.nama} — {t.mataPelajaran}
                        {alreadyHasAcc ? ' (Sudah memiliki akun)' : ''}
                      </option>
                    );
                  })}
                </select>
                {formErrors.guruId && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.guruId}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="acc-username"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Username Login <span className="text-red-600">*</span>
                </label>
                <input
                  id="acc-username"
                  type="text"
                  value={formUsername}
                  onChange={(e) => setFormUsername(e.target.value)}
                  placeholder="Contoh: guru03 atau siti.rahmawati"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
                />
                {formErrors.username && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.username}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="acc-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password <span className="text-red-600">*</span>
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="acc-password"
                    type={formShowPassword ? 'text' : 'password'}
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full rounded-xl border border-slate-300 py-2 pr-10 pl-3.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setFormShowPassword((prev) => !prev)}
                    aria-label={formShowPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-[#EDE9FE] hover:text-[#6D28D9]"
                  >
                    {formShowPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {formErrors.password && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.password}</p>
                )}
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700">Status Akun</span>
                <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setFormIsActive(true)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      formIsActive
                        ? 'border-[#6D28D9] bg-[#6D28D9] text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Aktif (Bisa Login)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormIsActive(false)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      !formIsActive
                        ? 'border-slate-700 bg-slate-700 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Nonaktif (Diblokir)
                  </button>
                </div>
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
                  {editingAccount ? 'Simpan Perubahan' : 'Simpan Akun Guru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toggle Active/Inactive Confirmation */}
      <ConfirmModal
        isOpen={Boolean(toggleTarget)}
        title={toggleTarget?.isActive ? 'Nonaktifkan Akun Guru?' : 'Aktifkan Akun Guru?'}
        description={
          toggleTarget
            ? toggleTarget.isActive
              ? `Akun "${toggleTarget.username}" (${
                  teacherMap.get(toggleTarget.guruId)?.nama ?? ''
                }) tidak akan bisa login ke sistem sampai diaktifkan kembali.`
              : `Akun "${toggleTarget.username}" (${
                  teacherMap.get(toggleTarget.guruId)?.nama ?? ''
                }) akan diaktifkan kembali untuk dapat login.`
            : ''
        }
        confirmLabel={toggleTarget?.isActive ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan'}
        onConfirm={() => {
          if (toggleTarget) {
            onToggleAccountStatus(toggleTarget.id);
          }
          setToggleTarget(null);
        }}
        onCancel={() => setToggleTarget(null)}
      />

      {/* Delete Account Confirmation */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Hapus Akun Guru?"
        description={
          deleteTarget
            ? `Anda akan menghapus akun login "${deleteTarget.username}". Data profil guru dan riwayat absensinya tetap tersimpan.`
            : ''
        }
        confirmLabel="Ya, Hapus Akun"
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteAccount(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
