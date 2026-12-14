import React from 'react';
import { Calendar, Menu, Shield } from 'lucide-react';
import { NavPage, UserSession } from '../types';
import { formatFullDateID, getTodayISO } from '../utils/dateFormat';

interface TopNavbarProps {
  activePage: NavPage;
  session: UserSession;
  onOpenMobileMenu: () => void;
}

const PAGE_TITLES: Record<NavPage, string> = {
  dashboard: 'Dashboard Kehadiran',
  teachers: 'Data Guru',
  'teacher-accounts': 'Pengelolaan Akun Guru',
  'attendance-entry': 'Absensi Guru',
  'attendance-history': 'Riwayat Absensi',
  'attendance-recap': 'Rekap Absensi',
  reports: 'Laporan Absensi',
};

export const TopNavbar: React.FC<TopNavbarProps> = ({
  activePage,
  session,
  onOpenMobileMenu,
}) => {
  const todayFormatted = formatFullDateID(getTodayISO());
  const pageTitle =
    session.role === 'guru'
      ? activePage === 'dashboard'
        ? 'Dashboard Guru'
        : 'Riwayat Absensi Saya'
      : PAGE_TITLES[activePage];

  const roleSubtitle =
    session.role === 'admin'
      ? 'Akses Penuh (Tata Usaha)'
      : session.role === 'guru'
        ? 'Akun Guru'
        : 'Mode Pantau (Kepala Sekolah)';

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8 print:hidden">
      {/* Zone 1: Page Context & Mobile Menu Toggle */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu navigasi"
          className="rounded-xl border border-slate-200 p-2 text-[#6D28D9] transition-colors hover:bg-[#EDE9FE] lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
          {pageTitle}
        </h1>
      </div>

      {/* Zone 2: Current Indonesian Date */}
      <div className="hidden items-center gap-2 text-sm text-slate-600 md:flex whitespace-nowrap shrink-0">
        <Calendar className="h-4 w-4 text-[#6D28D9]" />
        <span>{todayFormatted}</span>
      </div>

      {/* Zone 3: Active User Account Role */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="hidden text-right sm:block">
          <p className="text-xs font-semibold text-slate-900 whitespace-nowrap">
            {session.namaLengkap}
          </p>
          <p className="text-xs text-[#6D28D9] whitespace-nowrap">{roleSubtitle}</p>
        </div>
        <div
          title={session.jabatan}
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDE9FE] text-[#6D28D9]"
        >
          <Shield className="h-4 w-4" />
        </div>
      </div>
    </header>
  );
};
