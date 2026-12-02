import React, { useMemo, useState } from 'react';
import { Edit2, Info, Plus, Trash2 } from 'lucide-react';
import { SEVEN_REGIONS, type MarketingItem } from '../types/dampingcare';
import { addRecord, deleteRecord, updateRecord } from '../lib/firestoreRepo';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { Modal } from '../components/Modal';
import {
  DualBarSvgChart,
  EmptyState,
  PageHeader,
  StatusText,
  btnDangerCls,
  btnOutlineCls,
  btnPinkCls,
  inputCls,
  labelCls,
} from '../components/UiPrimitives';

export function MarketingPage({
  uid,
  items,
  notify,
}: {
  uid: string;
  items: MarketingItem[];
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [tab, setTab] = useState<'akun' | 'konten' | 'kampanye' | 'perbandingan'>('akun');
  const [regionFilter, setRegionFilter] = useState('Semua');
  const [platformFilter, setPlatformFilter] = useState('Semua');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MarketingItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MarketingItem | null>(null);

  const [form, setForm] = useState({
    kind: 'akun' as MarketingItem['kind'],
    platform: 'Instagram',
    region: 'Solo',
    title: '',
    handleOrSchedule: '',
    caption: '',
    status: 'Aktif',
    followers: 0,
    interactions: 0,
    growthPct: 0,
    evaluation: '',
  });

  const filtered = useMemo(() => {
    return items.filter((it) => {
      if (tab !== 'perbandingan' && it.kind !== tab) return false;
      if (regionFilter !== 'Semua' && it.region !== regionFilter) return false;
      if (platformFilter !== 'Semua' && it.platform !== platformFilter) return false;
      return true;
    });
  }, [items, tab, regionFilter, platformFilter]);

  const regionalStats = useMemo(() => {
    return SEVEN_REGIONS.map((reg) => {
      const regItems = items.filter((i) => i.region === reg);
      const followers = regItems.reduce((s, i) => s + (i.followers || 0), 0);
      const interactions = regItems.reduce((s, i) => s + (i.interactions || 0), 0);
      const contentCount = regItems.filter((i) => i.kind === 'konten').length;
      const campaignCount = regItems.filter((i) => i.kind === 'kampanye').length;
      return { region: reg, followers, interactions, contentCount, campaignCount };
    });
  }, [items]);

  const openAdd = (defaultKind: MarketingItem['kind'] = tab === 'perbandingan' ? 'konten' : tab) => {
    setEditing(null);
    setForm({
      kind: defaultKind,
      platform: 'Instagram',
      region: 'Solo',
      title: '',
      handleOrSchedule: '',
      caption: '',
      status: defaultKind === 'akun' ? 'Aktif' : defaultKind === 'konten' ? 'Draf' : 'Berjalan',
      followers: 0,
      interactions: 0,
      growthPct: 0,
      evaluation: '',
    });
    setModalOpen(true);
  };

  const openEdit = (it: MarketingItem) => {
    setEditing(it);
    setForm({
      kind: it.kind,
      platform: it.platform,
      region: it.region,
      title: it.title,
      handleOrSchedule: it.handleOrSchedule || '',
      caption: it.caption || '',
      status: it.status,
      followers: it.followers || 0,
      interactions: it.interactions || 0,
      growthPct: it.growthPct || 0,
      evaluation: it.evaluation || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      notify('error', 'Judul / nama akun wajib diisi.');
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      title: form.title.trim(),
      followers: Math.max(0, Math.round(Number(form.followers) || 0)),
      interactions: Math.max(0, Math.round(Number(form.interactions) || 0)),
      growthPct: Number(form.growthPct) || 0,
    };
    try {
      if (editing) {
        await updateRecord(
          uid,
          'marketingItems',
          editing.id,
          payload,
          'Pemasaran & Medsos',
          `Memperbarui ${payload.kind} ${payload.platform}: ${payload.title}`,
        );
        notify('success', 'Data pemasaran diperbarui.');
      } else {
        await addRecord(
          uid,
          'marketingItems',
          'mkt',
          payload,
          'Pemasaran & Medsos',
          `Menambah ${payload.kind} ${payload.platform}: ${payload.title}`,
        );
        notify('success', 'Data pemasaran ditambahkan.');
      }
      setModalOpen(false);
    } catch {
      notify('error', 'Gagal menyimpan data pemasaran.');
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
        'marketingItems',
        deleteTarget.id,
        'Pemasaran & Medsos',
        `Menghapus ${deleteTarget.title}`,
      );
      if (editing?.id === deleteTarget.id) setModalOpen(false);
      setDeleteTarget(null);
      notify('success', 'Data pemasaran dihapus.');
    } catch {
      notify('error', 'Gagal menghapus data pemasaran.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pemasaran dan Media Sosial"
        subtitle="Pengelolaan akun Instagram, Threads, dan Facebook regional, kalender & caption konten, serta evaluasi kampanye."
        actions={
          <button type="button" onClick={() => openAdd()} className={btnPinkCls}>
            <Plus className="w-3.5 h-3.5" />
            Tambah Item Pemasaran
          </button>
        }
      />

      <div className="p-3.5 rounded-2xl bg-[#e7f3fc] border border-[#cde4f7] flex items-start gap-2.5 text-xs text-[#1e3a5f]">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#4a90c4]" />
        <span>
          Angka pengikut, interaksi, dan pertumbuhan media sosial pada modul ini berasal dari pencatatan manual tim pemasaran (belum terhubung ke API langsung Instagram/Threads/Facebook).
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-[#f4f8fc] p-1 rounded-xl border border-[#e6eff7] flex-wrap">
          {[
            { id: 'akun', label: 'Database Akun Regional' },
            { id: 'konten', label: 'Kalender, Ide & Caption' },
            { id: 'kampanye', label: 'Kampanye Pemasaran' },
            { id: 'perbandingan', label: 'Perbandingan Antarwilayah' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                tab === t.id ? 'bg-white text-[#d974a2] shadow-xs' : 'text-[#64748b]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab !== 'perbandingan' && (
          <div className="flex items-center gap-2">
            <select
              className={`${inputCls} w-36`}
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
            >
              <option value="Semua">Semua Platform</option>
              <option value="Instagram">Instagram</option>
              <option value="Threads">Threads</option>
              <option value="Facebook">Facebook</option>
            </select>
            <select
              className={`${inputCls} w-36`}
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
          </div>
        )}
      </div>

      {tab === 'perbandingan' ? (
        <div className="space-y-5">
          <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
            <h3 className="text-sm font-bold text-[#1f2937] mb-3">
              Perbandingan Pengikut & Interaksi Tercatat Antarwilayah
            </h3>
            <DualBarSvgChart
              items={regionalStats.map((s) => ({
                label: s.region,
                valueA: s.followers,
                valueB: s.interactions,
              }))}
              labelA="Pengikut"
              labelB="Interaksi"
              formatVal={(n) => n.toLocaleString('id-ID')}
            />
          </div>

          <div className="bg-white border border-[#e6eff7] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#e7f3fc]/60 text-[#1f2937] font-bold border-b border-[#e6eff7]">
                  <tr>
                    <th className="px-4 py-3">Wilayah</th>
                    <th className="px-4 py-3 text-right">Pengikut Tercatat</th>
                    <th className="px-4 py-3 text-right">Interaksi Tercatat</th>
                    <th className="px-4 py-3 text-right">Rencana Konten</th>
                    <th className="px-4 py-3 text-right">Kampanye</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1f5f9]">
                  {regionalStats.map((s) => (
                    <tr key={s.region}>
                      <td className="px-4 py-3 font-bold text-[#1f2937]">{s.region}</td>
                      <td className="px-4 py-3 text-right font-mono-tabular">
                        {s.followers.toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular">
                        {s.interactions.toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular">{s.contentCount}</td>
                      <td className="px-4 py-3 text-right font-mono-tabular">{s.campaignCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Belum Ada Data Pemasaran pada Tab Ini"
          description="Catat akun regional, jadwal publikasi konten, bank ide caption, atau kampanye pemasaran."
          actionLabel="Tambah Sekarang"
          onAction={() => openAdd(tab)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((it) => (
            <div key={it.id} className="bg-white border border-[#e6eff7] rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold text-[#4a90c4]">
                    {it.platform} · Wilayah {it.region}
                    {it.handleOrSchedule ? ` · ${it.handleOrSchedule}` : ''}
                  </div>
                  <h3 className="text-sm font-extrabold text-[#1f2937] mt-0.5">{it.title}</h3>
                </div>
                <StatusText status={it.status} />
              </div>

              {it.caption && (
                <p className="text-xs text-[#475569] whitespace-pre-line bg-[#fafcff] p-3 rounded-xl border border-[#e6eff7]">
                  {it.caption}
                </p>
              )}

              {(it.followers || it.interactions || it.growthPct) ? (
                <div className="grid grid-cols-3 gap-2 text-xs font-mono-tabular bg-[#fff8fb] p-2.5 rounded-xl border border-[#f5cee0]">
                  <div>
                    <div className="text-[10px] text-[#64748b]">Pengikut</div>
                    <div className="font-bold text-[#1f2937]">
                      {(it.followers || 0).toLocaleString('id-ID')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#64748b]">Interaksi</div>
                    <div className="font-bold text-[#1f2937]">
                      {(it.interactions || 0).toLocaleString('id-ID')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#64748b]">Pertumbuhan</div>
                    <div className="font-bold text-[#15803d]">+{it.growthPct || 0}%</div>
                  </div>
                </div>
              ) : null}

              {it.evaluation && (
                <div className="text-[11px] text-[#64748b]">
                  <strong>Evaluasi:</strong> {it.evaluation}
                </div>
              )}

              <div className="pt-2 border-t border-[#f1f5f9] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(it)}
                  className={`${btnOutlineCls} px-2.5 py-1.5`}
                >
                  <Edit2 className="w-3 h-3" />
                  Ubah
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(it)}
                  className={btnDangerCls}
                >
                  <Trash2 className="w-3 h-3" />
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? `Ubah Item Pemasaran` : 'Tambah Item Pemasaran'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-2xl"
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
                  Hapus Item
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className={btnOutlineCls}>
                Batal
              </button>
              <button type="submit" form="mkt-form" disabled={saving} className={btnPinkCls}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        }
      >
        <form id="mkt-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Jenis</label>
            <select
              className={inputCls}
              value={form.kind}
              onChange={(e) =>
                setForm({ ...form, kind: e.target.value as MarketingItem['kind'] })
              }
            >
              <option value="akun">Akun Media Sosial Regional</option>
              <option value="konten">Konten & Caption</option>
              <option value="kampanye">Kampanye Pemasaran</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Platform</label>
            <select
              className={inputCls}
              value={form.platform}
              onChange={(e) => setForm({ ...form, platform: e.target.value })}
            >
              <option value="Instagram">Instagram</option>
              <option value="Threads">Threads</option>
              <option value="Facebook">Facebook</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Wilayah</label>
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
            <label className={labelCls}>Status</label>
            <input
              className={inputCls}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              placeholder="Aktif / Ide / Draf / Siap Tayang / Terbit"
              required
            />
          </div>
          <div>
            <label className={labelCls}>Nama Akun / Judul Konten / Kampanye</label>
            <input
              className={inputCls}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Handle / Jadwal Publikasi</label>
            <input
              className={inputCls}
              value={form.handleOrSchedule}
              onChange={(e) => setForm({ ...form, handleOrSchedule: e.target.value })}
              placeholder="Contoh: 2026-12-10 10:00"
            />
          </div>
          <div className="grid grid-cols-3 gap-2 sm:col-span-2">
            <div>
              <label className={labelCls}>Pengikut (Manual)</label>
              <input
                type="number"
                min={0}
                className={inputCls}
                value={form.followers}
                onChange={(e) => setForm({ ...form, followers: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className={labelCls}>Interaksi (Manual)</label>
              <input
                type="number"
                min={0}
                className={inputCls}
                value={form.interactions}
                onChange={(e) => setForm({ ...form, interactions: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className={labelCls}>Pertumbuhan (%)</label>
              <input
                type="number"
                step="0.1"
                className={inputCls}
                value={form.growthPct}
                onChange={(e) => setForm({ ...form, growthPct: Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Caption / Catatan Ide</label>
            <textarea
              className={inputCls}
              rows={3}
              value={form.caption}
              onChange={(e) => setForm({ ...form, caption: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Evaluasi Strategi</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.evaluation}
              onChange={(e) => setForm({ ...form, evaluation: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        loading={deleting}
        title="Hapus Item Pemasaran"
        description={
          deleteTarget
            ? `Anda yakin ingin menghapus item pemasaran "${deleteTarget.title}" (${deleteTarget.platform} · ${deleteTarget.region})?`
            : ''
        }
        confirmLabel="Ya, Hapus Item"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={executeDelete}
      />
    </div>
  );
}
