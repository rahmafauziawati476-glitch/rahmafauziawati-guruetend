import {
  buildSeedAttendance,
  SEED_TEACHER_ACCOUNTS,
  SEED_TEACHERS,
} from '../data/seedData';
import { AttendanceRecord, Teacher, TeacherAccount, UserSession } from '../types';

const TEACHERS_KEY = 'guru_attend_teachers_v1';
const ATTENDANCE_KEY = 'guru_attend_records_v1';
const TEACHER_ACCOUNTS_KEY = 'guru_attend_teacher_accounts_v1';
const SESSION_KEY = 'guru_attend_session_v1';
const INITIALIZED_KEY = 'guru_attend_initialized_v1';

export function initializeStoreIfNeeded(): void {
  try {
    const initialized = localStorage.getItem(INITIALIZED_KEY);
    if (!initialized) {
      localStorage.setItem(TEACHERS_KEY, JSON.stringify(SEED_TEACHERS));
      localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(buildSeedAttendance()));
      localStorage.setItem(TEACHER_ACCOUNTS_KEY, JSON.stringify(SEED_TEACHER_ACCOUNTS));
      localStorage.setItem(INITIALIZED_KEY, 'true');
    } else if (localStorage.getItem(TEACHER_ACCOUNTS_KEY) === null) {
      localStorage.setItem(TEACHER_ACCOUNTS_KEY, JSON.stringify(SEED_TEACHER_ACCOUNTS));
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function loadTeachers(): Teacher[] {
  initializeStoreIfNeeded();
  try {
    const raw = localStorage.getItem(TEACHERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Teacher =>
        Boolean(item && typeof item.id === 'string' && typeof item.nama === 'string' && item.nama.trim() !== '')
    );
  } catch {
    return [];
  }
}

export function saveTeachers(teachers: Teacher[]): void {
  try {
    localStorage.setItem(TEACHERS_KEY, JSON.stringify(teachers));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadTeacherAccounts(): TeacherAccount[] {
  initializeStoreIfNeeded();
  try {
    const raw = localStorage.getItem(TEACHER_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is TeacherAccount =>
        Boolean(
          item &&
            typeof item.id === 'string' &&
            typeof item.guruId === 'string' &&
            typeof item.username === 'string' &&
            item.username.trim() !== '' &&
            typeof item.password === 'string'
        )
    );
  } catch {
    return [];
  }
}

export function saveTeacherAccounts(accounts: TeacherAccount[]): void {
  try {
    localStorage.setItem(TEACHER_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAttendance(): AttendanceRecord[] {
  initializeStoreIfNeeded();
  try {
    const raw = localStorage.getItem(ATTENDANCE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is AttendanceRecord =>
        Boolean(
          item &&
            typeof item.id === 'string' &&
            typeof item.guruId === 'string' &&
            typeof item.tanggal === 'string' &&
            item.tanggal.trim() !== '' &&
            typeof item.status === 'string'
        )
    );
  } catch {
    return [];
  }
}

export function saveAttendance(records: AttendanceRecord[]): void {
  try {
    localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.username === 'string' &&
      (parsed.role === 'admin' || parsed.role === 'guru' || parsed.role === 'kepala_sekolah')
    ) {
      return parsed as UserSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSession(session: UserSession | null): void {
  try {
    if (session) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function resetDemoData(): {
  teachers: Teacher[];
  records: AttendanceRecord[];
  accounts: TeacherAccount[];
} {
  const teachers = SEED_TEACHERS;
  const records = buildSeedAttendance();
  const accounts = SEED_TEACHER_ACCOUNTS;
  saveTeachers(teachers);
  saveAttendance(records);
  saveTeacherAccounts(accounts);
  try {
    localStorage.setItem(INITIALIZED_KEY, 'true');
  } catch {
    // Ignore
  }
  return { teachers, records, accounts };
}
