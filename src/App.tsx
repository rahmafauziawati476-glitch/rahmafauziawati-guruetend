import React, { useCallback, useEffect, useState } from 'react';
import { AttendanceEntryPage } from './components/AttendanceEntryPage';
import { AttendanceHistoryPage } from './components/AttendanceHistoryPage';
import { AttendanceRecapPage } from './components/AttendanceRecapPage';
import { DashboardPage } from './components/DashboardPage';
import { LoginPage } from './components/LoginPage';
import { ReportsPage } from './components/ReportsPage';
import { Sidebar } from './components/Sidebar';
import { TeacherAccountsPage } from './components/TeacherAccountsPage';
import { TeacherDashboardPage } from './components/TeacherDashboardPage';
import { TeachersPage } from './components/TeachersPage';
import { ToastContainer } from './components/ToastContainer';
import { TopNavbar } from './components/TopNavbar';
import {
  AttendanceRecord,
  NavPage,
  Teacher,
  TeacherAccount,
  ToastMessage,
  UserSession,
} from './types';
import { getCurrentTime24, getTodayISO } from './utils/dateFormat';
import {
  loadAttendance,
  loadSession,
  loadTeacherAccounts,
  loadTeachers,
  saveAttendance,
  saveSession,
  saveTeacherAccounts,
  saveTeachers,
} from './utils/storage';

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

const GURU_ALLOWED_PAGES: NavPage[] = ['dashboard', 'attendance-history'];
const KEPALA_BLOCKED_PAGES: NavPage[] = ['attendance-entry', 'teacher-accounts'];

export default function App() {
  const [teachers, setTeachers] = useState<Teacher[]>(() => loadTeachers());
  const [teacherAccounts, setTeacherAccounts] = useState<TeacherAccount[]>(() =>
    loadTeacherAccounts()
  );
  const [records, setRecords] = useState<AttendanceRecord[]>(() => loadAttendance());
  const [session, setSession] = useState<UserSession | null>(() => {
    const saved = loadSession();
    if (!saved) return null;
    if (saved.role === 'guru') {
      const accounts = loadTeacherAccounts();
      const loadedTeachers = loadTeachers();
      const activeAccount = accounts.find(
        (a) =>
          a.username.toLowerCase() === saved.username.toLowerCase() &&
          a.guruId === saved.guruId &&
          a.isActive
      );
      const linkedTeacher = loadedTeachers.find((t) => t.id === saved.guruId);
      if (!activeAccount || !linkedTeacher) {
        saveSession(null);
        return null;
      }
    }
    return saved;
  });

  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [quickTeacherId, setQuickTeacherId] = useState<string | undefined>(undefined);
  const [quickDate, setQuickDate] = useState<string | undefined>(undefined);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev, { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Enforce RBAC if role changes or unauthorized page is active
  useEffect(() => {
    if (!session) return;
    if (session.role === 'guru' && !GURU_ALLOWED_PAGES.includes(activePage)) {
      setActivePage('dashboard');
    } else if (
      session.role === 'kepala_sekolah' &&
      KEPALA_BLOCKED_PAGES.includes(activePage)
    ) {
      setActivePage('dashboard');
    }
  }, [session, activePage]);

  const handleLoginSuccess = (nextSession: UserSession) => {
    setSession(nextSession);
    saveSession(nextSession);
    setActivePage('dashboard');
    pushToast(
      'success',
      `Selamat datang, ${nextSession.namaLengkap}`,
      `Masuk sebagai ${nextSession.jabatan}.`
    );
  };

  const handleLogout = () => {
    setSession(null);
    saveSession(null);
    setMobileMenuOpen(false);
    setActivePage('dashboard');
  };

  const handleNavigate = (page: NavPage) => {
    if (!session) return;
    if (session.role === 'guru' && !GURU_ALLOWED_PAGES.includes(page)) {
      pushToast(
        'error',
        'Akses Ditolak',
        'Akun guru hanya dapat mengakses Dashboard Guru dan Riwayat Absensi pribadi.'
      );
      return;
    }
    if (session.role === 'kepala_sekolah' && KEPALA_BLOCKED_PAGES.includes(page)) {
      pushToast(
        'error',
        'Akses Ditolak',
        'Kepala Sekolah hanya memiliki hak akses melihat data dan laporan.'
      );
      return;
    }
    if (page !== 'attendance-entry') {
      setQuickTeacherId(undefined);
      setQuickDate(undefined);
    }
    setActivePage(page);
  };

  const handleQuickRecordTeacher = (teacherId: string, date: string) => {
    if (session?.role !== 'admin') return;
    setQuickTeacherId(teacherId);
    setQuickDate(date);
    setActivePage('attendance-entry');
  };

  // Teacher CRUD (Admin Only)
  const handleAddTeacher = (teacherInput: Omit<Teacher, 'id'>) => {
    if (session?.role !== 'admin') return;
    const newTeacher: Teacher = {
      id: generateId('guru'),
      ...teacherInput,
    };
    const nextTeachers = [...teachers, newTeacher];
    setTeachers(nextTeachers);
    saveTeachers(nextTeachers);
    pushToast('success', 'Data Guru Ditambahkan', `${newTeacher.nama} berhasil disimpan.`);
  };

  const handleUpdateTeacher = (updatedTeacher: Teacher) => {
    if (session?.role !== 'admin') return;
    const nextTeachers = teachers.map((t) =>
      t.id === updatedTeacher.id ? updatedTeacher : t
    );
    setTeachers(nextTeachers);
    saveTeachers(nextTeachers);
    pushToast('success', 'Data Guru Diperbarui', `Perubahan untuk ${updatedTeacher.nama} disimpan.`);
  };

  const handleDeleteTeacher = (teacherId: string) => {
    if (session?.role !== 'admin') return;
    const target = teachers.find((t) => t.id === teacherId);
    const nextTeachers = teachers.filter((t) => t.id !== teacherId);
    const nextRecords = records.filter((r) => r.guruId !== teacherId);
    const nextAccounts = teacherAccounts.filter((a) => a.guruId !== teacherId);

    setTeachers(nextTeachers);
    setRecords(nextRecords);
    setTeacherAccounts(nextAccounts);
    saveTeachers(nextTeachers);
    saveAttendance(nextRecords);
    saveTeacherAccounts(nextAccounts);

    pushToast(
      'info',
      'Data Guru Dihapus',
      target ? `${target.nama} telah dihapus dari sistem.` : 'Data guru berhasil dihapus.'
    );
  };

  // Teacher Account CRUD (Admin Only)
  const handleCreateAccount = (input: Omit<TeacherAccount, 'id' | 'createdAt'>) => {
    if (session?.role !== 'admin') return;
    const newAccount: TeacherAccount = {
      id: generateId('acc'),
      ...input,
      createdAt: new Date().toISOString(),
    };
    const nextAccounts = [...teacherAccounts, newAccount];
    setTeacherAccounts(nextAccounts);
    saveTeacherAccounts(nextAccounts);

    const teacherName = teachers.find((t) => t.id === input.guruId)?.nama ?? 'Guru';
    pushToast(
      'success',
      'Akun Guru Dibuat',
      `Akun "${newAccount.username}" untuk ${teacherName} berhasil disimpan.`
    );
  };

  const handleUpdateAccount = (updated: TeacherAccount) => {
    if (session?.role !== 'admin') return;
    const nextAccounts = teacherAccounts.map((a) => (a.id === updated.id ? updated : a));
    setTeacherAccounts(nextAccounts);
    saveTeacherAccounts(nextAccounts);
    pushToast(
      'success',
      'Akun Guru Diperbarui',
      `Perubahan akun "${updated.username}" berhasil disimpan.`
    );
  };

  const handleToggleAccountStatus = (accountId: string) => {
    if (session?.role !== 'admin') return;
    const target = teacherAccounts.find((a) => a.id === accountId);
    if (!target) return;
    const nextActive = !target.isActive;
    const nextAccounts = teacherAccounts.map((a) =>
      a.id === accountId ? { ...a, isActive: nextActive } : a
    );
    setTeacherAccounts(nextAccounts);
    saveTeacherAccounts(nextAccounts);
    pushToast(
      nextActive ? 'success' : 'info',
      nextActive ? 'Akun Diaktifkan' : 'Akun Dinonaktifkan',
      `Akun "${target.username}" kini berstatus ${nextActive ? 'Aktif' : 'Nonaktif'}.`
    );
  };

  const handleDeleteAccount = (accountId: string) => {
    if (session?.role !== 'admin') return;
    const target = teacherAccounts.find((a) => a.id === accountId);
    const nextAccounts = teacherAccounts.filter((a) => a.id !== accountId);
    setTeacherAccounts(nextAccounts);
    saveTeacherAccounts(nextAccounts);
    pushToast(
      'info',
      'Akun Guru Dihapus',
      target ? `Akun "${target.username}" telah dihapus.` : 'Akun berhasil dihapus.'
    );
  };

  // Attendance CRUD (Admin Only)
  const handleSaveAttendance = (entry: Omit<AttendanceRecord, 'id' | 'updatedAt'>) => {
    if (session?.role !== 'admin') return;

    const alreadyExists = records.some(
      (r) => r.guruId === entry.guruId && r.tanggal === entry.tanggal
    );
    if (alreadyExists) {
      pushToast(
        'error',
        'Pencatatan Ganda Ditolak',
        'Guru tersebut sudah memiliki catatan absensi pada tanggal yang dipilih.'
      );
      return;
    }

    const newRecord: AttendanceRecord = {
      id: generateId('abs'),
      ...entry,
      updatedAt: new Date().toISOString(),
    };
    const nextRecords = [newRecord, ...records];
    setRecords(nextRecords);
    saveAttendance(nextRecords);

    const teacherName = teachers.find((t) => t.id === entry.guruId)?.nama ?? 'Guru';
    pushToast(
      'success',
      'Absensi Berhasil Disimpan',
      `Kehadiran ${teacherName} (${entry.status}) telah dicatat.`
    );
  };

  const handleUpdateAttendance = (updated: AttendanceRecord) => {
    if (session?.role !== 'admin') return;

    const conflict = records.some(
      (r) =>
        r.id !== updated.id &&
        r.guruId === updated.guruId &&
        r.tanggal === updated.tanggal
    );
    if (conflict) {
      pushToast(
        'error',
        'Perubahan Ditolak',
        'Sudah ada catatan absensi lain untuk guru dan tanggal tersebut.'
      );
      return;
    }

    const nextRecords = records.map((r) => (r.id === updated.id ? updated : r));
    setRecords(nextRecords);
    saveAttendance(nextRecords);
    pushToast('success', 'Riwayat Absensi Diperbarui', 'Perubahan data absensi berhasil disimpan.');
  };

  const handleDeleteAttendance = (recordId: string) => {
    if (session?.role !== 'admin') return;
    const nextRecords = records.filter((r) => r.id !== recordId);
    setRecords(nextRecords);
    saveAttendance(nextRecords);
    pushToast('info', 'Catatan Absensi Dihapus', 'Data absensi yang dipilih telah dihapus.');
  };

  // Guru Self Clock-In & Clock-Out (Guru Only, strictly for own guruId)
  const handleTeacherClockIn = () => {
    if (session?.role !== 'guru' || !session.guruId) return;
    const todayISO = getTodayISO();
    const existing = records.find(
      (r) => r.guruId === session.guruId && r.tanggal === todayISO
    );

    if (existing) {
      pushToast(
        'error',
        'Absen Masuk Ditolak',
        'Anda sudah memiliki catatan absensi untuk tanggal hari ini.'
      );
      return;
    }

    const nowTime = getCurrentTime24();
    const newRecord: AttendanceRecord = {
      id: generateId('abs'),
      guruId: session.guruId,
      tanggal: todayISO,
      jamMasuk: nowTime,
      jamPulang: '',
      status: 'Hadir',
      keterangan: 'Absensi mandiri oleh guru',
      updatedAt: new Date().toISOString(),
    };

    const nextRecords = [newRecord, ...records];
    setRecords(nextRecords);
    saveAttendance(nextRecords);

    pushToast(
      'success',
      'Absen Masuk Berhasil',
      `Kehadiran Anda hari ini tercatat pukul ${nowTime}.`
    );
  };

  const handleTeacherClockOut = () => {
    if (session?.role !== 'guru' || !session.guruId) return;
    const todayISO = getTodayISO();
    const todayRecord = records.find(
      (r) => r.guruId === session.guruId && r.tanggal === todayISO
    );

    if (!todayRecord || todayRecord.status !== 'Hadir' || !todayRecord.jamMasuk) {
      pushToast(
        'error',
        'Absen Pulang Ditolak',
        'Anda harus melakukan Absen Masuk terlebih dahulu sebelum Absen Pulang.'
      );
      return;
    }

    if (todayRecord.jamPulang) {
      pushToast(
        'error',
        'Absen Pulang Ditolak',
        'Absen Pulang hari ini sudah tercatat sebelumnya.'
      );
      return;
    }

    const nowTime = getCurrentTime24();
    const updatedRecord: AttendanceRecord = {
      ...todayRecord,
      jamPulang: nowTime,
      updatedAt: new Date().toISOString(),
    };

    const nextRecords = records.map((r) => (r.id === todayRecord.id ? updatedRecord : r));
    setRecords(nextRecords);
    saveAttendance(nextRecords);

    pushToast(
      'success',
      'Absen Pulang Berhasil',
      `Waktu pulang Anda hari ini tercatat pukul ${nowTime}.`
    );
  };

  if (!session) {
    return (
      <>
        <LoginPage
          teachers={teachers}
          teacherAccounts={teacherAccounts}
          onLoginSuccess={handleLoginSuccess}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const currentTeacherProfile =
    session.role === 'guru' && session.guruId
      ? teachers.find((t) => t.id === session.guruId)
      : undefined;

  return (
    <div className="flex min-h-screen bg-[#F9FAFB] text-slate-900 print:block print:bg-white">
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
        session={session}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNavbar
          activePage={activePage}
          session={session}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8 print:max-w-none print:p-0">
          {activePage === 'dashboard' && session.role === 'guru' && currentTeacherProfile && (
            <TeacherDashboardPage
              teacher={currentTeacherProfile}
              records={records}
              onClockIn={handleTeacherClockIn}
              onClockOut={handleTeacherClockOut}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'dashboard' && session.role !== 'guru' && (
            <DashboardPage
              teachers={teachers}
              records={records}
              role={session.role}
              onNavigate={handleNavigate}
              onQuickRecordTeacher={handleQuickRecordTeacher}
            />
          )}

          {activePage === 'teachers' && session.role !== 'guru' && (
            <TeachersPage
              teachers={teachers}
              records={records}
              role={session.role}
              onAddTeacher={handleAddTeacher}
              onUpdateTeacher={handleUpdateTeacher}
              onDeleteTeacher={handleDeleteTeacher}
            />
          )}

          {activePage === 'teacher-accounts' && session.role === 'admin' && (
            <TeacherAccountsPage
              teachers={teachers}
              accounts={teacherAccounts}
              onCreateAccount={handleCreateAccount}
              onUpdateAccount={handleUpdateAccount}
              onToggleAccountStatus={handleToggleAccountStatus}
              onDeleteAccount={handleDeleteAccount}
            />
          )}

          {activePage === 'attendance-entry' && session.role === 'admin' && (
            <AttendanceEntryPage
              teachers={teachers}
              records={records}
              preselectedTeacherId={quickTeacherId}
              preselectedDate={quickDate}
              onSaveAttendance={handleSaveAttendance}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'attendance-history' && (
            <AttendanceHistoryPage
              teachers={teachers}
              records={records}
              role={session.role}
              currentGuruId={session.guruId}
              onUpdateAttendance={handleUpdateAttendance}
              onDeleteAttendance={handleDeleteAttendance}
            />
          )}

          {activePage === 'attendance-recap' && session.role !== 'guru' && (
            <AttendanceRecapPage teachers={teachers} records={records} />
          )}

          {activePage === 'reports' && session.role !== 'guru' && (
            <ReportsPage
              teachers={teachers}
              records={records}
              session={session}
              onNotifySuccess={(title, description) =>
                pushToast('success', title, description)
              }
            />
          )}
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
