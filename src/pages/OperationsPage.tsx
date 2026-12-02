import React, { useMemo, useState } from 'react';
import { Edit2, Plus, Search, Trash2 } from 'lucide-react';
import { SEVEN_REGIONS, type OperationalOrder } from '../types/dampingcare';
import { addRecord, clearAllModuleData, deleteRecord, deleteRecordsBatch, updateRecord } from '../lib/firestoreRepo';
import { formatDateId } from '../lib/exportUtils';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { Modal } from '../components/Modal';
import {
  EmptyState,
  PageHeader,
  StatusText,
  btnDangerCls,
  btnOutlineCls,
  btnPinkCls,
  inputCls,
  labelCls,
} from '../components/UiPrimitives';

const SERVICE_TYPES = [
  'Pendamping Pasien Rawat Inap',
  'Homecare Lansia Harian',
  'Homecare Lansia Paket Mingguan',
  'Pendamping Kontrol Berobat',
  'Pendamping Ibu & Keluarga',
];

export function OperationsPage({
  uid,
  operations,
  notify,
}: {
  uid: string;
  operations: OperationalOrder[];
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState('Semua');
  const [serviceFilter, setServiceFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [dateFilter, setDateFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<OperationalOrder | null>(null);
  const [saving, setSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<
    | { mode: 'single'; order: OperationalOrder }
    | { mode: 'selected'; ids: string[] }
    | { mode: 'all' }
    | null
  >(null);

  const [form, setForm] = useState({
    orderCode: '',
    clientName: '',
    serviceType: SERVICE_TYPES[0],
    region: 'Solo',
    scheduleDate: new Date().toISOString().slice(0, 10),
    scheduleTime: '08:00 - 16:00',
    assignee: '',
    status: 'Terjadwal' as OperationalOrder['status'],
    fieldReport: '',
    fieldChallenges: '',
    serviceEvaluation: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return operations
      .filter((o) => {
        if (regionFilter !== 'Semua' && o.region !== regionFilter) return false;
        if (serviceFilter !== 'Semua' && o.serviceType !== serviceFilter) return false;
        if (statusFilter !== 'Semua' && o.status !== statusFilter) return false;
        if (dateFilter && o.scheduleDate !== dateFilter) return false;
        if (
          q &&
          !o.clientName.toLowerCase().includes(q) &&
          !o.orderCode.toLowerCase().includes(q) &&
          !(o.assignee || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.scheduleDate.localeCompare(a.scheduleDate));
  }, [operations, regionFilter, serviceFilter, statusFilter, dateFilter, search]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const monthPrefix = todayIso.slice(0, 7);
  const todayCount = operations.filter((o) => o.scheduleDate === todayIso).length;
  const monthCount = operations.filter((o) => o.scheduleDate.startsWith(monthPrefix)).length;
  const completedCount = operations.filter((o) => o.status === 'Selesai').length;

  const openAdd = () => {
    setEditing(null);
    setForm({
      orderCode: `DC-${Math.floor(1000 + Math.random() * 9000)}`,
      clientName: '',
      serviceType: SERVICE_TYPES[0],
      region: 'Solo',
      scheduleDate: todayIso,
      scheduleTime: '08:00 - 16:00',
      assignee: '',
      status: 'Terjadwal',
      fieldReport: '',
      fieldChallenges: '',
      serviceEvaluation: '',
    });
    setModalOpen(true);
  };

  const openEdit = (o: OperationalOrder) => {
    setEditing(o);
    setForm({
      orderCode: o.orderCode,
      clientName: o.clientName,
      serviceType: o.serviceType,
      region: o.region,
      scheduleDate: o.scheduleDate,
      scheduleTime: o.scheduleTime || '',
      assignee: o.assignee || '',
      status: o.status,
      fieldReport: o.fieldReport || '',
      fieldChallenges: o.fieldChallenges || '',
      serviceEvaluation: o.serviceEvaluation || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientName.trim() || !form.orderCode.trim()) {
      notify('error', 'Kode order dan nama klien wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateRecord(
          uid,
          'operations',
          editing.id,
          form,
          'Manajemen Operasional',
          `Memperbarui order ${form.orderCode} (${form.status})`,
        );
        notify('success', 'Data operasional berhasil diperbarui.');
      } else {
        await addRecord(
          uid,
          'operations',
          'ops',
          form,
          'Manajemen Operasional',
          `Menambah order baru ${form.orderCode} - ${form.clientName}`,
        );
        notify('success', 'Data pemesanan operasional berhasil ditambahkan.');
      }
      setModalOpen(false);
    } catch {
      notify('error', 'Gagal menyimpan data operasional.');
    } finally {
      setSaving(false);
    }
  };

  const visibleSelectedIds = useMemo(() => {
    const valid = new Set(operations.map((o) => o.id));
    return selectedIds.filter((id) => valid.has(id));
  }, [selectedIds, operations]);

  const filteredIds = useMemo(() => filtered.map((o) => o.id), [filtered]);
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
        const o = deleteDialog.order;
        await deleteRecord(
          uid,
          'operations',
          o.id,
          'Manajemen Operasional',
          `Menghapus order ${o.orderCode}`,
        );
        setSelectedIds((prev) => prev.filter((id) => id !== o.id));
        if (editing?.id === o.id) setModalOpen(false);
        notify('success', 'Data order operasional dihapus.');
      } else if (deleteDialog.mode === 'selected') {
        await deleteRecordsBatch(
          uid,
          'operations',
          deleteDialog.ids,
          'Manajemen Operasional',
          `Menghapus ${deleteDialog.ids.length} order operasional terpilih`,
        );
        setSelectedIds([]);
        notify('success', `${deleteDialog.ids.length} order terpilih berhasil dihapus.`);
      } else if (deleteDialog.mode === 'all') {
        const count = await clearAllModuleData(
          uid,
          'operations',
          'Manajemen Operasional',
          'Menghapus seluruh data order operasional',
        );
        setSelectedIds([]);
        notify('success', `${count} order operasional berhasil dihapus.`);
      }
      setDeleteDialog(null);
    } catch {
      notify('error', 'Gagal menghapus order operasional.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Manajemen Operasional & Pemesanan"
        subtitle="Pemantauan jadwal pelayanan, penugasan pelaksana, laporan lapangan, kendala, dan rekap harian/bulanan."
        actions={
          <>
            {operations.length > 0 && (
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
              Input Pemesanan Baru
            </button>
          </>
        }
      />

      {/* Rekap Harian & Bulanan */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#64748b]">Kegiatan Hari Ini</div>
          <div className="text-xl font-extrabold text-[#1f2937] font-mono-tabular mt-1">
            {todayCount} Jadwal
          </div>
        </div>
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#64748b]">Rekap Bulan Berjalan</div>
          <div className="text-xl font-extrabold text-[#4a90c4] font-mono-tabular mt-1">
            {monthCount} Pemesanan
          </div>
        </div>
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#64748b]">Pelayanan Selesai</div>
          <div className="text-xl font-extrabold text-[#15803d] font-mono-tabular mt-1">
            {completedCount} dari {operations.length} Order
          </div>
        </div>
      </div>

      {/* Filter Tanggal, Wilayah, Jenis Layanan, Status */}
      <div className="bg-white border border-[#e6eff7] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#94a3b8] absolute left-3 top-2.5" />
          <input
            className={`${inputCls} pl-9`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari klien, kode, pelaksana..."
          />
        </div>
        <input
          type="date"
          className={inputCls}
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter Tanggal"
        />
        <select
          className={inputCls}
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
        >
          <option value="Semua">Semua Wilayah</option>
          {SEVEN_REGIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <select
          className={inputCls}
          value={serviceFilter}
          onChange={(e) => setServiceFilter(e.target.value)}
        >
          <option value="Semua">Semua Jenis Layanan</option>
          {SERVICE_TYPES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          className={inputCls}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="Semua">Semua Status</option>
          {['Menunggu', 'Terjadwal', 'Berjalan', 'Selesai', 'Dibatalkan'].map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {visibleSelectedIds.length > 0 && (
        <div className="bg-[#fdecef] border border-[#f6cbd3] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold text-[#991b1b]">
            {visibleSelectedIds.length} order operasional dipilih untuk dihapus
          </span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setSelectedIds([])} className={btnOutlineCls}>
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
          title="Tidak Ada Jadwal Operasional"
          description="Belum ada data pemesanan yang sesuai filter atau tambahkan pemesanan baru."
          actionLabel="Input Pemesanan"
          onAction={openAdd}
        />
      ) : (
        <div className="bg-white border border-[#e6eff7] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#e7f3fc]/60 text-[#1f2937] font-bold border-b border-[#e6eff7]">
                <tr>
                  <th className="pl-4 pr-2 py-3 w-9">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAllFiltered}
                      aria-label="Pilih semua order yang tampil"
                      className="w-4 h-4 accent-[#e88bb5] cursor-pointer"
                    />
                  </th>
                  <th className="px-4 py-3">Kode & Jadwal</th>
                  <th className="px-4 py-3">Klien & Layanan</th>
                  <th className="px-4 py-3">Wilayah & Pelaksana</th>
                  <th className="px-4 py-3">Laporan & Kendala</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {filtered.map((o) => {
                  const isChecked = visibleSelectedIds.includes(o.id);
                  return (
                    <tr key={o.id} className={isChecked ? 'bg-[#fff5f8]' : 'hover:bg-[#f9fcff]'}>
                      <td className="pl-4 pr-2 py-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOne(o.id)}
                          aria-label={`Pilih order ${o.orderCode}`}
                          className="w-4 h-4 accent-[#e88bb5] cursor-pointer"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-mono-tabular font-bold text-[#1f2937]">{o.orderCode}</div>
                        <div className="text-[11px] text-[#64748b]">
                          {formatDateId(o.scheduleDate)} {o.scheduleTime ? `· ${o.scheduleTime}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#1f2937]">{o.clientName}</div>
                        <div className="text-[11px] text-[#4a90c4]">{o.serviceType}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#1f2937]">{o.region}</div>
                        <div className="text-[11px] text-[#64748b]">{o.assignee || 'Belum ditugaskan'}</div>
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <div className="text-[#475569] line-clamp-2">{o.fieldReport || '-'}</div>
                        {o.fieldChallenges && o.fieldChallenges !== '-' && (
                          <div className="text-[11px] text-[#b45309] mt-0.5">
                            Kendala: {o.fieldChallenges}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusText status={o.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(o)}
                            className={`${btnOutlineCls} px-2.5 py-1.5`}
                          >
                            <Edit2 className="w-3 h-3" />
                            Ubah
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteDialog({ mode: 'single', order: o })}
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
        title={editing ? `Ubah Order ${editing.orderCode}` : 'Input Pemesanan Operasional'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-2xl"
        footer={
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div>
              {editing && (
                <button
                  type="button"
                  onClick={() => setDeleteDialog({ mode: 'single', order: editing })}
                  className={btnDangerCls}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Order
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className={btnOutlineCls}>
                Batal
              </button>
              <button type="submit" form="ops-form" disabled={saving} className={btnPinkCls}>
                {saving ? 'Menyimpan...' : 'Simpan Order'}
              </button>
            </div>
          </div>
        }
      >
        <form id="ops-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Kode Pemesanan</label>
            <input
              className={inputCls}
              value={form.orderCode}
              onChange={(e) => setForm({ ...form, orderCode: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Nama Klien / Keluarga</label>
            <input
              className={inputCls}
              value={form.clientName}
              onChange={(e) => setForm({ ...form, clientName: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Jenis Layanan</label>
            <select
              className={inputCls}
              value={form.serviceType}
              onChange={(e) => setForm({ ...form, serviceType: e.target.value })}
            >
              {SERVICE_TYPES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Wilayah Pelayanan</label>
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
            </select>
          </div>
          <div>
            <label className={labelCls}>Tanggal Kegiatan</label>
            <input
              type="date"
              className={inputCls}
              value={form.scheduleDate}
              onChange={(e) => setForm({ ...form, scheduleDate: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Jam / Shift</label>
            <input
              className={inputCls}
              value={form.scheduleTime}
              onChange={(e) => setForm({ ...form, scheduleTime: e.target.value })}
              placeholder="08:00 - 16:00"
            />
          </div>
          <div>
            <label className={labelCls}>Penugasan Pelaksana</label>
            <input
              className={inputCls}
              value={form.assignee}
              onChange={(e) => setForm({ ...form, assignee: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Status Pemesanan</label>
            <select
              className={inputCls}
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as OperationalOrder['status'] })
              }
            >
              {['Menunggu', 'Terjadwal', 'Berjalan', 'Selesai', 'Dibatalkan'].map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Laporan Kegiatan Lapangan</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.fieldReport}
              onChange={(e) => setForm({ ...form, fieldReport: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Kendala Lapangan</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.fieldChallenges}
              onChange={(e) => setForm({ ...form, fieldChallenges: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Evaluasi Pelayanan</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.serviceEvaluation}
              onChange={(e) => setForm({ ...form, serviceEvaluation: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteDialog)}
        loading={deleting}
        title={
          deleteDialog?.mode === 'all'
            ? 'Hapus Semua Order Operasional'
            : deleteDialog?.mode === 'selected'
              ? 'Hapus Order Terpilih'
              : 'Hapus Order Operasional'
        }
        description={
          deleteDialog?.mode === 'all'
            ? `Anda yakin ingin menghapus seluruh ${operations.length} order operasional? Tindakan ini tidak dapat dibatalkan.`
            : deleteDialog?.mode === 'selected'
              ? `Anda yakin ingin menghapus ${deleteDialog.ids.length} order operasional terpilih?`
              : deleteDialog?.mode === 'single'
                ? `Anda yakin ingin menghapus order ${deleteDialog.order.orderCode} (${deleteDialog.order.clientName})?`
                : ''
        }
        confirmLabel={
          deleteDialog?.mode === 'all'
            ? 'Ya, Hapus Semua'
            : deleteDialog?.mode === 'selected'
              ? `Ya, Hapus ${deleteDialog.ids.length} Order`
              : 'Ya, Hapus Order'
        }
        onCancel={() => setDeleteDialog(null)}
        onConfirm={executeDelete}
      />
    </div>
  );
}
