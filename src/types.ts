export type UserRole = 'admin' | 'guru' | 'kepala_sekolah';

export interface UserSession {
  username: string;
  role: UserRole;
  namaLengkap: string;
  jabatan: string;
  guruId?: string;
}

export interface TeacherAccount {
  id: string;
  guruId: string;
  username: string;
  password: string;
  isActive: boolean;
  createdAt: string;
}

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alfa';

export interface Teacher {
  id: string;
  nama: string;
  nip: string;
  jabatan: string;
  mataPelajaran: string;
  noTelepon: string;
}

export interface AttendanceRecord {
  id: string;
  guruId: string;
  tanggal: string; // YYYY-MM-DD
  jamMasuk: string; // HH:mm (24-hour) or ""
  jamPulang: string; // HH:mm (24-hour) or ""
  status: AttendanceStatus;
  keterangan: string;
  updatedAt: string; // ISO timestamp
}

export type NavPage =
  | 'dashboard'
  | 'teachers'
  | 'teacher-accounts'
  | 'attendance-entry'
  | 'attendance-history'
  | 'attendance-recap'
  | 'reports';

export type RecapPeriodMode = 'harian' | 'mingguan' | 'bulanan';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
