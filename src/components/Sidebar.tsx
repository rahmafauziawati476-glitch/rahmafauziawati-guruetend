import React from 'react';
import {
  BarChart3,
  CalendarCheck2,
  ClipboardList,
  FileSpreadsheet,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Users,
  X,
} from 'lucide-react';
import { NavPage, UserRole, UserSession } from '../types';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  onLogout: () => void;
  session: UserSession;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface MenuItem {
  id: NavPage;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const MENU_ITEMS: MenuItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    Icon: LayoutDashboard,
    roles: ['admin', 'kepala_sekolah'],
  },
  {
    id: 'dashboard',
    label: 'Dashboard Guru',
    Icon: LayoutDashboard,
    roles: ['guru'],
  },
  {
    id: 'teachers',
    label: 'Data Guru',
    Icon: Users,
    roles: ['admin', 'kepala_sekolah'],
  },
  {
    id: 'teacher-accounts',
    label: 'Akun Guru',
    Icon: KeyRound,
    roles: ['admin'],
  },
  {
    id: 'attendance-entry',
    label: 'Absensi Guru',
    Icon: CalendarCheck2,
    roles: ['admin'],
  },
  {
    id: 'attendance-history',
    label: 'Riwayat Absensi',
    Icon: ClipboardList,
    roles: ['admin', 'kepala_sekolah'],
  },
  {
    id: 'attendance-history',
    label: 'Riwayat Absensi Saya',
    Icon: ClipboardList,
    roles: ['guru'],
  },
  {
    id: 'attendance-recap',
    label: 'Rekap Absensi',
    Icon: BarChart3,
    roles: ['admin', 'kepala_sekolah'],
  },
  {
    id: 'reports',
    label: 'Laporan',
    Icon: FileSpreadsheet,
    roles: ['admin', 'kepala_sekolah'],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onNavigate,
  onLogout,
  session,
  mobileOpen,
  onCloseMobile,
}) => {
  const visibleItems = MENU_ITEMS.filter((item) => item.roles.includes(session.role));

  const handleSelect = (page: NavPage) => {
    onNavigate(page);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden print:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white text-slate-800 transition-transform duration-200 lg:static lg:translate-x-0 print:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EDE9FE] text-[#6D28D9]">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-base font-bold tracking-tight whitespace-nowrap text-[#4C1D95]">
              EDUATTEND
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu navigasi"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-[#EDE9FE] hover:text-[#6D28D9] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Menu Utama">
          {visibleItems.map(({ id, label, Icon }) => {
            const isActive = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#EDE9FE] font-semibold text-[#4C1D95]'
                    : 'font-medium text-slate-600 hover:bg-[#F9FAFB] hover:text-[#6D28D9]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    isActive ? 'text-[#6D28D9]' : 'text-[#6D28D9]/75'
                  }`}
                />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Role Summary & Logout */}
        <div className="border-t border-slate-200 p-3">
          <div className="mb-2 rounded-xl border border-[#EDE9FE] bg-[#F9FAFB] px-3.5 py-2.5">
            <p className="truncate text-xs font-semibold text-slate-900">{session.namaLengkap}</p>
            <p className="mt-0.5 truncate text-xs text-[#6D28D9]">{session.jabatan}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};
