export type NavModuleId =
  | 'dashboard'
  | 'profil'
  | 'bisnis'
  | 'regional'
  | 'tim'
  | 'operasional'
  | 'keuangan'
  | 'proyek'
  | 'pemasaran'
  | 'kemitraan'
  | 'analitik'
  | 'asisten_ai'
  | 'dokumen'
  | 'agenda'
  | 'catatan'
  | 'evaluasi'
  | 'pengaturan';

export type ReportPeriod = 'harian' | 'mingguan' | 'bulanan' | 'tahunan';

export const SEVEN_REGIONS = [
  'Solo',
  'Sukoharjo',
  'Karanganyar',
  'Sragen',
  'Boyolali',
  'Klaten',
  'Jogja',
] as const;

export const BUSINESS_SUBCATEGORIES = [
  'Profil Perusahaan',
  'Sejarah dan Perjalanan Bisnis',
  'Identitas dan Nilai Perusahaan',
  'Visi dan Misi',
  'Tujuan dan Target Bisnis',
  'Model Bisnis',
  'Strategi Pengembangan',
  'Perencanaan Jangka Pendek',
  'Perencanaan Jangka Panjang',
  'Evaluasi Perkembangan Bisnis',
  'SOP dan Kebijakan Internal',
  'Administrasi Bisnis',
  'Pengembangan Layanan',
  'Kerja Sama dan Kemitraan',
] as const;

export const TEAM_CATEGORIES = [
  'Founder',
  'Admin Utama',
  'Admin Regional',
  'Koordinator',
  'Pelaksana Lapangan',
  'Tim Kreatif',
  'Tim Teknologi dan Informasi',
  'Anggota Pendukung',
] as const;

export const FINANCE_CATEGORIES = [
  'Pemasukan',
  'Pengeluaran',
  'Biaya Operasional',
  'Pembayaran Pelaksana',
  'Alokasi Founder',
  'Administrasi',
  'Pemasaran',
  'Pengembangan Teknologi',
  'Dana Cadangan',
] as const;

export const PROJECT_STATUSES = [
  'Perencanaan',
  'Belum dimulai',
  'Sedang berjalan',
  'Menunggu',
  'Selesai',
  'Ditunda',
] as const;

export const DOCUMENT_CATEGORIES = [
  'Dokumen Perusahaan',
  'Dokumen Administrasi',
  'SOP',
  'Dokumen Keuangan',
  'Dokumen Tim',
  'Dokumen Regional',
  'Dokumen Proyek',
  'Materi Pemasaran',
  'Dokumen Kemitraan',
] as const;

export interface FounderProfile {
  fullName: string;
  nickname: string;
  title: string;
  photoUrl: string;
  bio: string;
  education: string;
  experience: string;
  responsibilities: string;
  personalVision: string;
  personalTargets: string;
  achievements: string;
}

export interface FounderUserDoc {
  ownerUid: string;
  email: string;
  displayName: string;
  role: 'founder' | 'admin';
  founderProfile?: FounderProfile;
  appPinHash?: string;
  aiModelPreference?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BusinessRecord {
  id: string;
  ownerUid: string;
  subCategory: string;
  title: string;
  summary: string;
  status: 'Aktif' | 'Draft' | 'Review' | 'Selesai';
  targetDate?: string;
  pic?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RegionalBranch {
  id: string;
  ownerUid: string;
  name: string;
  status: 'Aktif' | 'Persiapan' | 'Riset' | 'Ditunda';
  adminRegional?: string;
  coordinator?: string;
  teamCount?: number;
  femaleCount?: number;
  maleCount?: number;
  coverage?: string;
  services?: string;
  bookingCount: number;
  income: number;
  expense: number;
  serviceHistory?: string;
  challenges?: string;
  evaluation?: string;
  growthTarget?: string;
  founderNotes?: string;
  profileDesc?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeamMember {
  id: string;
  ownerUid: string;
  fullName: string;
  nickname?: string;
  photoUrl?: string;
  contact?: string;
  region: string;
  position?: string;
  category: string;
  membershipType?: string;
  education?: string;
  skills?: string;
  status: 'Aktif' | 'Cuti' | 'Magang' | 'Nonaktif';
  joinDate?: string;
  availability?: string;
  activityHistory?: string;
  performanceEval?: string;
  internalNotes?: string;
  jobDesc?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OperationalOrder {
  id: string;
  ownerUid: string;
  orderCode: string;
  clientName: string;
  serviceType: string;
  region: string;
  scheduleDate: string;
  scheduleTime?: string;
  assignee?: string;
  status: 'Menunggu' | 'Terjadwal' | 'Berjalan' | 'Selesai' | 'Dibatalkan';
  fieldReport?: string;
  fieldChallenges?: string;
  serviceEvaluation?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FinancialTransaction {
  id: string;
  ownerUid: string;
  type: 'Pemasukan' | 'Pengeluaran';
  category: string;
  date: string;
  amount: number;
  region?: string;
  description?: string;
  proofRef?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProjectTaskItem {
  id: string;
  title: string;
  done: boolean;
}

export interface ProjectItem {
  id: string;
  ownerUid: string;
  name: string;
  description?: string;
  category?: string;
  lead?: string;
  members?: string;
  priority: 'Tinggi' | 'Sedang' | 'Rendah';
  startDate?: string;
  deadline?: string;
  status: (typeof PROJECT_STATUSES)[number];
  progress: number;
  tasks?: ProjectTaskItem[];
  notes?: string;
  evaluation?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MarketingItem {
  id: string;
  ownerUid: string;
  kind: 'akun' | 'konten' | 'kampanye';
  platform: string;
  region: string;
  title: string;
  handleOrSchedule?: string;
  caption?: string;
  status: string;
  followers?: number;
  interactions?: number;
  growthPct?: number;
  evaluation?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PartnershipItem {
  id: string;
  ownerUid: string;
  partnerName: string;
  partnerType?: string;
  organization: string;
  contactName?: string;
  contactPhone?: string;
  region: string;
  date?: string;
  status: 'Prospek' | 'Negosiasi' | 'Aktif' | 'Evaluasi' | 'Selesai';
  coopForm?: string;
  docRef?: string;
  commNotes?: string;
  history?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DocumentRecord {
  id: string;
  ownerUid: string;
  title: string;
  category: string;
  fileName?: string;
  mimeType?: string;
  sizeLabel?: string;
  contentPreview?: string;
  externalUrl?: string;
  notes?: string;
  relatedTo?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type WorkspaceKind =
  | 'agenda'
  | 'tugas_founder'
  | 'catatan'
  | 'ide'
  | 'refleksi'
  | 'rapat'
  | 'keputusan'
  | 'target'
  | 'pengembangan_diri';

export interface WorkspaceItem {
  id: string;
  ownerUid: string;
  kind: WorkspaceKind;
  title: string;
  category?: string;
  date?: string;
  time?: string;
  status: string;
  content?: string;
  pinned?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ActivityLog {
  id: string;
  ownerUid: string;
  module: string;
  action: string;
  detail?: string;
  createdAt?: unknown;
}

export interface AppDataState {
  founderUser: FounderUserDoc | null;
  businessRecords: BusinessRecord[];
  regions: RegionalBranch[];
  teamMembers: TeamMember[];
  operations: OperationalOrder[];
  transactions: FinancialTransaction[];
  projects: ProjectItem[];
  marketingItems: MarketingItem[];
  partnerships: PartnershipItem[];
  documents: DocumentRecord[];
  workspaceItems: WorkspaceItem[];
  activityLogs: ActivityLog[];
}
