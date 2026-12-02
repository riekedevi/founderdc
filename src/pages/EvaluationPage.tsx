import React, { useMemo, useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import type { AppDataState, BusinessRecord, RegionalBranch } from '../types/dampingcare';
import { addRecord, deleteRecord, updateRecord } from '../lib/firestoreRepo';
import { formatRupiah } from '../lib/exportUtils';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { Modal } from '../components/Modal';
import {
  PageHeader,
  StatusText,
  btnDangerCls,
  btnOutlineCls,
  btnPinkCls,
  inputCls,
  labelCls,
} from '../components/UiPrimitives';

export function EvaluationPage({
  uid,
  state,
  notify,
}: {
  uid: string;
  state: AppDataState;
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BusinessRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BusinessRecord | null>(null);

  // State untuk edit & hapus pada Ringkasan Kendala & Evaluasi 7 Wilayah
  const [editingRegion, setEditingRegion] = useState<RegionalBranch | null>(null);
  const [regionForm, setRegionForm] = useState({ evaluation: '', challenges: '' });
  const [savingRegion, setSavingRegion] = useState(false);
  const [regionDeleteDialog, setRegionDeleteDialog] = useState<
    | { mode: 'single'; region: RegionalBranch }
    | { mode: 'clear_all_notes' }
    | null
  >(null);
  const [deletingRegion, setDeletingRegion] = useState(false);

  const [form, setForm] = useState({
    subCategory: 'Evaluasi Perkembangan Bisnis',
    title: '',
    summary: '',
    status: 'Aktif' as BusinessRecord['status'],
    targetDate: new Date().toISOString().slice(0, 10),
    pic: 'Founder',
  });

  const evalRecords = useMemo(
    () =>
      state.businessRecords.filter(
        (b) =>
          b.subCategory === 'Evaluasi Perkembangan Bisnis' ||
          b.subCategory === 'Pengembangan Layanan' ||
          b.subCategory === 'Strategi Pengembangan',
      ),
    [state.businessRecords],
  );

  const regionsWithNotes = useMemo(
    () =>
      state.regions.filter(
        (r) => Boolean((r.evaluation || '').trim()) || Boolean((r.challenges || '').trim()),
      ),
    [state.regions],
  );

  const openAdd = () => {
    setEditing(null);
    setForm({
      subCategory: 'Evaluasi Perkembangan Bisnis',
      title: '',
      summary: '',
      status: 'Aktif',
      targetDate: new Date().toISOString().slice(0, 10),
      pic: 'Founder',
    });
    setModalOpen(true);
  };

  const openEdit = (b: BusinessRecord) => {
    setEditing(b);
    setForm({
      subCategory: b.subCategory,
      title: b.title,
      summary: b.summary,
      status: b.status,
      targetDate: b.targetDate || '',
      pic: b.pic || 'Founder',
    });
    setModalOpen(true);
  };

  const openEditRegion = (r: RegionalBranch) => {
    setEditingRegion(r);
    setRegionForm({
      evaluation: r.evaluation || '',
      challenges: r.challenges || '',
    });
  };

  const handleSaveRegion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRegion) return;
    setSavingRegion(true);
    try {
      await updateRecord(
        uid,
        'regions',
        editingRegion.id,
        {
          evaluation: regionForm.evaluation.trim().slice(0, 2000),
          challenges: regionForm.challenges.trim().slice(0, 2000),
        },
        'Evaluasi & Pengembangan',
        `Memperbarui kendala & evaluasi wilayah ${editingRegion.name}`,
      );
      setEditingRegion(null);
      notify('success', `Kendala & evaluasi wilayah ${editingRegion.name} diperbarui.`);
    } catch {
      notify('error', 'Gagal memperbarui kendala & evaluasi wilayah.');
    } finally {
      setSavingRegion(false);
    }
  };

  const handleClearRegionNotes = async (r: RegionalBranch) => {
    setDeletingRegion(true);
    try {
      await updateRecord(
        uid,
        'regions',
        r.id,
        { evaluation: '', challenges: '' },
        'Evaluasi & Pengembangan',
        `Menghapus catatan kendala & evaluasi wilayah ${r.name}`,
      );
      setRegionDeleteDialog(null);
      notify('success', `Catatan kendala & evaluasi wilayah ${r.name} dihapus.`);
    } catch {
      notify('error', 'Gagal menghapus catatan kendala & evaluasi wilayah.');
    } finally {
      setDeletingRegion(false);
    }
  };

  const handleDeleteRegionRecord = async (r: RegionalBranch) => {
    setDeletingRegion(true);
    try {
      await deleteRecord(
        uid,
        'regions',
        r.id,
        'Manajemen Regional',
        `Menghapus wilayah ${r.name} dari Ringkasan Evaluasi`,
      );
      if (editingRegion?.id === r.id) setEditingRegion(null);
      setRegionDeleteDialog(null);
      notify('success', `Wilayah ${r.name} dihapus dari daftar.`);
    } catch {
      notify('error', 'Gagal menghapus data wilayah.');
    } finally {
      setDeletingRegion(false);
    }
  };

  const handleClearAllRegionNotes = async () => {
    setDeletingRegion(true);
    try {
      await Promise.all(
        regionsWithNotes.map((r) =>
          updateRecord(uid, 'regions', r.id, { evaluation: '', challenges: '' }),
        ),
      );
      setRegionDeleteDialog(null);
      notify(
        'success',
        `Catatan kendala & evaluasi pada ${regionsWithNotes.length} wilayah berhasil dihapus.`,
      );
    } catch {
      notify('error', 'Gagal menghapus seluruh catatan kendala & evaluasi wilayah.');
    } finally {
      setDeletingRegion(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      notify('error', 'Judul evaluasi wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateRecord(
          uid,
          'businessRecords',
          editing.id,
          form,
          'Evaluasi & Pengembangan',
          `Memperbarui evaluasi: ${form.title}`,
        );
        notify('success', 'Evaluasi berhasil diperbarui.');
      } else {
        await addRecord(
          uid,
          'businessRecords',
          'biz',
          form,
          'Evaluasi & Pengembangan',
          `Menambah evaluasi baru: ${form.title}`,
        );
        notify('success', 'Evaluasi baru ditambahkan.');
      }
      setModalOpen(false);
    } catch {
      notify('error', 'Gagal menyimpan evaluasi.');
    } finally {
      setSaving(false);
    }
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteRecord(
        uid,
        'businessRecords',
        deleteTarget.id,
        'Evaluasi & Pengembangan',
        `Menghapus evaluasi: ${deleteTarget.title}`,
      );
      if (editing?.id === deleteTarget.id) setModalOpen(false);
      setDeleteTarget(null);
      notify('success', 'Catatan evaluasi dihapus.');
    } catch {
      notify('error', 'Gagal menghapus evaluasi.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Evaluasi dan Pengembangan Bisnis"
        subtitle="Tinjauan berkala kinerja 7 wilayah, proyek strategis, layanan, serta rencana peningkatan mutu."
        actions={
          <button type="button" onClick={openAdd} className={btnPinkCls}>
            <Plus className="w-3.5 h-3.5" />
            Catat Evaluasi Baru
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1f2937]">
              Ringkasan Kendala & Evaluasi 7 Wilayah
            </h3>
            {regionsWithNotes.length > 0 && (
              <button
                type="button"
                onClick={() => setRegionDeleteDialog({ mode: 'clear_all_notes' })}
                className={`${btnDangerCls} px-2.5 py-1 text-[11px]`}
              >
                <Trash2 className="w-3 h-3" />
                Hapus Semua Catatan
              </button>
            )}
          </div>
          {state.regions.length === 0 ? (
            <p className="text-xs text-[#64748b]">
              Belum ada data wilayah terdaftar.
            </p>
          ) : (
            <div className="space-y-3">
              {state.regions.map((r) => (
                <div key={r.id} className="p-3.5 rounded-xl border border-[#e6eff7] bg-[#fafcff]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#1f2937]">{r.name}</span>
                    <span className="font-mono-tabular text-[11px] text-[#4a90c4] font-bold">
                      Net: {formatRupiah((r.income || 0) - (r.expense || 0))}
                    </span>
                  </div>
                  <div className="text-xs text-[#475569] mt-1">
                    <strong>Evaluasi:</strong> {r.evaluation || '-'}
                  </div>
                  <div className="text-[11px] text-[#b45309] mt-0.5">
                    <strong>Kendala:</strong> {r.challenges || '-'}
                  </div>
                  <div className="pt-2.5 mt-2.5 border-t border-[#e6eff7] flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditRegion(r)}
                      className={`${btnOutlineCls} px-2.5 py-1 text-[11px]`}
                    >
                      <Edit2 className="w-3 h-3" />
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => setRegionDeleteDialog({ mode: 'single', region: r })}
                      className={`${btnDangerCls} px-2.5 py-1 text-[11px]`}
                    >
                      <Trash2 className="w-3 h-3" />
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3">
          {evalRecords.map((b) => (
            <div key={b.id} className="bg-white border border-[#e6eff7] rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#d974a2]">{b.subCategory}</span>
                <StatusText status={b.status} />
              </div>
              <h4 className="text-sm font-extrabold text-[#1f2937]">{b.title}</h4>
              <p className="text-xs text-[#475569] whitespace-pre-line">{b.summary}</p>
              <div className="pt-2 border-t border-[#f1f5f9] flex items-center justify-between text-[11px] text-[#64748b]">
                <span>Target: {b.targetDate || '-'}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(b)}
                    className={`${btnOutlineCls} px-2.5 py-1.5`}
                  >
                    <Edit2 className="w-3 h-3" />
                    Ubah
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(b)}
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
      </div>

      <Modal
        open={modalOpen}
        title={editing ? 'Ubah Catatan Evaluasi' : 'Tambah Evaluasi & Pengembangan'}
        onClose={() => setModalOpen(false)}
        footer={
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div>
              {editing && (
                <button
                  type="button"
                  onClick={() => setDeleteTarget(editing)}
                  className={btnDangerCls}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Evaluasi
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className={btnOutlineCls}>
                Batal
              </button>
              <button type="submit" form="eval-form" disabled={saving} className={btnPinkCls}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        }
      >
        <form id="eval-form" onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className={labelCls}>Fokus Evaluasi</label>
            <select
              className={inputCls}
              value={form.subCategory}
              onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
            >
              <option value="Evaluasi Perkembangan Bisnis">Evaluasi Perkembangan Bisnis</option>
              <option value="Strategi Pengembangan">Strategi Pengembangan</option>
              <option value="Pengembangan Layanan">Pengembangan Layanan</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Judul Evaluasi</label>
            <input
              className={inputCls}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Status</label>
              <select
                className={inputCls}
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as BusinessRecord['status'] })
                }
              >
                <option value="Aktif">Aktif</option>
                <option value="Review">Review</option>
                <option value="Selesai">Selesai</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Tanggal Target Tindak Lanjut</label>
              <input
                type="date"
                className={inputCls}
                value={form.targetDate}
                onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Temuan, Skor, & Rencana Pengembangan</label>
            <textarea
              className={inputCls}
              rows={4}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              required
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editingRegion)}
        title={
          editingRegion
            ? `Ubah Kendala & Evaluasi — Wilayah ${editingRegion.name}`
            : 'Ubah Kendala & Evaluasi Wilayah'
        }
        onClose={() => setEditingRegion(null)}
        footer={
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div>
              {editingRegion && (
                <button
                  type="button"
                  onClick={() =>
                    setRegionDeleteDialog({ mode: 'single', region: editingRegion })
                  }
                  className={btnDangerCls}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditingRegion(null)}
                className={btnOutlineCls}
              >
                Batal
              </button>
              <button
                type="submit"
                form="region-eval-form"
                disabled={savingRegion}
                className={btnPinkCls}
              >
                {savingRegion ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        }
      >
        <form id="region-eval-form" onSubmit={handleSaveRegion} className="space-y-3.5">
          <div>
            <label className={labelCls}>Evaluasi Wilayah</label>
            <textarea
              className={inputCls}
              rows={3}
              value={regionForm.evaluation}
              onChange={(e) => setRegionForm({ ...regionForm, evaluation: e.target.value })}
              placeholder="Catat hasil evaluasi kinerja wilayah..."
            />
          </div>
          <div>
            <label className={labelCls}>Kendala Wilayah</label>
            <textarea
              className={inputCls}
              rows={3}
              value={regionForm.challenges}
              onChange={(e) => setRegionForm({ ...regionForm, challenges: e.target.value })}
              placeholder="Catat kendala lapangan atau SDM di wilayah..."
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={regionDeleteDialog?.mode === 'single'}
        title={
          regionDeleteDialog?.mode === 'single'
            ? `Hapus Data — Wilayah ${regionDeleteDialog.region.name}`
            : 'Hapus Data Wilayah'
        }
        onClose={() => (deletingRegion ? null : setRegionDeleteDialog(null))}
        maxWidth="max-w-md"
        footer={
          regionDeleteDialog?.mode === 'single' && (
            <div className="w-full flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRegionDeleteDialog(null)}
                disabled={deletingRegion}
                className={btnOutlineCls}
              >
                Batal
              </button>
              {(Boolean((regionDeleteDialog.region.evaluation || '').trim()) ||
                Boolean((regionDeleteDialog.region.challenges || '').trim())) && (
                <button
                  type="button"
                  onClick={() => handleClearRegionNotes(regionDeleteDialog.region)}
                  disabled={deletingRegion}
                  className={btnPinkCls}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {deletingRegion ? 'Menghapus...' : 'Hapus Catatan Saja'}
                </button>
              )}
              <button
                type="button"
                onClick={() => handleDeleteRegionRecord(regionDeleteDialog.region)}
                disabled={deletingRegion}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deletingRegion ? 'Menghapus...' : 'Hapus Wilayah Permanen'}
              </button>
            </div>
          )
        }
      >
        {regionDeleteDialog?.mode === 'single' && (
          <div className="text-xs text-[#475569] leading-relaxed space-y-2">
            <p>
              Pilih tindakan penghapusan untuk wilayah{' '}
              <strong className="text-[#1f2937]">{regionDeleteDialog.region.name}</strong>:
            </p>
            {(Boolean((regionDeleteDialog.region.evaluation || '').trim()) ||
              Boolean((regionDeleteDialog.region.challenges || '').trim())) && (
              <p>
                <strong>Hapus Catatan Saja</strong> mengosongkan teks Evaluasi & Kendala tanpa menghapus data cabang di Manajemen Regional.
              </p>
            )}
            <p>
              <strong>Hapus Wilayah Permanen</strong> menghapus seluruh entri cabang wilayah ini dari sistem.
            </p>
          </div>
        )}
      </Modal>

      <ConfirmDeleteModal
        open={regionDeleteDialog?.mode === 'clear_all_notes'}
        loading={deletingRegion}
        title="Hapus Semua Catatan Kendala & Evaluasi"
        description={`Anda yakin ingin menghapus seluruh catatan kendala & evaluasi pada ${regionsWithNotes.length} wilayah? Data cabang dan keuangan wilayah tetap aman.`}
        confirmLabel="Ya, Hapus Semua Catatan"
        onCancel={() => setRegionDeleteDialog(null)}
        onConfirm={handleClearAllRegionNotes}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        loading={deleting}
        title="Hapus Catatan Evaluasi"
        description={
          deleteTarget
            ? `Anda yakin ingin menghapus evaluasi "${deleteTarget.title}"?`
            : ''
        }
        confirmLabel="Ya, Hapus Evaluasi"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={executeDelete}
      />
    </div>
  );
}
