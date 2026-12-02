import React, { useMemo, useState } from 'react';
import { Edit2, Eye, Plus, Search, Trash2, Users } from 'lucide-react';
import { SEVEN_REGIONS, TEAM_CATEGORIES, type TeamMember } from '../types/dampingcare';
import { addRecord, deleteRecord, deleteRecordsBatch, updateRecord } from '../lib/firestoreRepo';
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

export function TeamPage({
  uid,
  members,
  notify,
}: {
  uid: string;
  members: TeamMember[];
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [tab, setTab] = useState<'direktori' | 'struktur' | 'tugas_kinerja'>('direktori');
  const [catFilter, setCatFilter] = useState('Semua');
  const [regionFilter, setRegionFilter] = useState('Semua');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [detailMember, setDetailMember] = useState<TeamMember | null>(null);
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [saving, setSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<
    | { mode: 'single'; member: TeamMember }
    | { mode: 'selected'; ids: string[] }
    | null
  >(null);

  const [form, setForm] = useState({
    fullName: '',
    nickname: '',
    photoUrl: '',
    contact: '',
    region: 'Solo',
    position: '',
    category: TEAM_CATEGORIES[4] as string,
    membershipType: 'Penuh Waktu',
    education: '',
    skills: '',
    status: 'Aktif' as TeamMember['status'],
    joinDate: new Date().toISOString().slice(0, 10),
    availability: '',
    activityHistory: '',
    performanceEval: '',
    internalNotes: '',
    jobDesc: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (catFilter !== 'Semua' && m.category !== catFilter) return false;
      if (regionFilter !== 'Semua' && m.region !== regionFilter) return false;
      if (
        q &&
        !m.fullName.toLowerCase().includes(q) &&
        !(m.position || '').toLowerCase().includes(q) &&
        !(m.skills || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [members, catFilter, regionFilter, search]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      fullName: '',
      nickname: '',
      photoUrl: '',
      contact: '',
      region: 'Solo',
      position: '',
      category: TEAM_CATEGORIES[4],
      membershipType: 'Penuh Waktu',
      education: '',
      skills: '',
      status: 'Aktif',
      joinDate: new Date().toISOString().slice(0, 10),
      availability: '',
      activityHistory: '',
      performanceEval: '',
      internalNotes: '',
      jobDesc: '',
    });
    setModalOpen(true);
  };

  const openEdit = (m: TeamMember) => {
    setEditing(m);
    setForm({
      fullName: m.fullName,
      nickname: m.nickname || '',
      photoUrl: m.photoUrl || '',
      contact: m.contact || '',
      region: m.region,
      position: m.position || '',
      category: m.category,
      membershipType: m.membershipType || 'Penuh Waktu',
      education: m.education || '',
      skills: m.skills || '',
      status: m.status,
      joinDate: m.joinDate || '',
      availability: m.availability || '',
      activityHistory: m.activityHistory || '',
      performanceEval: m.performanceEval || '',
      internalNotes: m.internalNotes || '',
      jobDesc: m.jobDesc || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      notify('error', 'Nama lengkap anggota wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateRecord(
          uid,
          'teamMembers',
          editing.id,
          form,
          'Manajemen Tim',
          `Memperbarui data anggota: ${form.fullName}`,
        );
        notify('success', 'Data anggota tim berhasil diperbarui.');
      } else {
        await addRecord(
          uid,
          'teamMembers',
          'tim',
          form,
          'Manajemen Tim',
          `Menambah anggota baru: ${form.fullName} (${form.category})`,
        );
        notify('success', 'Anggota tim berhasil ditambahkan.');
      }
      setModalOpen(false);
    } catch {
      notify('error', 'Gagal menyimpan data anggota tim.');
    } finally {
      setSaving(false);
    }
  };

  const visibleSelectedIds = useMemo(() => {
    const valid = new Set(members.map((m) => m.id));
    return selectedIds.filter((id) => valid.has(id));
  }, [selectedIds, members]);

  const filteredIds = useMemo(() => filtered.map((m) => m.id), [filtered]);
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
        const m = deleteDialog.member;
        await deleteRecord(
          uid,
          'teamMembers',
          m.id,
          'Manajemen Tim',
          `Menghapus anggota: ${m.fullName}`,
        );
        setSelectedIds((prev) => prev.filter((id) => id !== m.id));
        if (detailMember?.id === m.id) setDetailMember(null);
        if (editing?.id === m.id) setModalOpen(false);
        notify('success', `Anggota "${m.fullName}" berhasil dihapus.`);
      } else {
        await deleteRecordsBatch(
          uid,
          'teamMembers',
          deleteDialog.ids,
          'Manajemen Tim',
          `Menghapus ${deleteDialog.ids.length} anggota tim terpilih`,
        );
        setSelectedIds([]);
        notify('success', `${deleteDialog.ids.length} anggota tim berhasil dihapus.`);
      }
      setDeleteDialog(null);
    } catch {
      notify('error', 'Gagal menghapus data anggota tim.');
    } finally {
      setDeleting(false);
    }
  };

  const orgGroups = useMemo(() => {
    const leaders = members.filter((m) => m.category === 'Founder' || m.category === 'Admin Utama');
    const regLeaders = members.filter(
      (m) => m.category === 'Admin Regional' || m.category === 'Koordinator',
    );
    const execution = members.filter(
      (m) =>
        m.category !== 'Founder' &&
        m.category !== 'Admin Utama' &&
        m.category !== 'Admin Regional' &&
        m.category !== 'Koordinator',
    );
    return { leaders, regLeaders, execution };
  }, [members]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Manajemen Tim & SDM Dampingcare"
        subtitle="Database internal, struktur organisasi, pembagian tugas, pemantauan kinerja, dan riwayat anggota."
        actions={
          <button type="button" onClick={openAdd} className={btnPinkCls}>
            <Plus className="w-3.5 h-3.5" />
            Tambah Anggota Tim
          </button>
        }
      />

      <div className="inline-flex bg-[#f4f8fc] p-1 rounded-xl border border-[#e6eff7] flex-wrap">
        {[
          { id: 'direktori', label: `Database Anggota (${members.length})` },
          { id: 'struktur', label: 'Struktur Organisasi' },
          { id: 'tugas_kinerja', label: 'Deskripsi Pekerjaan & Kinerja' },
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

      {tab === 'direktori' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#e6eff7] rounded-2xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#94a3b8] absolute left-3 top-2.5" />
              <input
                className={`${inputCls} pl-9`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, jabatan, atau keahlian..."
              />
            </div>
            <select
              className={inputCls}
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
            >
              <option value="Semua">Semua Kategori Anggota</option>
              {TEAM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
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
          </div>

          {visibleSelectedIds.length > 0 && (
            <div className="bg-[#fdecef] border border-[#f6cbd3] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold text-[#991b1b]">
                {visibleSelectedIds.length} anggota tim dipilih untuk dihapus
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
              title="Belum Ada Anggota Sesuai Filter"
              description="Tambahkan anggota baru atau ubah kata kunci pencarian Anda."
              actionLabel="Tambah Anggota"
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
                          aria-label="Pilih semua anggota yang tampil"
                          className="w-4 h-4 accent-[#e88bb5] cursor-pointer"
                        />
                      </th>
                      <th className="px-4 py-3">Nama & Panggilan</th>
                      <th className="px-4 py-3">Kategori & Jabatan</th>
                      <th className="px-4 py-3">Wilayah</th>
                      <th className="px-4 py-3">Kontak</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f1f5f9]">
                    {filtered.map((m) => {
                      const isChecked = visibleSelectedIds.includes(m.id);
                      return (
                        <tr key={m.id} className={isChecked ? 'bg-[#fff5f8]' : 'hover:bg-[#f9fcff]'}>
                          <td className="pl-4 pr-2 py-3">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleSelectOne(m.id)}
                              aria-label={`Pilih ${m.fullName}`}
                              className="w-4 h-4 accent-[#e88bb5] cursor-pointer"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-bold text-[#1f2937]">{m.fullName}</div>
                            <div className="text-[11px] text-[#64748b]">
                              {m.nickname || '-'} · {m.membershipType || 'Penuh Waktu'}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[#1f2937]">{m.position || '-'}</div>
                            <div className="text-[11px] text-[#4a90c4]">{m.category}</div>
                          </td>
                          <td className="px-4 py-3 font-medium">{m.region}</td>
                          <td className="px-4 py-3 font-mono-tabular text-[#475569]">
                            {m.contact || '-'}
                          </td>
                          <td className="px-4 py-3">
                            <StatusText status={m.status} />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setDetailMember(m)}
                                className={`${btnOutlineCls} px-2.5 py-1.5`}
                              >
                                <Eye className="w-3 h-3" />
                                Detail
                              </button>
                              <button
                                type="button"
                                onClick={() => openEdit(m)}
                                className={`${btnOutlineCls} px-2.5 py-1.5`}
                              >
                                <Edit2 className="w-3 h-3" />
                                Ubah
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteDialog({ mode: 'single', member: m })}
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
        </div>
      )}

      {tab === 'struktur' && (
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-6 space-y-6">
          <div>
            <h3 className="text-sm font-bold text-[#1f2937] flex items-center gap-2 mb-3">
              <Users className="w-4 h-4 text-[#e88bb5]" />
              Bagan Struktur Organisasi Dampingcare
            </h3>
            <div className="space-y-6">
              <div>
                <div className="text-xs font-bold text-[#d974a2] mb-2">
                  Lapis 1 · Eksekutif & Admin Utama
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {orgGroups.leaders.map((m) => (
                    <div key={m.id} className="p-4 rounded-xl border border-[#f5cee0] bg-[#fff8fb]">
                      <div className="text-xs font-extrabold text-[#1f2937]">{m.fullName}</div>
                      <div className="text-[11px] font-bold text-[#d974a2]">{m.position || m.category}</div>
                      <div className="text-[11px] text-[#64748b] mt-1">{m.region}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-[#4a90c4] mb-2">
                  Lapis 2 · Admin Regional & Koordinator Lapangan
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {orgGroups.regLeaders.map((m) => (
                    <div key={m.id} className="p-4 rounded-xl border border-[#d2e8fa] bg-[#f7fbff]">
                      <div className="text-xs font-extrabold text-[#1f2937]">{m.fullName}</div>
                      <div className="text-[11px] font-bold text-[#4a90c4]">{m.position || m.category}</div>
                      <div className="text-[11px] text-[#64748b] mt-1">Wilayah {m.region}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-[#475569] mb-2">
                  Lapis 3 · Pelaksana Lapangan, Kreatif, TI, & Pendukung
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {orgGroups.execution.map((m) => (
                    <div key={m.id} className="p-3.5 rounded-xl border border-[#e6eff7] bg-white">
                      <div className="text-xs font-bold text-[#1f2937]">{m.fullName}</div>
                      <div className="text-[11px] text-[#4a90c4] font-semibold">{m.category}</div>
                      <div className="text-[11px] text-[#64748b] mt-1">
                        {m.region} · {m.status}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'tugas_kinerja' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {members.map((m) => (
            <div key={m.id} className="bg-white border border-[#e6eff7] rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-extrabold text-[#1f2937]">{m.fullName}</div>
                  <div className="text-[11px] text-[#4a90c4] font-semibold">
                    {m.position || m.category} · {m.region}
                  </div>
                </div>
                <StatusText status={m.status} />
              </div>
              <div className="text-xs">
                <span className="font-bold text-[#334155]">Deskripsi Pekerjaan: </span>
                <span className="text-[#475569]">{m.jobDesc || '-'}</span>
              </div>
              <div className="text-xs">
                <span className="font-bold text-[#334155]">Rekap Aktivitas: </span>
                <span className="text-[#475569]">{m.activityHistory || '-'}</span>
              </div>
              <div className="text-xs">
                <span className="font-bold text-[#334155]">Evaluasi Kinerja: </span>
                <span className="text-[#475569]">{m.performanceEval || '-'}</span>
              </div>
              <div className="pt-2 border-t border-[#f1f5f9] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(m)}
                  className={`${btnOutlineCls} px-2.5 py-1.5`}
                >
                  <Edit2 className="w-3 h-3" />
                  Ubah
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteDialog({ mode: 'single', member: m })}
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

      {/* Modal Detail Lengkap Anggota */}
      <Modal
        open={Boolean(detailMember)}
        title={detailMember ? `Profil Anggota: ${detailMember.fullName}` : 'Detail Anggota'}
        onClose={() => setDetailMember(null)}
        footer={
          detailMember && (
            <div className="w-full flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setDeleteDialog({ mode: 'single', member: detailMember })}
                className={btnDangerCls}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus Anggota
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailMember;
                  setDetailMember(null);
                  openEdit(target);
                }}
                className={btnPinkCls}
              >
                Ubah Data Anggota
              </button>
            </div>
          )
        }
      >
        {detailMember && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div><strong>Nama Panggilan:</strong> {detailMember.nickname || '-'}</div>
            <div><strong>Kontak:</strong> {detailMember.contact || '-'}</div>
            <div><strong>Kategori:</strong> {detailMember.category}</div>
            <div><strong>Jabatan:</strong> {detailMember.position || '-'}</div>
            <div><strong>Wilayah:</strong> {detailMember.region}</div>
            <div><strong>Jenis Keanggotaan:</strong> {detailMember.membershipType || '-'}</div>
            <div><strong>Pendidikan:</strong> {detailMember.education || '-'}</div>
            <div><strong>Tanggal Bergabung:</strong> {detailMember.joinDate || '-'}</div>
            <div className="sm:col-span-2"><strong>Keahlian:</strong> {detailMember.skills || '-'}</div>
            <div className="sm:col-span-2"><strong>Jadwal Ketersediaan:</strong> {detailMember.availability || '-'}</div>
            <div className="sm:col-span-2"><strong>Deskripsi Pekerjaan:</strong> {detailMember.jobDesc || '-'}</div>
            <div className="sm:col-span-2"><strong>Riwayat Aktivitas:</strong> {detailMember.activityHistory || '-'}</div>
            <div className="sm:col-span-2"><strong>Evaluasi Kinerja:</strong> {detailMember.performanceEval || '-'}</div>
            <div className="sm:col-span-2"><strong>Catatan Internal:</strong> {detailMember.internalNotes || '-'}</div>
          </div>
        )}
      </Modal>

      {/* Modal Tambah / Ubah */}
      <Modal
        open={modalOpen}
        title={editing ? `Ubah Anggota: ${editing.fullName}` : 'Tambah Anggota Tim Baru'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-3xl"
        footer={
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div>
              {editing && (
                <button
                  type="button"
                  onClick={() => setDeleteDialog({ mode: 'single', member: editing })}
                  className={btnDangerCls}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Anggota
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className={btnOutlineCls}>
                Batal
              </button>
              <button type="submit" form="team-form" disabled={saving} className={btnPinkCls}>
                {saving ? 'Menyimpan...' : 'Simpan Anggota'}
              </button>
            </div>
          </div>
        }
      >
        <form id="team-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Nama Lengkap</label>
            <input
              className={inputCls}
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Nama Panggilan</label>
            <input
              className={inputCls}
              value={form.nickname}
              onChange={(e) => setForm({ ...form, nickname: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Kategori Anggota</label>
            <select
              className={inputCls}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {TEAM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Jabatan</label>
            <input
              className={inputCls}
              value={form.position}
              onChange={(e) => setForm({ ...form, position: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Wilayah Penugasan</label>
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
            <label className={labelCls}>Status Keanggotaan</label>
            <select
              className={inputCls}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as TeamMember['status'] })}
            >
              <option value="Aktif">Aktif</option>
              <option value="Cuti">Cuti</option>
              <option value="Magang">Magang</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Nomor Kontak</label>
            <input
              className={inputCls}
              value={form.contact}
              onChange={(e) => setForm({ ...form, contact: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Jenis Keanggotaan</label>
            <input
              className={inputCls}
              value={form.membershipType}
              onChange={(e) => setForm({ ...form, membershipType: e.target.value })}
              placeholder="Penuh Waktu / Paruh Waktu / Mitra"
            />
          </div>
          <div>
            <label className={labelCls}>Pendidikan</label>
            <input
              className={inputCls}
              value={form.education}
              onChange={(e) => setForm({ ...form, education: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Tanggal Bergabung</label>
            <input
              type="date"
              className={inputCls}
              value={form.joinDate}
              onChange={(e) => setForm({ ...form, joinDate: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Keahlian</label>
            <input
              className={inputCls}
              value={form.skills}
              onChange={(e) => setForm({ ...form, skills: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Jadwal Ketersediaan</label>
            <input
              className={inputCls}
              value={form.availability}
              onChange={(e) => setForm({ ...form, availability: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Deskripsi Pekerjaan</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.jobDesc}
              onChange={(e) => setForm({ ...form, jobDesc: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Riwayat Aktivitas</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.activityHistory}
              onChange={(e) => setForm({ ...form, activityHistory: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Evaluasi Kinerja</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.performanceEval}
              onChange={(e) => setForm({ ...form, performanceEval: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Catatan Internal (Rekrutmen / Pergantian)</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.internalNotes}
              onChange={(e) => setForm({ ...form, internalNotes: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteDialog)}
        loading={deleting}
        title={deleteDialog?.mode === 'selected' ? 'Hapus Anggota Terpilih' : 'Hapus Anggota Tim'}
        description={
          deleteDialog?.mode === 'selected'
            ? `Anda yakin ingin menghapus ${deleteDialog.ids.length} anggota tim yang dipilih?`
            : deleteDialog?.mode === 'single'
              ? `Anda yakin ingin menghapus "${deleteDialog.member.fullName}" dari database tim Dampingcare?`
              : ''
        }
        confirmLabel={
          deleteDialog?.mode === 'selected'
            ? `Ya, Hapus ${deleteDialog.ids.length} Anggota`
            : 'Ya, Hapus Anggota'
        }
        onCancel={() => setDeleteDialog(null)}
        onConfirm={executeDelete}
      />
    </div>
  );
}
