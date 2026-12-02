import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Briefcase,
  Calendar,
  CheckSquare,
  FolderKanban,
  MapPin,
  Users,
  Wallet,
} from 'lucide-react';
import type { AppDataState, NavModuleId, ReportPeriod } from '../types/dampingcare';
import { FOUNDER_AVATAR_PATH } from '../lib/seedData';
import { formatDateId, formatRupiah } from '../lib/exportUtils';
import { DualBarSvgChart, StatusText } from '../components/UiPrimitives';

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat Pagi';
  if (h < 15) return 'Selamat Siang';
  if (h < 18) return 'Selamat Sore';
  return 'Selamat Malam';
}

function isWithinPeriod(dateStr: string | undefined, period: ReportPeriod): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (period === 'harian') {
    return d.toISOString().slice(0, 10) === now.toISOString().slice(0, 10);
  }
  if (period === 'mingguan') {
    const weekAgo = new Date(startOfToday);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAhead = new Date(startOfToday);
    weekAhead.setDate(weekAhead.getDate() + 1);
    return d >= weekAgo && d <= weekAhead;
  }
  if (period === 'bulanan') {
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }
  return d.getFullYear() === now.getFullYear();
}

export function DashboardPage({
  state,
  onNavigate,
  onSelectRegion,
}: {
  state: AppDataState;
  onNavigate: (id: NavModuleId) => void;
  onSelectRegion: (regionName: string) => void;
}) {
  const [period, setPeriod] = useState<ReportPeriod>('bulanan');

  const profile = state.founderUser?.founderProfile;
  const founderName = profile?.fullName || state.founderUser?.displayName || 'Founder Dampingcare';

  const filteredTx = useMemo(
    () => state.transactions.filter((t) => isWithinPeriod(t.date, period)),
    [state.transactions, period],
  );

  const filteredOps = useMemo(
    () => state.operations.filter((o) => isWithinPeriod(o.scheduleDate, period)),
    [state.operations, period],
  );

  const totalIncome = useMemo(
    () => filteredTx.filter((t) => t.type === 'Pemasukan').reduce((s, t) => s + t.amount, 0),
    [filteredTx],
  );
  const totalExpense = useMemo(
    () => filteredTx.filter((t) => t.type === 'Pengeluaran').reduce((s, t) => s + t.amount, 0),
    [filteredTx],
  );
  const netProfit = totalIncome - totalExpense;

  const activeRegions = state.regions.filter((r) => r.status === 'Aktif').length;
  const activeProjects = state.projects.filter(
    (p) => p.status === 'Sedang berjalan' || p.status === 'Perencanaan',
  ).length;
  const totalRegionalBookings = state.regions.reduce((s, r) => s + (r.bookingCount || 0), 0);

  const regionChartItems = useMemo(
    () =>
      state.regions.map((r) => ({
        label: r.name,
        valueA: r.income,
        valueB: r.expense,
      })),
    [state.regions],
  );

  const pendingFounderTasks = state.workspaceItems.filter(
    (w) => w.kind === 'tugas_founder' && w.status !== 'Selesai',
  );
  const upcomingAgendas = state.workspaceItems
    .filter((w) => w.kind === 'agenda')
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
    .slice(0, 4);
  const pinnedNotes = state.workspaceItems
    .filter((w) => w.kind === 'catatan' || w.pinned)
    .slice(0, 3);
  const recentLogs = [...state.activityLogs].slice(0, 5);

  const periodLabels: Record<ReportPeriod, string> = {
    harian: 'Hari Ini',
    mingguan: '7 Hari Terakhir',
    bulanan: 'Bulan Ini',
    tahunan: 'Tahun Ini',
  };

  return (
    <div className="space-y-6">
      {/* Hero Personal Founder */}
      <section className="bg-white border border-[#f5cee0] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <img
            src={profile?.photoUrl || FOUNDER_AVATAR_PATH}
            alt={founderName}
            referrerPolicy="no-referrer"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
            className="w-16 h-16 rounded-2xl object-cover border border-[#f5cee0] shrink-0 bg-[#fce8f1]"
          />
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#d974a2] tracking-wide">
              KELOLA · PANTAU · EVALUASI · KEMBANGKAN
            </div>
            <h2 className="text-xl md:text-2xl font-extrabold text-[#1f2937] mt-0.5">
              {getGreeting()}, {profile?.nickname || founderName}
            </h2>
            <p className="text-xs text-[#64748b] mt-1">
              {activeRegions} dari {state.regions.length} wilayah operasional aktif ·{' '}
              {state.teamMembers.length} anggota tim · Margin periode {periodLabels[period]}:{' '}
              <strong className="font-mono-tabular text-[#1f2937]">{formatRupiah(netProfit)}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-[#f4f8fc] p-1 rounded-xl border border-[#e6eff7]">
            {(['harian', 'mingguan', 'bulanan', 'tahunan'] as ReportPeriod[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer transition-colors whitespace-nowrap ${
                  period === p
                    ? 'bg-white text-[#d974a2] shadow-xs'
                    : 'text-[#64748b] hover:text-[#1f2937]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Strip KPI Utama */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#64748b]">Wilayah & Tim</span>
            <MapPin className="w-4 h-4 text-[#e88bb5]" />
          </div>
          <div className="text-xl font-extrabold text-[#1f2937] font-mono-tabular">
            {activeRegions}/{state.regions.length} Wilayah
          </div>
          <div className="text-xs text-[#64748b] mt-1 font-mono-tabular">
            {state.teamMembers.length} anggota tim terdaftar
          </div>
        </div>

        <div className="bg-white border border-[#e6eff7] rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#64748b]">Proyek & Pemesanan</span>
            <FolderKanban className="w-4 h-4 text-[#65a9dc]" />
          </div>
          <div className="text-xl font-extrabold text-[#1f2937] font-mono-tabular">
            {activeProjects} Proyek Aktif
          </div>
          <div className="text-xs text-[#64748b] mt-1 font-mono-tabular">
            {filteredOps.length} order ({periodLabels[period]}) · {totalRegionalBookings} total regional
          </div>
        </div>

        <div className="bg-white border border-[#e6eff7] rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#64748b]">
              Pemasukan ({periodLabels[period]})
            </span>
            <Wallet className="w-4 h-4 text-[#e88bb5]" />
          </div>
          <div className="text-xl font-extrabold text-[#15803d] font-mono-tabular">
            {formatRupiah(totalIncome)}
          </div>
          <div className="text-xs text-[#64748b] mt-1 font-mono-tabular">
            Pengeluaran: {formatRupiah(totalExpense)}
          </div>
        </div>

        <div className="bg-white border border-[#e6eff7] rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#64748b]">
              Ringkasan Keuntungan
            </span>
            <Briefcase className="w-4 h-4 text-[#65a9dc]" />
          </div>
          <div
            className={`text-xl font-extrabold font-mono-tabular ${
              netProfit >= 0 ? 'text-[#1f2937]' : 'text-[#b91c1c]'
            }`}
          >
            {formatRupiah(netProfit)}
          </div>
          <div className="text-xs text-[#64748b] mt-1">
            Dari {filteredTx.length} transaksi tercatat
          </div>
        </div>
      </section>

      {/* Grafik & Status Regional */}
      <section className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 bg-white border border-[#e6eff7] rounded-2xl p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#1f2937]">
                Grafik Perkembangan Keuangan Regional
              </h3>
              <p className="text-xs text-[#64748b]">
                Perbandingan pemasukan dan pengeluaran di tujuh wilayah Dampingcare
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('keuangan')}
              className="text-xs font-bold text-[#4a90c4] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              Buka Keuangan <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <DualBarSvgChart items={regionChartItems} formatVal={formatRupiah} />
        </div>

        <div className="lg:col-span-2 bg-white border border-[#e6eff7] rounded-2xl p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#1f2937]">Status Operasional Regional</h3>
              <p className="text-xs text-[#64748b]">Klik wilayah untuk membuka detail cabang</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('regional')}
              className="text-xs font-bold text-[#d974a2] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              Semua <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-[#f1f5f9]">
            {state.regions.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  onSelectRegion(r.name);
                  onNavigate('regional');
                }}
                className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#f9fcff] px-2 rounded-lg transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#1f2937]">{r.name}</div>
                  <div className="text-[11px] text-[#64748b] font-mono-tabular">
                    {r.bookingCount} pemesanan · {r.teamCount || 0} tim
                  </div>
                </div>
                <StatusText status={r.status} />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Pekerjaan, Agenda, Catatan Founder, Aktivitas */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#1f2937] flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-[#e88bb5]" />
              Pekerjaan Founder yang Harus Diselesaikan
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('catatan')}
              className="text-xs font-bold text-[#d974a2] hover:underline cursor-pointer"
            >
              Kelola
            </button>
          </div>
          {pendingFounderTasks.length === 0 ? (
            <p className="text-xs text-[#64748b] py-4">
              Semua tugas prioritas founder telah diselesaikan.
            </p>
          ) : (
            <ul className="divide-y divide-[#f1f5f9]">
              {pendingFounderTasks.slice(0, 5).map((task) => (
                <li key={task.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#1f2937] truncate">
                      {task.title}
                    </div>
                    <div className="text-[11px] text-[#64748b]">
                      {task.category || 'Umum'} · Tenggat {formatDateId(task.date)}
                    </div>
                  </div>
                  <StatusText status={task.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#1f2937] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#65a9dc]" />
              Agenda Terdekat
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('agenda')}
              className="text-xs font-bold text-[#4a90c4] hover:underline cursor-pointer"
            >
              Kalender
            </button>
          </div>
          {upcomingAgendas.length === 0 ? (
            <p className="text-xs text-[#64748b] py-4">Belum ada agenda terjadwal.</p>
          ) : (
            <ul className="divide-y divide-[#f1f5f9]">
              {upcomingAgendas.map((ev) => (
                <li key={ev.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#1f2937] truncate">{ev.title}</div>
                    <div className="text-[11px] text-[#64748b]">
                      {formatDateId(ev.date)} {ev.time ? `· ${ev.time}` : ''} · {ev.category || 'Agenda'}
                    </div>
                  </div>
                  <StatusText status={ev.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#1f2937]">Catatan Penting Founder</h3>
            <button
              type="button"
              onClick={() => onNavigate('catatan')}
              className="text-xs font-bold text-[#d974a2] hover:underline cursor-pointer"
            >
              Ruang Pribadi
            </button>
          </div>
          {pinnedNotes.length === 0 ? (
            <p className="text-xs text-[#64748b] py-4">Belum ada catatan penting yang disematkan.</p>
          ) : (
            <div className="space-y-3">
              {pinnedNotes.map((n) => (
                <div key={n.id} className="p-3 rounded-xl bg-[#fff8fb] border border-[#f5cee0]">
                  <div className="text-xs font-bold text-[#1f2937]">{n.title}</div>
                  <p className="text-xs text-[#475569] mt-1 line-clamp-2">{n.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#1f2937] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#65a9dc]" />
              Aktivitas Terbaru Sistem
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('pengaturan')}
              className="text-xs font-bold text-[#4a90c4] hover:underline cursor-pointer"
            >
              Semua Log
            </button>
          </div>
          {recentLogs.length === 0 ? (
            <p className="text-xs text-[#64748b] py-4">Belum ada riwayat aktivitas tercatat.</p>
          ) : (
            <ul className="divide-y divide-[#f1f5f9]">
              {recentLogs.map((log) => (
                <li key={log.id} className="py-2 text-xs">
                  <div className="font-semibold text-[#1f2937]">{log.action}</div>
                  <div className="text-[11px] text-[#64748b]">
                    {log.module} {log.detail ? `· ${log.detail}` : ''}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
