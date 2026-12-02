import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit2,
  Eye,
  FileText,
  FolderOpen,
  Paperclip,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { SEVEN_REGIONS, type DocumentRecord, type PartnershipItem } from '../types/dampingcare';
import { addRecord, deleteRecord, updateRecord } from '../lib/firestoreRepo';
import { formatDateId } from '../lib/exportUtils';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import {
  DocumentEditorModal,
  DocumentPreviewModal,
  downloadDocumentRecord,
} from '../components/DocumentFormAndPreviewModal';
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

export function PartnershipsPage({
  uid,
  partnerships,
  documents,
  notify,
}: {
  uid: string;
  partnerships: PartnershipItem[];
  documents: DocumentRecord[];
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PartnershipItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PartnershipItem | null>(null);

  const [docEditorOpen, setDocEditorOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<DocumentRecord | null>(null);
  const [docDefaultRelatedTo, setDocDefaultRelatedTo] = useState('');
  const [previewDoc, setPreviewDoc] = useState<DocumentRecord | null>(null);
  const [deleteDocTarget, setDeleteDocTarget] = useState<DocumentRecord | null>(null);
  const [deletingDoc, setDeletingDoc] = useState(false);

  const [form, setForm] = useState({
    partnerName: '',
    partnerType: 'Klinik Kesehatan',
    organization: '',
    contactName: '',
    contactPhone: '',
    region: 'Solo',
    date: new Date().toISOString().slice(0, 10),
    status: 'Prospek' as PartnershipItem['status'],
    coopForm: '',
    docRef: '',
    commNotes: '',
    history: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return partnerships.filter((p) => {
      if (regionFilter !== 'Semua' && p.region !== regionFilter) return false;
      if (statusFilter !== 'Semua' && p.status !== statusFilter) return false;
      if (
        q &&
        !p.partnerName.toLowerCase().includes(q) &&
        !p.organization.toLowerCase().includes(q) &&
        !(p.contactName || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [partnerships, regionFilter, statusFilter, search]);

  const partnershipDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((d) => {
      const isPartnerDoc =
        d.category === 'Dokumen Kemitraan' ||
        (d.relatedTo || '').toLowerCase().includes('kemitraan') ||
        (d.relatedTo || '').toLowerCase().includes('mou');
      if (!isPartnerDoc) return false;
      if (
        q &&
        !d.title.toLowerCase().includes(q) &&
        !(d.fileName || '').toLowerCase().includes(q) &&
        !(d.relatedTo || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [documents, search]);

  const findLinkedDocsForPartner = (p: PartnershipItem) => {
    const partnerLower = p.partnerName.toLowerCase();
    const orgLower = p.organization.toLowerCase();
    return documents.filter((d) => {
      const rel = (d.relatedTo || '').toLowerCase();
      return (
        (partnerLower.length > 2 && rel.includes(partnerLower)) ||
        (orgLower.length > 2 && rel.includes(orgLower))
      );
    });
  };

  const openAdd = () => {
    setEditing(null);
    setForm({
      partnerName: '',
      partnerType: 'Klinik Kesehatan',
      organization: '',
      contactName: '',
      contactPhone: '',
      region: 'Solo',
      date: new Date().toISOString().slice(0, 10),
      status: 'Prospek',
      coopForm: '',
      docRef: '',
      commNotes: '',
      history: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: PartnershipItem) => {
    setEditing(p);
    setForm({
      partnerName: p.partnerName,
      partnerType: p.partnerType || 'Klinik Kesehatan',
      organization: p.organization,
      contactName: p.contactName || '',
      contactPhone: p.contactPhone || '',
      region: p.region,
      date: p.date || '',
      status: p.status,
      coopForm: p.coopForm || '',
      docRef: p.docRef || '',
      commNotes: p.commNotes || '',
      history: p.history || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.partnerName.trim() || !form.organization.trim()) {
      notify('error', 'Nama mitra dan instansi wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateRecord(
          uid,
          'partnerships',
          editing.id,
          form,
          'Kemitraan',
          `Memperbarui mitra: ${form.partnerName} (${form.status})`,
        );
        notify('success', 'Data kemitraan diperbarui.');
      } else {
        await addRecord(
          uid,
          'partnerships',
          'ptr',
          form,
          'Kemitraan',
          `Menambah mitra baru: ${form.partnerName}`,
        );
        notify('success', 'Mitra baru berhasil ditambahkan.');
      }
      setModalOpen(false);
    } catch {
      notify('error', 'Gagal menyimpan data kemitraan.');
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
        'partnerships',
        deleteTarget.id,
        'Kemitraan',
        `Menghapus mitra: ${deleteTarget.partnerName}`,
      );
      if (editing?.id === deleteTarget.id) setModalOpen(false);
      setDeleteTarget(null);
      notify('success', 'Mitra dihapus.');
    } catch {
      notify('error', 'Gagal menghapus mitra.');
    } finally {
      setDeleting(false);
    }
  };

  const executeDeleteDoc = async () => {
    if (!deleteDocTarget) return;
    setDeletingDoc(true);
    try {
      await deleteRecord(
        uid,
        'documents',
        deleteDocTarget.id,
        'Pusat Dokumen',
        `Menghapus dokumen kemitraan: ${deleteDocTarget.title}`,
      );
      if (previewDoc?.id === deleteDocTarget.id) setPreviewDoc(null);
      if (editingDoc?.id === deleteDocTarget.id) setDocEditorOpen(false);
      setDeleteDocTarget(null);
      notify('success', 'Dokumen kemitraan berhasil dihapus.');
    } catch {
      notify('error', 'Gagal menghapus dokumen kemitraan.');
    } finally {
      setDeletingDoc(false);
    }
  };

  const openAttachPartnerDoc = (partnerLabel?: string) => {
    setEditingDoc(null);
    setDocDefaultRelatedTo(partnerLabel ? `Kemitraan — ${partnerLabel}` : 'Kemitraan & MoU');
    setDocEditorOpen(true);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Kemitraan dan Kerja Sama"
        subtitle="Database mitra klinik, rumah sakit, komunitas, apotek, dokumen MoU, dan riwayat komunikasi."
        actions={
          <>
            <button
              type="button"
              onClick={() => openAttachPartnerDoc()}
              className={btnOutlineCls}
            >
              <Paperclip className="w-3.5 h-3.5" />
              Taruh Dokumen MoU
            </button>
            <button type="button" onClick={openAdd} className={btnPinkCls}>
              <Plus className="w-3.5 h-3.5" />
              Tambah Mitra Baru
            </button>
          </>
        }
      />

      <div className="bg-white border border-[#e6eff7] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#94a3b8] absolute left-3 top-2.5" />
          <input
            className={`${inputCls} pl-9`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama mitra, instansi, kontak..."
          />
        </div>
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
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="Semua">Semua Status Kerja Sama</option>
          {['Prospek', 'Negosiasi', 'Aktif', 'Evaluasi', 'Selesai'].map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Belum Ada Data Mitra"
          description="Catat instansi atau komunitas calon mitra Dampingcare untuk memantau tindak lanjut kerja sama."
          actionLabel="Tambah Mitra"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((p) => {
            const linkedDocs = findLinkedDocsForPartner(p);
            return (
              <div key={p.id} className="bg-white border border-[#e6eff7] rounded-2xl p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-[#4a90c4]">
                      {p.partnerType || 'Kemitraan'} · Wilayah {p.region}
                    </div>
                    <h3 className="text-sm font-extrabold text-[#1f2937] mt-0.5">{p.partnerName}</h3>
                    <div className="text-xs text-[#64748b]">{p.organization}</div>
                  </div>
                  <StatusText status={p.status} />
                </div>

                <div className="text-xs space-y-1 text-[#475569] pt-1">
                  <div>
                    <strong>Kontak PIC:</strong> {p.contactName || '-'} ({p.contactPhone || '-'})
                  </div>
                  <div>
                    <strong>Bentuk Kerja Sama:</strong> {p.coopForm || '-'}
                  </div>
                  <div>
                    <strong>Dokumen MoU:</strong> {p.docRef || '-'} · Tanggal: {formatDateId(p.date)}
                  </div>
                  <div>
                    <strong>Catatan Komunikasi:</strong> {p.commNotes || '-'}
                  </div>
                  <div>
                    <strong>Riwayat Kerja Sama:</strong> {p.history || '-'}
                  </div>
                </div>

                {linkedDocs.length > 0 && (
                  <div className="pt-2 border-t border-[#f1f5f9] space-y-1.5">
                    <div className="text-[11px] font-bold text-[#4a90c4] flex items-center gap-1.5">
                      <Paperclip className="w-3 h-3" />
                      Dokumen MoU / Berkas Terlampir ({linkedDocs.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {linkedDocs.map((doc) => (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#f4f8fc] hover:bg-[#e7f3fc] border border-[#dce8f5] text-[11px] font-semibold text-[#1f2937] cursor-pointer"
                        >
                          <FileText className="w-3 h-3 text-[#4a90c4] shrink-0" />
                          <span className="truncate max-w-[180px]">{doc.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-[#f1f5f9] flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openAttachPartnerDoc(`${p.partnerName} (${p.organization})`)}
                    className={`${btnOutlineCls} px-2.5 py-1.5`}
                  >
                    <Paperclip className="w-3 h-3" />
                    Lampirkan MoU
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className={`${btnOutlineCls} px-2.5 py-1.5`}
                  >
                    <Edit2 className="w-3 h-3" />
                    Ubah
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(p)}
                    className={btnDangerCls}
                  >
                    <Trash2 className="w-3 h-3" />
                    Hapus
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="bg-white border border-[#e6eff7] rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-[#1f2937] flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-[#e88bb5]" />
              Arsip Dokumen MoU & Kerja Sama ({partnershipDocs.length})
            </h3>
            <p className="text-xs text-[#64748b] mt-0.5">
              Simpan file MoU, PKS, surat penawaran, dan perjanjian mitra (otomatis tersinkron ke Pusat Dokumen).
            </p>
          </div>
          <button
            type="button"
            onClick={() => openAttachPartnerDoc()}
            className={btnPinkCls}
          >
            <Plus className="w-3.5 h-3.5" />
            Unggah Dokumen MoU
          </button>
        </div>

        {partnershipDocs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#d9e7f5] bg-[#fafcff] p-4 text-xs text-[#64748b] flex flex-wrap items-center justify-between gap-2">
            <span>Belum ada berkas MoU atau dokumen kemitraan yang diunggah.</span>
            <button
              type="button"
              onClick={() => openAttachPartnerDoc()}
              className="font-bold text-[#d974a2] hover:underline cursor-pointer"
            >
              + Unggah Dokumen Pertama
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {partnershipDocs.map((doc) => (
              <div
                key={doc.id}
                className="border border-[#e6eff7] rounded-xl p-3.5 bg-[#fafcff] flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-[#4a90c4]">{doc.category}</div>
                  <div className="text-xs font-extrabold text-[#1f2937]">{doc.title}</div>
                  {doc.relatedTo && (
                    <div className="text-[11px] text-[#d974a2] font-semibold truncate">
                      {doc.relatedTo}
                    </div>
                  )}
                  <div className="text-[11px] text-[#64748b] truncate">
                    {doc.fileName || 'Dokumen Teks'} {doc.sizeLabel ? `· ${doc.sizeLabel}` : ''}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#e6eff7]">
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(doc)}
                    className={`${btnOutlineCls} px-2 py-1 text-[11px]`}
                  >
                    <Eye className="w-3 h-3" />
                    Lihat
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadDocumentRecord(doc)}
                    className={`${btnOutlineCls} px-2 py-1 text-[11px]`}
                  >
                    <Download className="w-3 h-3" />
                    Unduh
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDoc(doc);
                      setDocDefaultRelatedTo(doc.relatedTo || '');
                      setDocEditorOpen(true);
                    }}
                    className={`${btnOutlineCls} px-2 py-1 text-[11px]`}
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteDocTarget(doc)}
                    className={`${btnDangerCls} px-2 py-1 text-[11px]`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={editing ? `Ubah Mitra: ${editing.partnerName}` : 'Tambah Mitra Baru'}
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
                  Hapus Mitra
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className={btnOutlineCls}>
                Batal
              </button>
              <button type="submit" form="partner-form" disabled={saving} className={btnPinkCls}>
                {saving ? 'Menyimpan...' : 'Simpan Mitra'}
              </button>
            </div>
          </div>
        }
      >
        <form id="partner-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Nama Mitra</label>
            <input
              className={inputCls}
              value={form.partnerName}
              onChange={(e) => setForm({ ...form, partnerName: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Jenis Kemitraan</label>
            <input
              className={inputCls}
              value={form.partnerType}
              onChange={(e) => setForm({ ...form, partnerType: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Instansi / Perusahaan</label>
            <input
              className={inputCls}
              value={form.organization}
              onChange={(e) => setForm({ ...form, organization: e.target.value })}
              required
            />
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
            <label className={labelCls}>Nama Kontak</label>
            <input
              className={inputCls}
              value={form.contactName}
              onChange={(e) => setForm({ ...form, contactName: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Nomor Kontak</label>
            <input
              className={inputCls}
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Tanggal Kerja Sama</label>
            <input
              type="date"
              className={inputCls}
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Status Kerja Sama</label>
            <select
              className={inputCls}
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as PartnershipItem['status'] })
              }
            >
              {['Prospek', 'Negosiasi', 'Aktif', 'Evaluasi', 'Selesai'].map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Bentuk Kerja Sama</label>
            <input
              className={inputCls}
              value={form.coopForm}
              onChange={(e) => setForm({ ...form, coopForm: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Referensi Dokumen Kerja Sama (MoU)</label>
            <input
              className={inputCls}
              value={form.docRef}
              onChange={(e) => setForm({ ...form, docRef: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Catatan Komunikasi</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.commNotes}
              onChange={(e) => setForm({ ...form, commNotes: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Riwayat Kerja Sama</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.history}
              onChange={(e) => setForm({ ...form, history: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        loading={deleting}
        title="Hapus Data Mitra"
        description={
          deleteTarget
            ? `Anda yakin ingin menghapus mitra "${deleteTarget.partnerName}" (${deleteTarget.organization})?`
            : ''
        }
        confirmLabel="Ya, Hapus Mitra"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={executeDelete}
      />

      <DocumentEditorModal
        open={docEditorOpen}
        uid={uid}
        editing={editingDoc}
        defaultCategory="Dokumen Kemitraan"
        defaultRelatedTo={docDefaultRelatedTo}
        onClose={() => setDocEditorOpen(false)}
        onRequestDelete={(docItem) => {
          setDocEditorOpen(false);
          setDeleteDocTarget(docItem);
        }}
        notify={notify}
      />

      <DocumentPreviewModal
        docItem={previewDoc}
        onClose={() => setPreviewDoc(null)}
        onEdit={(docItem) => {
          setEditingDoc(docItem);
          setDocDefaultRelatedTo(docItem.relatedTo || '');
          setDocEditorOpen(true);
        }}
        onDelete={(docItem) => setDeleteDocTarget(docItem)}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteDocTarget)}
        loading={deletingDoc}
        title="Hapus Dokumen Kemitraan"
        description={
          deleteDocTarget
            ? `Anda yakin ingin menghapus dokumen "${deleteDocTarget.title}" dari penyimpanan?`
            : ''
        }
        confirmLabel="Ya, Hapus Dokumen"
        onCancel={() => setDeleteDocTarget(null)}
        onConfirm={executeDeleteDoc}
      />
    </div>
  );
}
