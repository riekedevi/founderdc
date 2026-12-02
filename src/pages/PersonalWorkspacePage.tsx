import React, { useMemo, useState } from 'react';
import { CheckSquare, Edit2, Pin, Plus, Search, Square, Trash2 } from 'lucide-react';
import type { WorkspaceItem, WorkspaceKind } from '../types/dampingcare';
import { addRecord, deleteRecord, deleteRecordsBatch, updateRecord } from '../lib/firestoreRepo';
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

const WORKSPACE_TABS: Array<{ id: 'semua' | WorkspaceKind; label: string }> = [
  { id: 'semua', label: 'Semua Ruang Pribadi' },
  { id: 'tugas_founder', label: 'Pekerjaan Pribadi' },
  { id: 'catatan', label: 'Catatan Pribadi' },
  { id: 'ide', label: 'Brainstorming & Bank Ide' },
  { id: 'refleksi', label: 'Jurnal Refleksi' },
  { id: 'rapat', label: 'Catatan Rapat' },
  { id: 'keputusan', label: 'Riwayat Keputusan' },
  { id: 'target', label: 'Target Mingguan/Bulanan/Tahunan' },
  { id: 'pengembangan_diri', label: 'Pengembangan Diri' },
];

export function PersonalWorkspacePage({
  uid,
  items,
  notify,
}: {
  uid: string;
  items: WorkspaceItem[];
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [tab, setTab] = useState<'semua' | WorkspaceKind>('semua');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WorkspaceItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<
    | { mode: 'single'; item: WorkspaceItem }
    | { mode: 'allFiltered'; ids: string[] }
    | null
  >(null);

  const [form, setForm] = useState({
    kind: 'catatan' as WorkspaceKind,
    title: '',
    category: 'Umum',
    date: new Date().toISOString().slice(0, 10),
    time: '',
    status: 'Aktif',
    content: '',
    pinned: false,
  });

  const personalItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((w) => w.kind !== 'agenda')
      .filter((w) => {
        if (tab !== 'semua' && w.kind !== tab) return false;
        if (
          q &&
          !w.title.toLowerCase().includes(q) &&
          !(w.content || '').toLowerCase().includes(q) &&
          !(w.category || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [items, tab, search]);

  const openAdd = () => {
    const defaultKind: WorkspaceKind = tab === 'semua' ? 'catatan' : tab;
    setEditing(null);
    setForm({
      kind: defaultKind,
      title: '',
      category: defaultKind === 'target' ? 'Target Bulanan' : 'Pribadi Founder',
      date: new Date().toISOString().slice(0, 10),
      time: '',
      status: defaultKind === 'tugas_founder' ? 'Belum Selesai' : 'Aktif',
      content: '',
      pinned: false,
    });
    setModalOpen(true);
  };

  const openEdit = (w: WorkspaceItem) => {
    setEditing(w);
    setForm({
      kind: w.kind,
      title: w.title,
      category: w.category || '',
      date: w.date || '',
      time: w.time || '',
      status: w.status,
      content: w.content || '',
      pinned: Boolean(w.pinned),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      notify('error', 'Judul wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateRecord(
          uid,
          'workspaceItems',
          editing.id,
          form,
          'Ruang Kerja Pribadi',
          `Memperbarui ${form.kind}: ${form.title}`,
        );
        notify('success', 'Item ruang kerja pribadi diperbarui.');
      } else {
        await addRecord(
          uid,
          'workspaceItems',
          'wrk',
          form,
          'Ruang Kerja Pribadi',
          `Menambah ${form.kind}: ${form.title}`,
        );
        notify('success', 'Item ruang kerja pribadi disimpan.');
      }
      setModalOpen(false);
    } catch {
      notify('error', 'Gagal menyimpan ruang kerja pribadi.');
    } finally {
      setSaving(false);
    }
  };

  const toggleDone = async (w: WorkspaceItem) => {
    const nextStatus = w.status === 'Selesai' ? 'Belum Selesai' : 'Selesai';
    try {
      await updateRecord(uid, 'workspaceItems', w.id, { status: nextStatus, pinned: Boolean(w.pinned) });
    } catch {
      notify('error', 'Gagal mengubah status tugas.');
    }
  };

  const togglePin = async (w: WorkspaceItem) => {
    try {
      await updateRecord(uid, 'workspaceItems', w.id, { status: w.status, pinned: !w.pinned });
    } catch {
      notify('error', 'Gagal menyematkan catatan.');
    }
  };

  const executeDelete = async () => {
    if (!deleteDialog) return;
    setDeleting(true);
    try {
      if (deleteDialog.mode === 'single') {
        const w = deleteDialog.item;
        await deleteRecord(
          uid,
          'workspaceItems',
          w.id,
          'Ruang Kerja Pribadi',
          `Menghapus ${w.title}`,
        );
        if (editing?.id === w.id) setModalOpen(false);
        notify('success', 'Item ruang kerja dihapus.');
      } else {
        await deleteRecordsBatch(
          uid,
          'workspaceItems',
          deleteDialog.ids,
          'Ruang Kerja Pribadi',
          `Menghapus ${deleteDialog.ids.length} item catatan & ide`,
        );
        notify('success', `${deleteDialog.ids.length} item ruang kerja dihapus.`);
      }
      setDeleteDialog(null);
    } catch {
      notify('error', 'Gagal menghapus item ruang kerja.');
    } finally {
      setDeleting(false);
    }
  };

  const kindLabel = (k: WorkspaceKind) =>
    WORKSPACE_TABS.find((t) => t.id === k)?.label || k;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Ruang Kerja Pribadi Founder (Catatan & Ide)"
        subtitle="Area privat Founder yang terpisah dari operasional tim: daftar tugas pribadi, brainstorming, refleksi, keputusan, & target."
        actions={
          <>
            {personalItems.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setDeleteDialog({
                    mode: 'allFiltered',
                    ids: personalItems.map((i) => i.id),
                  })
                }
                className={btnDangerCls}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus Semua ({personalItems.length})
              </button>
            )}
            <button type="button" onClick={openAdd} className={btnPinkCls}>
              <Plus className="w-3.5 h-3.5" />
              Tambah ke Ruang Pribadi
            </button>
          </>
        }
      />

      <div className="bg-white border border-[#e6eff7] rounded-2xl p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#94a3b8] absolute left-3 top-2.5" />
          <input
            className={`${inputCls} pl-9`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari catatan, bank ide, notulensi rapat, atau riwayat keputusan..."
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {WORKSPACE_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'bg-[#fce8f1] border-[#e88bb5] text-[#c24d84]'
                  : 'bg-[#fafcff] border-[#e6eff7] text-[#475569] hover:border-[#91c9f4]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {personalItems.length === 0 ? (
        <EmptyState
          title="Ruang Kerja Pribadi Masih Kosong"
          description="Simpan catatan strategis, ide layanan baru, jurnal refleksi, atau keputusan penting Founder di sini."
          actionLabel="Buat Catatan / Ide"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {personalItems.map((w) => (
            <div
              key={w.id}
              className={`bg-white border rounded-2xl p-5 flex flex-col justify-between gap-3 ${
                w.pinned ? 'border-[#e88bb5]' : 'border-[#e6eff7]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-bold text-[#4a90c4]">
                    {kindLabel(w.kind)} {w.category ? `· ${w.category}` : ''}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => togglePin(w)}
                      title={w.pinned ? 'Lepas Sematan' : 'Sematkan ke Dashboard'}
                      className={`cursor-pointer ${
                        w.pinned ? 'text-[#d974a2]' : 'text-[#94a3b8] hover:text-[#d974a2]'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <StatusText status={w.status} />
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  {w.kind === 'tugas_founder' && (
                    <button
                      type="button"
                      onClick={() => toggleDone(w)}
                      className="mt-0.5 cursor-pointer"
                    >
                      {w.status === 'Selesai' ? (
                        <CheckSquare className="w-4 h-4 text-[#15803d]" />
                      ) : (
                        <Square className="w-4 h-4 text-[#94a3b8]" />
                      )}
                    </button>
                  )}
                  <h3
                    className={`text-sm font-extrabold text-[#1f2937] ${
                      w.status === 'Selesai' ? 'line-through text-[#94a3b8]' : ''
                    }`}
                  >
                    {w.title}
                  </h3>
                </div>

                {w.content && (
                  <p className="text-xs text-[#475569] mt-2 whitespace-pre-line leading-relaxed">
                    {w.content}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-[#f1f5f9] flex items-center justify-between gap-2 text-[11px] text-[#64748b]">
                <span className="font-mono-tabular">{formatDateId(w.date)}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(w)}
                    className={`${btnOutlineCls} px-2.5 py-1.5`}
                  >
                    <Edit2 className="w-3 h-3" />
                    Ubah
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteDialog({ mode: 'single', item: w })}
                    className={btnDangerCls}
                  >
                    <Trash2 className="w-3 h-3" />
                    Hapus
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Ubah Item Ruang Pribadi' : 'Tambah ke Ruang Kerja Pribadi'}
        onClose={() => setModalOpen(false)}
        footer={
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div>
              {editing && (
                <button
                  type="button"
                  onClick={() => setDeleteDialog({ mode: 'single', item: editing })}
                  className={btnDangerCls}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Item
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className={btnOutlineCls}>
                Batal
              </button>
              <button type="submit" form="ws-form" disabled={saving} className={btnPinkCls}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        }
      >
        <form id="ws-form" onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Jenis Ruang Pribadi</label>
              <select
                className={inputCls}
                value={form.kind}
                onChange={(e) => setForm({ ...form, kind: e.target.value as WorkspaceKind })}
              >
                {WORKSPACE_TABS.filter((t) => t.id !== 'semua').map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Subkategori / Label (Target Mingguan/Bulanan/Tahunan)</label>
              <input
                className={inputCls}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Judul</label>
            <input
              className={inputCls}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Tanggal</label>
              <input
                type="date"
                className={inputCls}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <input
                className={inputCls}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                placeholder="Aktif / Belum Selesai / Selesai / Disepakati"
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Isi Catatan / Refleksi / Keputusan</label>
            <textarea
              className={inputCls}
              rows={5}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={form.pinned}
              onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
              className="w-4 h-4 accent-[#e88bb5]"
            />
            Sematkan ke Dashboard Utama Founder
          </label>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteDialog)}
        loading={deleting}
        title={
          deleteDialog?.mode === 'allFiltered'
            ? 'Hapus Item Ruang Kerja'
            : 'Hapus Item Ruang Kerja'
        }
        description={
          deleteDialog?.mode === 'allFiltered'
            ? `Anda yakin ingin menghapus ${deleteDialog.ids.length} catatan/tugas/ide yang sedang ditampilkan?`
            : deleteDialog?.mode === 'single'
              ? `Anda yakin ingin menghapus "${deleteDialog.item.title}"?`
              : ''
        }
        confirmLabel={
          deleteDialog?.mode === 'allFiltered'
            ? `Ya, Hapus ${deleteDialog.ids.length} Item`
            : 'Ya, Hapus Item'
        }
        onCancel={() => setDeleteDialog(null)}
        onConfirm={executeDelete}
      />
    </div>
  );
}
