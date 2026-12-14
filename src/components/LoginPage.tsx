import React, { useState } from 'react';
import {
  AlertCircle,
  CalendarCheck2,
  Eye,
  EyeOff,
  FileSpreadsheet,
  GraduationCap,
  Lock,
  LogIn,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Teacher, TeacherAccount, UserSession } from '../types';

interface LoginPageProps {
  teachers: Teacher[];
  teacherAccounts: TeacherAccount[];
  onLoginSuccess: (session: UserSession) => void;
}

const DEMO_ACCOUNTS: Array<{
  username: string;
  password: string;
  session: UserSession;
}> = [
  {
    username: 'admin',
    password: 'admin123',
    session: {
      username: 'admin',
      role: 'admin',
      namaLengkap: 'Rina Kusuma, S.E.',
      jabatan: 'Admin / Staf Tata Usaha',
    },
  },
  {
    username: 'kepala',
    password: 'kepala123',
    session: {
      username: 'kepala',
      role: 'kepala_sekolah',
      namaLengkap: 'Dr. Suryanto, M.Pd.',
      jabatan: 'Kepala Sekolah',
    },
  },
];

export const LoginPage: React.FC<LoginPageProps> = ({
  teachers,
  teacherAccounts,
  onLoginSuccess,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password;

    if (!cleanUser || !cleanPass) {
      setErrorMessage('Username dan password wajib diisi.');
      return;
    }

    const matchedStatic = DEMO_ACCOUNTS.find(
      (acc) => acc.username === cleanUser && acc.password === cleanPass
    );

    if (matchedStatic) {
      setErrorMessage('');
      onLoginSuccess(matchedStatic.session);
      return;
    }

    const matchedTeacherAccount = teacherAccounts.find(
      (acc) => acc.username.trim().toLowerCase() === cleanUser && acc.password === cleanPass
    );

    if (!matchedTeacherAccount) {
      setErrorMessage('Username atau password tidak sesuai. Silakan periksa kembali.');
      return;
    }

    if (!matchedTeacherAccount.isActive) {
      setErrorMessage(
        'Akun guru ini sedang dinonaktifkan oleh Admin. Silakan hubungi bagian Tata Usaha.'
      );
      return;
    }

    const linkedTeacher = teachers.find((t) => t.id === matchedTeacherAccount.guruId);
    if (!linkedTeacher) {
      setErrorMessage('Data guru yang terhubung dengan akun ini tidak ditemukan.');
      return;
    }

    setErrorMessage('');
    onLoginSuccess({
      username: matchedTeacherAccount.username,
      role: 'guru',
      namaLengkap: linkedTeacher.nama,
      jabatan: `${linkedTeacher.jabatan} · ${linkedTeacher.mataPelajaran}`,
      guruId: linkedTeacher.id,
    });
  };

  const handleFillDemo = (demoUser: string, demoPass: string) => {
    setUsername(demoUser);
    setPassword(demoPass);
    setErrorMessage('');
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] lg:grid lg:grid-cols-12">
      {/* Left Institutional Brand Panel */}
      <div className="flex flex-col justify-between bg-[#4C1D95] px-8 py-10 text-white lg:col-span-5 lg:px-12 lg:py-14">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white shadow-sm">
              <GraduationCap className="h-6 w-6 text-[#6D28D9]" />
            </div>
            <div>
              <span className="block text-lg font-bold tracking-tight text-white">
                EDUATTEND
              </span>
              <span className="block text-xs text-[#EDE9FE]">
                Sistem Informasi Absensi Guru
              </span>
            </div>
          </div>

          <div className="mt-12 max-w-md lg:mt-20">
            <h1 className="text-3xl leading-tight font-bold tracking-tight text-white text-balance lg:text-4xl">
              Administrasi kehadiran tenaga pendidik yang tertib dan akurat.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#EDE9FE]/90 lg:text-base">
              Dirancang untuk mendukung bagian Tata Usaha, Guru, dan Kepala Sekolah dalam
              pencatatan, pemantauan, serta pelaporan kehadiran pendidik.
            </p>
          </div>

          <div className="mt-10 space-y-4 border-t border-white/15 pt-8">
            <div className="flex items-start gap-3">
              <CalendarCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-[#A78BFA]" />
              <div>
                <p className="text-sm font-semibold text-white">Pencatatan Harian Tervalidasi</p>
                <p className="text-xs text-[#EDE9FE]/80">
                  Mencegah pencatatan ganda per tanggal dengan format waktu 24 jam.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <FileSpreadsheet className="mt-0.5 h-5 w-5 shrink-0 text-[#A78BFA]" />
              <div>
                <p className="text-sm font-semibold text-white">Rekap & Laporan Siap Cetak</p>
                <p className="text-xs text-[#EDE9FE]/80">
                  Rekap harian, mingguan, bulanan, cetak browser, serta ekspor CSV.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#A78BFA]" />
              <div>
                <p className="text-sm font-semibold text-white">Hak Akses Terpisah</p>
                <p className="text-xs text-[#EDE9FE]/80">
                  Portal khusus untuk Tata Usaha, Guru, dan Kepala Sekolah.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-10 text-xs text-[#A78BFA]">
          EDUATTEND · Portal Administrasi Kehadiran Sekolah
        </p>
      </div>

      {/* Right Login Form */}
      <div className="flex items-center justify-center px-6 py-12 lg:col-span-7 lg:px-16">
        <div className="w-full max-w-md rounded-2xl border border-[#A78BFA]/35 bg-white p-8 shadow-sm">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Masuk ke EDUATTEND</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Silakan masuk menggunakan akun Tata Usaha, Guru, atau Kepala Sekolah.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <div>
              <label
                htmlFor="login-username"
                className="block text-sm font-semibold text-slate-800"
              >
                Username
              </label>
              <div className="relative mt-1.5">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6D28D9]" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-slate-800"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6D28D9]" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition-colors hover:bg-[#EDE9FE] hover:text-[#6D28D9]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4C1D95] focus-visible:ring-2 focus-visible:ring-[#6D28D9] focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <LogIn className="h-4 w-4" />
              <span>Masuk ke Aplikasi</span>
            </button>
          </form>

          {/* Demo Accounts Helper */}
          <div className="mt-7 border-t border-slate-200 pt-6">
            <p className="text-xs font-semibold text-slate-600">
              Akun Demo Pengujian Lokal (klik untuk mengisi form):
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => handleFillDemo('admin', 'admin123')}
                className="rounded-xl border border-[#A78BFA]/40 bg-[#F9FAFB] px-3 py-2.5 text-left transition-colors hover:border-[#6D28D9] hover:bg-[#EDE9FE]/50"
              >
                <span className="block text-xs font-bold text-[#4C1D95]">Admin / TU</span>
                <span className="mt-0.5 block font-mono text-[11px] text-slate-600">
                  admin / admin123
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleFillDemo('guru01', 'guru123')}
                className="rounded-xl border border-[#A78BFA]/40 bg-[#F9FAFB] px-3 py-2.5 text-left transition-colors hover:border-[#6D28D9] hover:bg-[#EDE9FE]/50"
              >
                <span className="block text-xs font-bold text-[#4C1D95]">Guru</span>
                <span className="mt-0.5 block font-mono text-[11px] text-slate-600">
                  guru01 / guru123
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleFillDemo('kepala', 'kepala123')}
                className="rounded-xl border border-[#A78BFA]/40 bg-[#F9FAFB] px-3 py-2.5 text-left transition-colors hover:border-[#6D28D9] hover:bg-[#EDE9FE]/50"
              >
                <span className="block text-xs font-bold text-[#4C1D95]">Kepala Sekolah</span>
                <span className="mt-0.5 block font-mono text-[11px] text-slate-600">
                  kepala / kepala123
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
