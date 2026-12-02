import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Calendar,
  ChevronLeft,
  ClipboardCheck,
  FileText,
  FolderKanban,
  Handshake,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  NotebookPen,
  Settings,
  Sparkles,
  TrendingUp,
  UserCircle,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { NavModuleId } from '../types/dampingcare';
import { FOUNDER_AVATAR_PATH } from '../lib/seedData';
import { DampingcareLogo } from './DampingcareLogo';
import { PWAInstallButton } from './PWAComponents';

export interface NavEntry {
  id: NavModuleId;
  label: string;
  subtitle: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ENTRIES: NavEntry[] = [
  { id: 'dashboard', label: 'Dashboard', subtitle: 'Ringkasan eksekutif & kondisi bisnis Dampingcare', group: 'Utama', icon: LayoutDashboard },
  { id: 'profil', label: 'Profil Founder', subtitle: 'Identitas pribadi, visi, riwayat, & pencapaian founder', group: 'Utama', icon: UserCircle },
  { id: 'bisnis', label: 'Manajemen Bisnis', subtitle: '14 pilar strategi, model bisnis, SOP, & arah perusahaan', group: 'Bisnis & Wilayah', icon: Briefcase },
  { id: 'regional', label: 'Manajemen Regional', subtitle: 'Pengelolaan 7 wilayah operasional & perbandingan kinerja', group: 'Bisnis & Wilayah', icon: MapPin },
  { id: 'tim', label: 'Manajemen Tim', subtitle: 'Database SDM, struktur organisasi, tugas, & kinerja', group: 'Bisnis & Wilayah', icon: Users },
  { id: 'operasional', label: 'Manajemen Operasional', subtitle: 'Pemesanan layanan, penjadwalan, pelaksana, & laporan', group: 'Bisnis & Wilayah', icon: ClipboardCheck },
  { id: 'keuangan', label: 'Manajemen Keuangan', subtitle: 'Transaksi, laba rugi otomatis, rekap periode, & ekspor', group: 'Bisnis & Wilayah', icon: Wallet },
  { id: 'proyek', label: 'Manajemen Proyek', subtitle: 'Daftar, papan Kanban 6 status, & kalender proyek', group: 'Eksekusi & Pertumbuhan', icon: FolderKanban },
  { id: 'pemasaran', label: 'Pemasaran dan Media Sosial', subtitle: 'Akun regional, kalender konten, ide, & analitik manual', group: 'Eksekusi & Pertumbuhan', icon: Megaphone },
  { id: 'kemitraan', label: 'Kemitraan', subtitle: 'Database mitra klinik, komunitas, MoU, & riwayat', group: 'Eksekusi & Pertumbuhan', icon: Handshake },
  { id: 'analitik', label: 'Analitik dan Laporan', subtitle: 'Laporan harian, mingguan, bulanan, & tahunan lintas divisi', group: 'Eksekusi & Pertumbuhan', icon: BarChart3 },
  { id: 'asisten_ai', label: 'Asisten AI Founder', subtitle: 'Konsultan strategis AI berbahasa Indonesia berbasis data aktual', group: 'Workspace & Sistem', icon: Sparkles },
  { id: 'dokumen', label: 'Pusat Dokumen', subtitle: 'Arsip terstruktur SOP, legal, keuangan, & pemasaran', group: 'Workspace & Sistem', icon: FileText },
  { id: 'agenda', label: 'Agenda dan Kalender', subtitle: 'Kalender terintegrasi rapat, operasional, proyek, & konten', group: 'Workspace & Sistem', icon: Calendar },
  { id: 'catatan', label: 'Catatan dan Ide', subtitle: 'Ruang kerja pribadi founder: jurnal, ide, rapat, & target', group: 'Workspace & Sistem', icon: NotebookPen },
  { id: 'evaluasi', label: 'Evaluasi dan Pengembangan', subtitle: 'Evaluasi berkala bisnis, OKR, & rencana peningkatan mutu', group: 'Workspace & Sistem', icon: TrendingUp },
  { id: 'pengaturan', label: 'Pengaturan Sistem', subtitle: 'Keamanan akun, kata sandi, cadangan data, & log aktivitas', group: 'Workspace & Sistem', icon: Settings },
];

export function Layout({
  activeId,
  onSelect,
  founderName,
  founderPhoto,
  hasPinLock,
  onLockScreen,
  onSignOut,
  children,
}: {
  activeId: NavModuleId;
  onSelect: (id: NavModuleId) => void;
  founderName: string;
  founderPhoto?: string;
  hasPinLock: boolean;
  onLockScreen: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [clockText, setClockText] = useState('');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockText(
        new Intl.DateTimeFormat('id-ID', {
          weekday: 'short',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(now),
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 30000);
    return () => clearInterval(timer);
  }, []);

  const currentNav = NAV_ENTRIES.find((n) => n.id === activeId) || NAV_ENTRIES[0];
  const groups = ['Utama', 'Bisnis & Wilayah', 'Eksekusi & Pertumbuhan', 'Workspace & Sistem'];
  const initials = founderName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="flex min-h-screen">
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/35 z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`no-print fixed top-0 left-0 bottom-0 z-40 bg-white/95 backdrop-blur-md border-r border-[#e6eff7] flex flex-col transition-all duration-200 ${
          collapsed ? 'lg:w-[76px]' : 'lg:w-[268px]'
        } ${mobileOpen ? 'translate-x-0 w-[268px]' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="px-4 h-[70px] border-b border-[#e6eff7] flex items-center justify-between gap-2 shrink-0">
          {!collapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <DampingcareLogo sizeClass="w-10 h-10" />
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-[#1f2937] truncate">
                  Dampingcare Space
                </div>
                <div className="text-[11px] font-bold text-[#d974a2] truncate">
                  Pusat Kendali Founder
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? 'Buka Sidebar' : 'Ciutkan Sidebar'}
            className="hidden lg:grid w-8 h-8 rounded-lg border border-[#e6eff7] bg-white text-[#64748b] hover:text-[#d974a2] hover:border-[#f4a6c8] place-items-center cursor-pointer shrink-0 mx-auto"
          >
            <ChevronLeft
              className={`w-4 h-4 transition-transform ${collapsed ? 'rotate-180' : ''}`}
            />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden w-8 h-8 rounded-lg border border-[#e6eff7] bg-white text-[#64748b] grid place-items-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-3" aria-label="Menu Utama">
          {groups.map((grp) => {
            const entries = NAV_ENTRIES.filter((n) => n.group === grp);
            return (
              <div key={grp}>
                {!collapsed && (
                  <div className="px-3 pb-1 text-[10px] font-bold tracking-wider uppercase text-[#94a3b8]">
                    {grp}
                  </div>
                )}
                <div className="space-y-0.5">
                  {entries.map((item) => {
                    const Icon = item.icon;
                    const isActive = item.id === activeId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={item.label}
                        onClick={() => {
                          onSelect(item.id);
                          setMobileOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          collapsed ? 'justify-center px-2' : ''
                        } ${
                          isActive
                            ? 'bg-[#fce8f1] text-[#c24d84]'
                            : 'text-[#64748b] hover:bg-[#e7f3fc] hover:text-[#3b82b6]'
                        }`}
                      >
                        <Icon
                          className={`w-[18px] h-[18px] shrink-0 ${
                            isActive ? 'text-[#e88bb5]' : ''
                          }`}
                        />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#e6eff7] bg-gradient-to-b from-[#fce8f1]/30 to-[#e7f3fc]/40 flex items-center justify-between gap-2 shrink-0">
          <div className={`flex items-center gap-2.5 min-w-0 ${collapsed ? 'mx-auto' : ''}`}>
            <img
              src={founderPhoto || FOUNDER_AVATAR_PATH}
              alt={founderName}
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
              className="w-9 h-9 rounded-full object-cover border-2 border-white shrink-0 bg-[#fce8f1]"
            />
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#1f2937] truncate">{founderName}</div>
                <div className="text-[11px] text-[#64748b] truncate">Founder Dampingcare</div>
              </div>
            )}
            {collapsed && !founderPhoto && (
              <span className="sr-only">{initials}</span>
            )}
          </div>
          {!collapsed && (
            <button
              type="button"
              onClick={onSignOut}
              title="Keluar dari Akun"
              className="w-8 h-8 rounded-lg border border-[#e6eff7] bg-white text-[#64748b] hover:text-[#b91c1c] hover:border-[#f6cbd3] grid place-items-center cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      <div
        className={`print-full flex-1 min-w-0 flex flex-col transition-all duration-200 ${
          collapsed ? 'lg:ml-[76px]' : 'lg:ml-[268px]'
        }`}
      >
        <header className="no-print sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-[#e6eff7] px-4 lg:px-7 h-[70px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden w-9 h-9 rounded-xl border border-[#e6eff7] bg-white text-[#334155] grid place-items-center cursor-pointer shrink-0"
              aria-label="Buka Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-sm lg:text-base font-extrabold text-[#1f2937] truncate">
                {currentNav.label}
              </div>
              <div className="text-[11px] text-[#64748b] truncate hidden sm:block">
                {currentNav.subtitle}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden md:inline-block font-mono-tabular text-xs font-semibold text-[#4a90c4] bg-[#e7f3fc] px-3 py-1.5 rounded-xl whitespace-nowrap">
              {clockText}
            </span>
            <PWAInstallButton />
            {hasPinLock && (
              <button
                type="button"
                onClick={onLockScreen}
                title="Kunci Layar Founder"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#e6eff7] bg-white text-xs font-semibold text-[#475569] hover:border-[#e88bb5] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Lock className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Kunci</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelect('asisten_ai')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#e88bb5] hover:bg-[#d974a2] text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Asisten AI</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-7 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
