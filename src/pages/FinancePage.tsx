import React, { useMemo, useState } from 'react';
import { Download, Edit2, Plus, Printer, Search, Trash2 } from 'lucide-react';
import { FINANCE_CATEGORIES, SEVEN_REGIONS, type FinancialTransaction } from '../types/dampingcare';
import { addRecord, clearAllModuleData, deleteRecord, deleteRecordsBatch, updateRecord } from '../lib/firestoreRepo';
import { downloadCsvFile, formatDateId, formatRupiah, triggerPrintPdf } from '../lib/exportUtils';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { Modal } from '../components/Modal';
import {
  DualBarSvgChart,
  EmptyState,
  PageHeader,
  btnBlueCls,
  btnDangerCls,
  btnOutlineCls,
  btnPinkCls,
  inputCls,
  labelCls,
} from '../components/UiPrimitives';

export function FinancePage({
  uid,
  transactions,
  notify,
}: {
  uid: string;
  transactions: FinancialTransaction[];
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [typeFilter, setTypeFilter] = useState<'Semua' | 'Pemasukan' | 'Pengeluaran'>('Semua');
  const [catFilter, setCatFilter] = useState('Semua');
  const [monthFilter, setMonthFilter] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FinancialTransaction | null>(null);
  const [saving, setSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<
    | { mode: 'single'; tx: FinancialTransaction }
    | { mode: 'selected'; ids: string[] }
    | { mode: 'all' }
    | null
  >(null);

  const [form, setForm] = useState({
    type: 'Pemasukan' as FinancialTransaction['type'],
    category: 'Pemasukan',
    date: new Date().toISOString().slice(0, 10),
    amount: 0,
    region: 'Solo',
    description: '',
    proofRef: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((t) => {
        if (typeFilter !== 'Semua' && t.type !== typeFilter) return false;
        if (catFilter !== 'Semua' && t.category !== catFilter) return false;
        if (monthFilter && !t.date.startsWith(monthFilter)) return false;
        if (
          q &&
          !(t.description || '').toLowerCase().includes(q) &&
          !t.category.toLowerCase().includes(q) &&
          !(t.proofRef || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, typeFilter, catFilter, monthFilter, search]);

  const totals = useMemo(() => {
    const income = filtered.filter((t) => t.type === 'Pemasukan').reduce((s, t) => s + t.amount, 0);
    const expense = filtered.filter((t) => t.type === 'Pengeluaran').reduce((s, t) => s + t.amount, 0);
    return { income, expense, profit: income - expense };
  }, [filtered]);

  const monthlyComparison = useMemo(() => {
    const map = new Map<string, { income: number; expense: number }>();
    for (const t of transactions) {
      const ym = t.date.slice(0, 7) || 'Lainnya';
      const curr = map.get(ym) || { income: 0, expense: 0 };
      if (t.type === 'Pemasukan') curr.income += t.amount;
      else curr.expense += t.amount;
      map.set(ym, curr);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([ym, vals]) => ({
        label: ym,
        valueA: vals.income,
        valueB: vals.expense,
      }));
  }, [transactions]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of filtered) {
      map.set(t.category, (map.get(t.category) || 0) + t.amount);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [filtered]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      type: 'Pemasukan',
      category: 'Pemasukan',
      date: new Date().toISOString().slice(0, 10),
      amount: 0,
      region: 'Solo',
      description: '',
      proofRef: '',
    });
    setModalOpen(true);
  };

  const openEdit = (t: FinancialTransaction) => {
    setEditing(t);
    setForm({
      type: t.type,
      category: t.category,
      date: t.date,
      amount: t.amount,
      region: t.region || 'Solo',
      description: t.description || '',
      proofRef: t.proofRef || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(form.amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      notify('error', 'Nominal transaksi harus lebih besar dari Rp 0.');
      return;
    }
    setSaving(true);
    const payload = { ...form, amount: numericAmount };
    try {
      if (editing) {
        await updateRecord(
          uid,
          'transactions',
          editing.id,
          payload,
          'Manajemen Keuangan',
          `Memperbarui transaksi ${payload.category}: ${formatRupiah(payload.amount)}`,
        );
        notify('success', 'Transaksi keuangan diperbarui.');
      } else {
        await addRecord(
          uid,
          'transactions',
          'tx',
          payload,
          'Manajemen Keuangan',
          `Mencatat ${payload.type} (${payload.category}): ${formatRupiah(payload.amount)}`,
        );
        notify('success', 'Transaksi baru berhasil dicatat.');
      }
      setModalOpen(false);
    } catch {
      notify('error', 'Gagal menyimpan transaksi keuangan.');
    } finally {
      setSaving(false);
    }
  };

  const visibleSelectedIds = useMemo(() => {
    const valid = new Set(transactions.map((t) => t.id));
    return selectedIds.filter((id) => valid.has(id));
  }, [selectedIds, transactions]);

  const filteredIds = useMemo(() => filtered.map((t) => t.id), [filtered]);
  const allFilteredSelected =
    filteredIds.length > 0 && filteredIds.every((id) => visibleSelectedIds.includes(id));

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredIds);
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const executeDelete = async () => {
    if (!deleteDialog) return;
    setDeleting(true);
    try {
      if (deleteDialog.mode === 'single') {
        const t = deleteDialog.tx;
        await deleteRecord(
          uid,
          'transactions',
          t.id,
          'Manajemen Keuangan',
          `Menghapus transaksi ${t.category} (${formatRupiah(t.amount)})`,
        );
        setSelectedIds((prev) => prev.filter((id) => id !== t.id));
        if (editing?.id === t.id) setModalOpen(false);
        notify('success', 'Transaksi berhasil dihapus.');
      } else if (deleteDialog.mode === 'selected') {
        const ids = deleteDialog.ids;
        await deleteRecordsBatch(
          uid,
          'transactions',
          ids,
          'Manajemen Keuangan',
          `Menghapus ${ids.length} transaksi keuangan terpilih`,
        );
        setSelectedIds([]);
        notify('success', `${ids.length} transaksi terpilih berhasil dihapus.`);
      } else if (deleteDialog.mode === 'all') {
        const count = await clearAllModuleData(
          uid,
          'transactions',
          'Manajemen Keuangan',
          'Menghapus seluruh transaksi keuangan',
        );
        setSelectedIds([]);
        notify('success', `${count} transaksi keuangan berhasil dihapus.`);
      }
      setDeleteDialog(null);
    } catch {
      notify('error', 'Gagal menghapus transaksi keuangan.');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsvFile(
      'laporan-keuangan-dampingcare.csv',
      ['Tanggal', 'Jenis', 'Kategori', 'Wilayah', 'Nominal (IDR)', 'Keterangan', 'Bukti/Referensi'],
      filtered.map((t) => [
        t.date,
        t.type,
        t.category,
        t.region || '-',
        t.amount,
        t.description || '-',
        t.proofRef || '-',
      ]),
    );
    notify('success', 'Laporan keuangan Excel (.csv) berhasil diunduh.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Manajemen Keuangan & Laba Rugi"
        subtitle="Seluruh perhitungan pemasukan, pengeluaran, alokasi pos, dan laba rugi dihitung otomatis dari transaksi nyata."
        actions={
          <>
            <button type="button" onClick={handleExportCsv} className={btnOutlineCls}>
              <Download className="w-3.5 h-3.5" />
              Ekspor Excel (.csv)
            </button>
            <button type="button" onClick={triggerPrintPdf} className={btnBlueCls}>
              <Printer className="w-3.5 h-3.5" />
              Cetak PDF
            </button>
            {transactions.length > 0 && (
              <button
                type="button"
                onClick={() => setDeleteDialog({ mode: 'all' })}
                className={btnDangerCls}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus Semua
              </button>
            )}
            <button type="button" onClick={openAdd} className={btnPinkCls}>
              <Plus className="w-3.5 h-3.5" />
              Input Transaksi
            </button>
          </>
        }
      />

      {/* Ringkasan Laba Rugi Otomatis */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#64748b]">Total Pemasukan</div>
          <div className="text-xl font-extrabold text-[#15803d] font-mono-tabular mt-1">
            {formatRupiah(totals.income)}
          </div>
        </div>
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#64748b]">Total Pengeluaran & Alokasi</div>
          <div className="text-xl font-extrabold text-[#b91c1c] font-mono-tabular mt-1">
            {formatRupiah(totals.expense)}
          </div>
        </div>
        <div className="bg-white border border-[#f5cee0] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#64748b]">Laba / Rugi Bersih (Otomatis)</div>
          <div
            className={`text-xl font-extrabold font-mono-tabular mt-1 ${
              totals.profit >= 0 ? 'text-[#1f2937]' : 'text-[#b91c1c]'
            }`}
          >
            {formatRupiah(totals.profit)}
          </div>
        </div>
      </div>

      {/* Grafik Perbandingan & Rekap Kategori */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white border border-[#e6eff7] rounded-2xl p-5">
          <h3 className="text-sm font-bold text-[#1f2937] mb-3">
            Perbandingan Pemasukan & Pengeluaran Antarperiode (Bulanan)
          </h3>
          <DualBarSvgChart items={monthlyComparison} formatVal={formatRupiah} />
        </div>
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
          <h3 className="text-sm font-bold text-[#1f2937] mb-3">Rekap Per Kategori</h3>
          <div className="space-y-2.5">
            {categoryBreakdown.length === 0 ? (
              <p className="text-xs text-[#64748b]">Belum ada data kategori.</p>
            ) : (
              categoryBreakdown.map(([cat, amt]) => (
                <div key={cat} className="flex items-center justify-between text-xs border-b border-[#f1f5f9] pb-2">
                  <span className="font-semibold text-[#334155]">{cat}</span>
                  <span className="font-mono-tabular font-bold text-[#1f2937]">
                    {formatRupiah(amt)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Filter Transaksi */}
      <div className="no-print bg-white border border-[#e6eff7] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#94a3b8] absolute left-3 top-2.5" />
          <input
            className={`${inputCls} pl-9`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari keterangan atau bukti..."
          />
        </div>
        <select
          className={inputCls}
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
        >
          <option value="Semua">Semua Jenis (Masuk & Keluar)</option>
          <option value="Pemasukan">Pemasukan</option>
          <option value="Pengeluaran">Pengeluaran</option>
        </select>
        <select
          className={inputCls}
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
        >
          <option value="Semua">Semua Kategori Keuangan</option>
          {FINANCE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          type="month"
          className={inputCls}
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          aria-label="Filter Bulan"
        />
      </div>

      {visibleSelectedIds.length > 0 && (
        <div className="no-print bg-[#fdecef] border border-[#f6cbd3] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold text-[#991b1b]">
            {visibleSelectedIds.length} transaksi dipilih untuk dihapus
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className={btnOutlineCls}
            >
              Batal Pilih
            </button>
            <button
              type="button"
              onClick={() => setDeleteDialog({ mode: 'selected', ids: visibleSelectedIds })}
              className={btnDangerCls}
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus Terpilih ({visibleSelectedIds.length})
            </button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title="Belum Ada Transaksi"
          description="Catat pemasukan layanan atau pos pengeluaran operasional untuk melihat rekap otomatis."
          actionLabel="Input Transaksi Pertama"
          onAction={openAdd}
        />
      ) : (
        <div className="bg-white border border-[#e6eff7] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#e7f3fc]/60 text-[#1f2937] font-bold border-b border-[#e6eff7]">
                <tr>
                  <th className="pl-4 pr-2 py-3 w-9 no-print">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAllFiltered}
                      aria-label="Pilih semua transaksi yang tampil"
                      className="w-4 h-4 accent-[#e88bb5] cursor-pointer"
                    />
                  </th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Jenis & Kategori</th>
                  <th className="px-4 py-3">Wilayah</th>
                  <th className="px-4 py-3">Keterangan & Bukti</th>
                  <th className="px-4 py-3 text-right">Nominal</th>
                  <th className="px-4 py-3 text-right no-print">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {filtered.map((t) => {
                  const isChecked = visibleSelectedIds.includes(t.id);
                  return (
                    <tr key={t.id} className={isChecked ? 'bg-[#fff5f8]' : 'hover:bg-[#f9fcff]'}>
                      <td className="pl-4 pr-2 py-3 no-print">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOne(t.id)}
                          aria-label={`Pilih transaksi ${t.description || t.category}`}
                          className="w-4 h-4 accent-[#e88bb5] cursor-pointer"
                        />
                      </td>
                      <td className="px-4 py-3 font-mono-tabular whitespace-nowrap">
                        {formatDateId(t.date)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#1f2937]">{t.category}</div>
                        <div
                          className={`text-[11px] font-semibold ${
                            t.type === 'Pemasukan' ? 'text-[#15803d]' : 'text-[#b91c1c]'
                          }`}
                        >
                          {t.type}
                        </div>
                      </td>
                      <td className="px-4 py-3">{t.region || '-'}</td>
                      <td className="px-4 py-3 max-w-sm">
                        <div className="text-[#334155]">{t.description || '-'}</div>
                        {t.proofRef && (
                          <div className="text-[11px] font-mono-tabular text-[#64748b]">
                            Bukti: {t.proofRef}
                          </div>
                        )}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono-tabular font-bold whitespace-nowrap ${
                          t.type === 'Pemasukan' ? 'text-[#15803d]' : 'text-[#b91c1c]'
                        }`}
                      >
                        {t.type === 'Pemasukan' ? '+' : '-'} {formatRupiah(t.amount)}
                      </td>
                      <td className="px-4 py-3 text-right no-print">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(t)}
                            className={`${btnOutlineCls} px-2.5 py-1.5`}
                          >
                            <Edit2 className="w-3 h-3" />
                            Ubah
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteDialog({ mode: 'single', tx: t })}
                            className={btnDangerCls}
                          >
                            <Trash2 className="w-3 h-3" />
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Ubah Transaksi Keuangan' : 'Input Transaksi Keuangan'}
        onClose={() => setModalOpen(false)}
        footer={
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div>
              {editing && (
                <button
                  type="button"
                  onClick={() => setDeleteDialog({ mode: 'single', tx: editing })}
                  className={btnDangerCls}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Transaksi
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className={btnOutlineCls}>
                Batal
              </button>
              <button type="submit" form="finance-form" disabled={saving} className={btnPinkCls}>
                {saving ? 'Menyimpan...' : 'Simpan Transaksi'}
              </button>
            </div>
          </div>
        }
      >
        <form id="finance-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className={labelCls}>Jenis Transaksi</label>
            <select
              className={inputCls}
              value={form.type}
              onChange={(e) => {
                const tp = e.target.value as FinancialTransaction['type'];
                setForm({
                  ...form,
                  type: tp,
                  category: tp === 'Pemasukan' ? 'Pemasukan' : 'Biaya Operasional',
                });
              }}
            >
              <option value="Pemasukan">Pemasukan</option>
              <option value="Pengeluaran">Pengeluaran</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Kategori Keuangan</label>
            <select
              className={inputCls}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {FINANCE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Tanggal Transaksi</label>
            <input
              type="date"
              className={inputCls}
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Nominal (Rp)</label>
            <input
              type="number"
              min={1}
              className={inputCls}
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Wilayah Terkait</label>
            <select
              className={inputCls}
              value={form.region}
              onChange={(e) => setForm({ ...form, region: e.target.value })}
            >
              {SEVEN_REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
              <option value="Pusat">Pusat (Lintas Wilayah)</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Nomor Bukti / Referensi</label>
            <input
              className={inputCls}
              value={form.proofRef}
              onChange={(e) => setForm({ ...form, proofRef: e.target.value })}
              placeholder="INV-DC-... atau URL bukti"
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Keterangan Transaksi</label>
            <textarea
              className={inputCls}
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteDialog)}
        loading={deleting}
        title={
          deleteDialog?.mode === 'all'
            ? 'Hapus Semua Transaksi Keuangan'
            : deleteDialog?.mode === 'selected'
              ? 'Hapus Transaksi Terpilih'
              : 'Hapus Transaksi Keuangan'
        }
        description={
          deleteDialog?.mode === 'all'
            ? `Anda yakin ingin menghapus seluruh ${transactions.length} transaksi keuangan? Laba rugi akan otomatis terhitung ulang dari transaksi yang tersisa (Rp 0).`
            : deleteDialog?.mode === 'selected'
              ? `Anda yakin ingin menghapus ${deleteDialog.ids.length} transaksi keuangan yang dipilih? Tindakan ini tidak dapat dibatalkan.`
              : deleteDialog?.mode === 'single'
                ? `Anda yakin ingin menghapus transaksi "${deleteDialog.tx.category} — ${deleteDialog.tx.description || formatDateId(deleteDialog.tx.date)}" senilai ${formatRupiah(deleteDialog.tx.amount)}?`
                : ''
        }
        confirmLabel={
          deleteDialog?.mode === 'all'
            ? 'Ya, Hapus Semua'
            : deleteDialog?.mode === 'selected'
              ? `Ya, Hapus ${deleteDialog.ids.length} Data`
              : 'Ya, Hapus Transaksi'
        }
        onCancel={() => setDeleteDialog(null)}
        onConfirm={executeDelete}
      />
    </div>
  );
}
