import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import type { AppDataState, ReportPeriod } from '../types/dampingcare';
import { downloadCsvFile, formatRupiah, triggerPrintPdf } from '../lib/exportUtils';
import { DualBarSvgChart, PageHeader, btnBlueCls, btnOutlineCls } from '../components/UiPrimitives';

export function AnalyticsPage({
  state,
  notify,
}: {
  state: AppDataState;
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [period, setPeriod] = useState<ReportPeriod>('bulanan');

  const metrics = useMemo(() => {
    const totalIncome = state.transactions
      .filter((t) => t.type === 'Pemasukan')
      .reduce((s, t) => s + t.amount, 0);
    const totalExpense = state.transactions
      .filter((t) => t.type === 'Pengeluaran')
      .reduce((s, t) => s + t.amount, 0);
    const marginPct =
      totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100) : 0;

    const opsCompleted = state.operations.filter((o) => o.status === 'Selesai').length;
    const opsRate =
      state.operations.length > 0
        ? Math.round((opsCompleted / state.operations.length) * 100)
        : 0;

    const avgProjectProgress =
      state.projects.length > 0
        ? Math.round(
            state.projects.reduce((s, p) => s + p.progress, 0) / state.projects.length,
          )
        : 0;

    const activeMembers = state.teamMembers.filter((m) => m.status === 'Aktif').length;
    const totalFollowers = state.marketingItems
      .filter((m) => m.kind === 'akun')
      .reduce((s, m) => s + (m.followers || 0), 0);

    return {
      totalIncome,
      totalExpense,
      netProfit: totalIncome - totalExpense,
      marginPct,
      opsRate,
      opsCompleted,
      avgProjectProgress,
      activeMembers,
      totalFollowers,
    };
  }, [state]);

  const handleExportSummaryCsv = () => {
    downloadCsvFile(
      `analitik-dampingcare-${period}.csv`,
      ['Wilayah', 'Status', 'Tim', 'Pemesanan', 'Pemasukan (IDR)', 'Pengeluaran (IDR)', 'Selisih Bersih (IDR)'],
      state.regions.map((r) => [
        r.name,
        r.status,
        r.teamCount || 0,
        r.bookingCount,
        r.income,
        r.expense,
        (r.income || 0) - (r.expense || 0),
      ]),
    );
    notify('success', 'Laporan analitik ringkas Excel (.csv) berhasil diunduh.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analitik dan Laporan Eksekutif"
        subtitle="Seluruh metrik dihitung langsung dari data transaksi, operasional, regional, tim, pemasaran, dan proyek Anda."
        actions={
          <>
            <div className="no-print inline-flex bg-[#f4f8fc] p-1 rounded-xl border border-[#e6eff7]">
              {(['harian', 'mingguan', 'bulanan', 'tahunan'] as ReportPeriod[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer whitespace-nowrap ${
                    period === p ? 'bg-white text-[#d974a2] shadow-xs' : 'text-[#64748b]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <button type="button" onClick={handleExportSummaryCsv} className={`${btnOutlineCls} no-print`}>
              <Download className="w-3.5 h-3.5" />
              Ekspor Excel (.csv)
            </button>
            <button type="button" onClick={triggerPrintPdf} className={`${btnBlueCls} no-print`}>
              <Printer className="w-3.5 h-3.5" />
              Cetak Laporan PDF
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#64748b]">Margin Keuangan Bersih</div>
          <div className="text-xl font-extrabold text-[#1f2937] font-mono-tabular mt-1">
            {metrics.marginPct}%
          </div>
          <div className="text-[11px] text-[#64748b] mt-1 font-mono-tabular">
            Surplus: {formatRupiah(metrics.netProfit)}
          </div>
        </div>
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#64748b]">Penyelesaian Layanan</div>
          <div className="text-xl font-extrabold text-[#4a90c4] font-mono-tabular mt-1">
            {metrics.opsRate}%
          </div>
          <div className="text-[11px] text-[#64748b] mt-1 font-mono-tabular">
            {metrics.opsCompleted} dari {state.operations.length} order selesai
          </div>
        </div>
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#64748b]">Rata-rata Progres Proyek</div>
          <div className="text-xl font-extrabold text-[#d974a2] font-mono-tabular mt-1">
            {metrics.avgProjectProgress}%
          </div>
          <div className="text-[11px] text-[#64748b] mt-1 font-mono-tabular">
            {state.projects.length} proyek terdaftar
          </div>
        </div>
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#64748b]">Kekuatan Tim & Komunitas</div>
          <div className="text-xl font-extrabold text-[#1f2937] font-mono-tabular mt-1">
            {metrics.activeMembers} SDM Aktif
          </div>
          <div className="text-[11px] text-[#64748b] mt-1 font-mono-tabular">
            {metrics.totalFollowers.toLocaleString('id-ID')} pengikut medsos tercatat
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
          <h3 className="text-sm font-bold text-[#1f2937] mb-3">
            Performa Regional: Pemasukan vs Pengeluaran ({period})
          </h3>
          <DualBarSvgChart
            items={state.regions.map((r) => ({
              label: r.name,
              valueA: r.income,
              valueB: r.expense,
            }))}
            formatVal={formatRupiah}
          />
        </div>

        <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
          <h3 className="text-sm font-bold text-[#1f2937] mb-3">
            Pencapaian Target Proyek Strategis
          </h3>
          <div className="space-y-3">
            {state.projects.map((p) => (
              <div key={p.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-bold text-[#1f2937] truncate">{p.name}</span>
                  <span className="font-mono-tabular text-[#4a90c4] font-bold">
                    {p.progress}% ({p.status})
                  </span>
                </div>
                <div className="w-full h-2 bg-[#f4f8fc] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#e88bb5] rounded-full"
                    style={{ width: `${p.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
