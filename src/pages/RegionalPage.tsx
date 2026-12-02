import React, { useMemo, useState } from 'react';
import { BarChart2, Edit2, MapPin, Plus, Trash2, Users } from 'lucide-react';
import type { RegionalBranch, TeamMember } from '../types/dampingcare';
import { addRecord, deleteRecord, updateRecord } from '../lib/firestoreRepo';
import { formatRupiah } from '../lib/exportUtils';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { Modal } from '../components/Modal';
import {
  DualBarSvgChart,
  EmptyState,
  PageHeader,
  StatusText,
  btnBlueCls,
  btnDangerCls,
  btnOutlineCls,
  btnPinkCls,
  inputCls,
  labelCls,
} from '../components/UiPrimitives';

export function RegionalPage({
  uid,
  regions,
  teamMembers,
  selectedRegionName,
  onSelectRegionName,
  notify,
}: {
  uid: string;
  regions: RegionalBranch[];
  teamMembers: TeamMember[];
  selectedRegionName: string;
  onSelectRegionName: (name: string) => void;
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [viewMode, setViewMode] = useState<'detail' | 'perbandingan'>('detail');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RegionalBranch | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RegionalBranch | null>(null);

  const activeRegion = useMemo(() => {
    return (
      regions.find((r) => r.name === selectedRegionName) ||
      regions[0] ||
      null
    );
  }, [regions, selectedRegionName]);

  const [form, setForm] = useState({
    name: '',
    status: 'Aktif' as RegionalBranch['status'],
    adminRegional: '',
    coordinator: '',
    teamCount: 0,
    femaleCount: 0,
    maleCount: 0,
    coverage: '',
    services: '',
    bookingCount: 0,
    income: 0,
    expense: 0,
    serviceHistory: '',
    challenges: '',
    evaluation: '',
    growthTarget: '',
    founderNotes: '',
    profileDesc: '',
  });

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      status: 'Persiapan',
      adminRegional: '',
      coordinator: '',
      teamCount: 0,
      femaleCount: 0,
      maleCount: 0,
      coverage: '',
      services: '',
      bookingCount: 0,
      income: 0,
      expense: 0,
      serviceHistory: '',
      challenges: '',
      evaluation: '',
      growthTarget: '',
      founderNotes: '',
      profileDesc: '',
    });
    setModalOpen(true);
  };

  const openEdit = (r: RegionalBranch) => {
    setEditing(r);
    setForm({
      name: r.name,
      status: r.status,
      adminRegional: r.adminRegional || '',
      coordinator: r.coordinator || '',
      teamCount: r.teamCount || 0,
      femaleCount: r.femaleCount || 0,
      maleCount: r.maleCount || 0,
      coverage: r.coverage || '',
      services: r.services || '',
      bookingCount: r.bookingCount || 0,
      income: r.income || 0,
      expense: r.expense || 0,
      serviceHistory: r.serviceHistory || '',
      challenges: r.challenges || '',
      evaluation: r.evaluation || '',
      growthTarget: r.growthTarget || '',
      founderNotes: r.founderNotes || '',
      profileDesc: r.profileDesc || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      notify('error', 'Nama wilayah wajib diisi.');
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      name: form.name.trim(),
      teamCount: Math.max(0, Math.round(Number(form.teamCount) || 0)),
      femaleCount: Math.max(0, Math.round(Number(form.femaleCount) || 0)),
      maleCount: Math.max(0, Math.round(Number(form.maleCount) || 0)),
      bookingCount: Math.max(0, Math.round(Number(form.bookingCount) || 0)),
      income: Math.max(0, Number(form.income) || 0),
      expense: Math.max(0, Number(form.expense) || 0),
    };
    try {
      if (editing) {
        await updateRecord(
          uid,
          'regions',
          editing.id,
          payload,
          'Manajemen Regional',
          `Memperbarui data wilayah ${payload.name}`,
        );
        notify('success', `Data wilayah ${payload.name} berhasil diperbarui.`);
      } else {
        await addRecord(
          uid,
          'regions',
          'reg',
          payload,
          'Manajemen Regional',
          `Menambah wilayah baru: ${payload.name}`,
        );
        onSelectRegionName(payload.name);
        notify('success', `Wilayah ${payload.name} berhasil ditambahkan.`);
      }
      setModalOpen(false);
    } catch {
      notify('error', 'Gagal menyimpan data wilayah.');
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
        'regions',
        deleteTarget.id,
        'Manajemen Regional',
        `Menghapus wilayah ${deleteTarget.name}`,
      );
      if (editing?.id === deleteTarget.id) setModalOpen(false);
      setDeleteTarget(null);
      notify('success', `Wilayah ${deleteTarget.name} dihapus.`);
    } catch {
      notify('error', 'Gagal menghapus wilayah.');
    } finally {
      setDeleting(false);
    }
  };

  const regionTeam = useMemo(() => {
    if (!activeRegion) return [];
    return teamMembers.filter(
      (m) => m.region.toLowerCase() === activeRegion.name.toLowerCase(),
    );
  }, [teamMembers, activeRegion]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Manajemen 7 Wilayah Dampingcare"
        subtitle="Dashboard detail per cabang (Solo, Sukoharjo, Karanganyar, Sragen, Boyolali, Klaten, Jogja) & perbandingan kinerja."
        actions={
          <>
            <div className="inline-flex bg-[#f4f8fc] p-1 rounded-xl border border-[#e6eff7]">
              <button
                type="button"
                onClick={() => setViewMode('detail')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  viewMode === 'detail'
                    ? 'bg-white text-[#d974a2] shadow-xs'
                    : 'text-[#64748b]'
                }`}
              >
                Dashboard Wilayah
              </button>
              <button
                type="button"
                onClick={() => setViewMode('perbandingan')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  viewMode === 'perbandingan'
                    ? 'bg-white text-[#4a90c4] shadow-xs'
                    : 'text-[#64748b]'
                }`}
              >
                Perbandingan Antarwilayah
              </button>
            </div>
            <button type="button" onClick={openAdd} className={btnPinkCls}>
              <Plus className="w-3.5 h-3.5" />
              Tambah Wilayah
            </button>
          </>
        }
      />

      {regions.length === 0 ? (
        <EmptyState
          title="Belum Ada Data Wilayah"
          description="Tambahkan tujuh wilayah operasional Dampingcare untuk memantau admin, pelaksana, dan pendapatan cabang."
          actionLabel="Tambah Wilayah"
          onAction={openAdd}
        />
      ) : viewMode === 'perbandingan' ? (
        <div className="space-y-5">
          <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
            <h3 className="text-sm font-bold text-[#1f2937] flex items-center gap-2 mb-4">
              <BarChart2 className="w-4 h-4 text-[#65a9dc]" />
              Grafik Perbandingan Pemasukan vs Pengeluaran Antarwilayah
            </h3>
            <DualBarSvgChart
              items={regions.map((r) => ({
                label: `${r.name} (${r.bookingCount} order)`,
                valueA: r.income,
                valueB: r.expense,
              }))}
              formatVal={formatRupiah}
            />
          </div>

          <div className="bg-white border border-[#e6eff7] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#e7f3fc]/60 text-[#1f2937] font-bold border-b border-[#e6eff7]">
                  <tr>
                    <th className="px-4 py-3">Wilayah</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Admin & Koordinator</th>
                    <th className="px-4 py-3 text-right">Tim (P/L)</th>
                    <th className="px-4 py-3 text-right">Pemesanan</th>
                    <th className="px-4 py-3 text-right">Pemasukan</th>
                    <th className="px-4 py-3 text-right">Pengeluaran</th>
                    <th className="px-4 py-3 text-right">Selisih Bersih</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1f5f9]">
                  {regions.map((r) => {
                    const net = (r.income || 0) - (r.expense || 0);
                    return (
                      <tr
                        key={r.id}
                        className="hover:bg-[#f9fcff] cursor-pointer"
                        onClick={() => {
                          onSelectRegionName(r.name);
                          setViewMode('detail');
                        }}
                      >
                        <td className="px-4 py-3 font-bold text-[#1f2937]">{r.name}</td>
                        <td className="px-4 py-3">
                          <StatusText status={r.status} />
                        </td>
                        <td className="px-4 py-3 text-[#475569]">
                          {r.adminRegional || '-'} / {r.coordinator || '-'}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular">
                          {r.teamCount || 0} ({r.femaleCount || 0}P / {r.maleCount || 0}L)
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular font-bold">
                          {r.bookingCount}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular text-[#15803d]">
                          {formatRupiah(r.income)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular text-[#b91c1c]">
                          {formatRupiah(r.expense)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular font-bold text-[#1f2937]">
                          {formatRupiah(net)}
                        </td>
                        <td
                          className="px-4 py-3 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(r)}
                              className={`${btnOutlineCls} px-2.5 py-1.5`}
                            >
                              <Edit2 className="w-3 h-3" />
                              Ubah
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(r)}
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
        </div>
      ) : (
        <div className="space-y-5">
          {/* Selector 7 Wilayah */}
          <div className="flex flex-wrap gap-2">
            {regions.map((r) => {
              const active = activeRegion?.id === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onSelectRegionName(r.name)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#fce8f1] border-[#e88bb5] text-[#c24d84]'
                      : 'bg-white border-[#e6eff7] text-[#475569] hover:border-[#91c9f4]'
                  }`}
                >
                  {r.name}
                </button>
              );
            })}
          </div>

          {activeRegion && (
            <div className="space-y-5">
              {/* Header Dashboard Wilayah */}
              <div className="bg-white border border-[#f5cee0] rounded-2xl p-5 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-extrabold text-[#1f2937] flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-[#e88bb5]" />
                      Cabang Regional {activeRegion.name}
                    </h3>
                    <StatusText status={activeRegion.status} />
                  </div>
                  <p className="text-xs text-[#475569] mt-1.5 max-w-2xl">
                    {activeRegion.profileDesc || 'Pusat layanan regional Dampingcare.'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(activeRegion)}
                    className={btnBlueCls}
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Ubah Data Wilayah
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(activeRegion)}
                    className={btnDangerCls}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </button>
                </div>
              </div>

              {/* KPI Regional */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#e6eff7] rounded-2xl p-4">
                  <div className="text-xs text-[#64748b] font-semibold">Jumlah Pemesanan</div>
                  <div className="text-xl font-extrabold text-[#1f2937] font-mono-tabular mt-1">
                    {activeRegion.bookingCount} Order
                  </div>
                  <div className="text-[11px] text-[#64748b] mt-1">
                    Pimpinan: {activeRegion.adminRegional || '-'}
                  </div>
                </div>
                <div className="bg-white border border-[#e6eff7] rounded-2xl p-4">
                  <div className="text-xs text-[#64748b] font-semibold">Pelaksana (Perempuan / Laki-laki)</div>
                  <div className="text-xl font-extrabold text-[#1f2937] font-mono-tabular mt-1">
                    {activeRegion.teamCount || 0} Orang
                  </div>
                  <div className="text-[11px] text-[#64748b] mt-1 font-mono-tabular">
                    {activeRegion.femaleCount || 0} Perempuan · {activeRegion.maleCount || 0} Laki-laki
                  </div>
                </div>
                <div className="bg-white border border-[#e6eff7] rounded-2xl p-4">
                  <div className="text-xs text-[#64748b] font-semibold">Pemasukan Wilayah</div>
                  <div className="text-xl font-extrabold text-[#15803d] font-mono-tabular mt-1">
                    {formatRupiah(activeRegion.income)}
                  </div>
                  <div className="text-[11px] text-[#64748b] mt-1 font-mono-tabular">
                    Pengeluaran: {formatRupiah(activeRegion.expense)}
                  </div>
                </div>
                <div className="bg-white border border-[#e6eff7] rounded-2xl p-4">
                  <div className="text-xs text-[#64748b] font-semibold">Kontribusi Bersih</div>
                  <div className="text-xl font-extrabold text-[#4a90c4] font-mono-tabular mt-1">
                    {formatRupiah((activeRegion.income || 0) - (activeRegion.expense || 0))}
                  </div>
                  <div className="text-[11px] text-[#64748b] mt-1">
                    Koordinator: {activeRegion.coordinator || '-'}
                  </div>
                </div>
              </div>

              {/* Detail 15 Elemen Informasi Wilayah */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white border border-[#e6eff7] rounded-2xl p-5 space-y-3">
                  <div>
                    <div className="text-xs font-bold text-[#4a90c4]">Admin & Koordinator Regional</div>
                    <p className="text-xs text-[#1f2937] mt-1">
                      Admin Regional: <strong>{activeRegion.adminRegional || '-'}</strong> · Koordinator:{' '}
                      <strong>{activeRegion.coordinator || '-'}</strong>
                    </p>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#4a90c4]">Cakupan Pelayanan</div>
                    <p className="text-xs text-[#475569] mt-1">{activeRegion.coverage || '-'}</p>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#4a90c4]">Daftar Layanan</div>
                    <p className="text-xs text-[#475569] mt-1">{activeRegion.services || '-'}</p>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#4a90c4]">Riwayat Pelayanan</div>
                    <p className="text-xs text-[#475569] mt-1">{activeRegion.serviceHistory || '-'}</p>
                  </div>
                </div>

                <div className="bg-white border border-[#e6eff7] rounded-2xl p-5 space-y-3">
                  <div>
                    <div className="text-xs font-bold text-[#d974a2]">Kendala Regional</div>
                    <p className="text-xs text-[#475569] mt-1">{activeRegion.challenges || '-'}</p>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#d974a2]">Evaluasi Regional</div>
                    <p className="text-xs text-[#475569] mt-1">{activeRegion.evaluation || '-'}</p>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#d974a2]">Target Perkembangan</div>
                    <p className="text-xs text-[#475569] mt-1">{activeRegion.growthTarget || '-'}</p>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#d974a2]">Catatan Founder</div>
                    <p className="text-xs text-[#475569] mt-1">{activeRegion.founderNotes || '-'}</p>
                  </div>
                </div>
              </div>

              {/* Anggota Tim Terdaftar di Wilayah Ini */}
              <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
                <h4 className="text-sm font-bold text-[#1f2937] flex items-center gap-2 mb-3">
                  <Users className="w-4 h-4 text-[#65a9dc]" />
                  Anggota Tim Terdaftar di {activeRegion.name} ({regionTeam.length})
                </h4>
                {regionTeam.length === 0 ? (
                  <p className="text-xs text-[#64748b]">
                    Belum ada anggota SDM yang ditugaskan khusus ke wilayah ini.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {regionTeam.map((m) => (
                      <div key={m.id} className="p-3 rounded-xl border border-[#e6eff7] bg-[#fafcff]">
                        <div className="text-xs font-bold text-[#1f2937]">{m.fullName}</div>
                        <div className="text-[11px] text-[#64748b]">
                          {m.position || m.category} · {m.status}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? `Ubah Wilayah ${editing.name}` : 'Tambah Wilayah Dampingcare'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-3xl"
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
                  Hapus Wilayah
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className={btnOutlineCls}>
                Batal
              </button>
              <button type="submit" form="region-form" disabled={saving} className={btnPinkCls}>
                {saving ? 'Menyimpan...' : 'Simpan Wilayah'}
              </button>
            </div>
          </div>
        }
      >
        <form id="region-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className={labelCls}>Nama Wilayah</label>
            <input
              className={inputCls}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Status Pembukaan Operasional</label>
            <select
              className={inputCls}
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as RegionalBranch['status'] })
              }
            >
              <option value="Aktif">Aktif</option>
              <option value="Persiapan">Persiapan</option>
              <option value="Riset">Riset</option>
              <option value="Ditunda">Ditunda</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Admin Regional</label>
            <input
              className={inputCls}
              value={form.adminRegional}
              onChange={(e) => setForm({ ...form, adminRegional: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Koordinator Regional</label>
            <input
              className={inputCls}
              value={form.coordinator}
              onChange={(e) => setForm({ ...form, coordinator: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className={labelCls}>Total Tim</label>
              <input
                type="number"
                min={0}
                className={inputCls}
                value={form.teamCount}
                onChange={(e) => setForm({ ...form, teamCount: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className={labelCls}>Perempuan</label>
              <input
                type="number"
                min={0}
                className={inputCls}
                value={form.femaleCount}
                onChange={(e) => setForm({ ...form, femaleCount: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className={labelCls}>Laki-laki</label>
              <input
                type="number"
                min={0}
                className={inputCls}
                value={form.maleCount}
                onChange={(e) => setForm({ ...form, maleCount: Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className={labelCls}>Pemesanan</label>
              <input
                type="number"
                min={0}
                className={inputCls}
                value={form.bookingCount}
                onChange={(e) => setForm({ ...form, bookingCount: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className={labelCls}>Pemasukan (Rp)</label>
              <input
                type="number"
                min={0}
                className={inputCls}
                value={form.income}
                onChange={(e) => setForm({ ...form, income: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className={labelCls}>Pengeluaran (Rp)</label>
              <input
                type="number"
                min={0}
                className={inputCls}
                value={form.expense}
                onChange={(e) => setForm({ ...form, expense: Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Profil Regional</label>
            <input
              className={inputCls}
              value={form.profileDesc}
              onChange={(e) => setForm({ ...form, profileDesc: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Cakupan Pelayanan</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.coverage}
              onChange={(e) => setForm({ ...form, coverage: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Daftar Layanan</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.services}
              onChange={(e) => setForm({ ...form, services: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Riwayat Pelayanan</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.serviceHistory}
              onChange={(e) => setForm({ ...form, serviceHistory: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Kendala Regional</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.challenges}
              onChange={(e) => setForm({ ...form, challenges: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Evaluasi Regional</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.evaluation}
              onChange={(e) => setForm({ ...form, evaluation: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Target Perkembangan</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.growthTarget}
              onChange={(e) => setForm({ ...form, growthTarget: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Catatan Founder</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.founderNotes}
              onChange={(e) => setForm({ ...form, founderNotes: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        loading={deleting}
        title="Hapus Wilayah Operasional"
        description={
          deleteTarget
            ? `Anda yakin ingin menghapus data wilayah "${deleteTarget.name}"?`
            : ''
        }
        confirmLabel="Ya, Hapus Wilayah"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={executeDelete}
      />
    </div>
  );
}
