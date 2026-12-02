import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit2,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  Paperclip,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  BUSINESS_SUBCATEGORIES,
  type BusinessRecord,
  type DocumentRecord,
} from '../types/dampingcare';
import { addRecord, deleteRecord, updateRecord } from '../lib/firestoreRepo';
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
  btnBlueCls,
  btnDangerCls,
  btnOutlineCls,
  btnPinkCls,
  inputCls,
  labelCls,
} from '../components/UiPrimitives';

function mapSubCategoryToDocCategory(subCat: string): string {
  if (subCat === 'SOP dan Kebijakan Internal') return 'SOP';
  if (subCat === 'Administrasi Bisnis') return 'Dokumen Administrasi';
  if (subCat === 'Kerja Sama dan Kemitraan') return 'Dokumen Kemitraan';
  if (subCat === 'Pengembangan Layanan') return 'Dokumen Proyek';
  return 'Dokumen Perusahaan';
}

export function BusinessPage({
  uid,
  records,
  documents,
  notify,
}: {
  uid: string;
  records: BusinessRecord[];
  documents: DocumentRecord[];
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [selectedCat, setSelectedCat] = useState<string>('Semua');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BusinessRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BusinessRecord | null>(null);

  // Document vault state inside Manajemen Bisnis (SOP, Administrasi, Perusahaan, dll.)
  const [docScope, setDocScope] = useState<'relevan' | 'semua'>('relevan');
  const [docEditorOpen, setDocEditorOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<DocumentRecord | null>(null);
  const [docDefaultCategory, setDocDefaultCategory] = useState<string>('SOP');
  const [docDefaultRelatedTo, setDocDefaultRelatedTo] = useState<string>(
    'SOP dan Kebijakan Internal',
  );
  const [previewDoc, setPreviewDoc] = useState<DocumentRecord | null>(null);
  const [deleteDocTarget, setDeleteDocTarget] = useState<DocumentRecord | null>(null);
  const [deletingDoc, setDeletingDoc] = useState(false);

  const [form, setForm] = useState({
    subCategory: BUSINESS_SUBCATEGORIES[0] as string,
    title: '',
    summary: '',
    status: 'Aktif' as BusinessRecord['status'],
    targetDate: '',
    pic: 'Founder',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (selectedCat !== 'Semua' && r.subCategory !== selectedCat) return false;
      if (
        q &&
        !r.title.toLowerCase().includes(q) &&
        !r.summary.toLowerCase().includes(q) &&
        !r.subCategory.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [records, selectedCat, search]);

  const businessDocs = useMemo(() => {
    const allowedBizCats = new Set([
      'SOP',
      'Dokumen Perusahaan',
      'Dokumen Administrasi',
      'Dokumen Kemitraan',
    ]);
    const q = search.trim().toLowerCase();

    return documents.filter((d) => {
      if (docScope === 'relevan' && selectedCat !== 'Semua') {
        const mappedCat = mapSubCategoryToDocCategory(selectedCat);
        const matchesCat = d.category === mappedCat;
        const matchesRel = (d.relatedTo || '').toLowerCase().includes(selectedCat.toLowerCase());
        if (!matchesCat && !matchesRel) return false;
      } else if (docScope === 'relevan') {
        if (!allowedBizCats.has(d.category) && !(d.relatedTo || '').trim()) return false;
      }

      if (
        q &&
        !d.title.toLowerCase().includes(q) &&
        !(d.fileName || '').toLowerCase().includes(q) &&
        !(d.notes || '').toLowerCase().includes(q) &&
        !(d.relatedTo || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [documents, docScope, selectedCat, search]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      subCategory: selectedCat === 'Semua' ? BUSINESS_SUBCATEGORIES[0] : selectedCat,
      title: '',
      summary: '',
      status: 'Aktif',
      targetDate: new Date().toISOString().slice(0, 10),
      pic: 'Founder',
    });
    setModalOpen(true);
  };

  const openEdit = (item: BusinessRecord) => {
    setEditing(item);
    setForm({
      subCategory: item.subCategory,
      title: item.title,
      summary: item.summary,
      status: item.status,
      targetDate: item.targetDate || '',
      pic: item.pic || 'Founder',
    });
    setModalOpen(true);
  };

  const openAttachDoc = (subCat: string, recordTitle?: string) => {
    setEditingDoc(null);
    setDocDefaultCategory(mapSubCategoryToDocCategory(subCat));
    setDocDefaultRelatedTo(recordTitle ? `${subCat} — ${recordTitle}` : subCat);
    setDocEditorOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      notify('error', 'Judul poin bisnis wajib diisi.');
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
          'Manajemen Bisnis',
          `Mengubah ${form.subCategory}: ${form.title}`,
        );
        notify('success', 'Data manajemen bisnis berhasil diperbarui.');
      } else {
        await addRecord(
          uid,
          'businessRecords',
          'biz',
          form,
          'Manajemen Bisnis',
          `Menambah ${form.subCategory}: ${form.title}`,
        );
        notify('success', 'Data manajemen bisnis berhasil ditambahkan.');
      }
      setModalOpen(false);
    } catch {
      notify('error', 'Gagal menyimpan data manajemen bisnis.');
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
        'Manajemen Bisnis',
        `Menghapus: ${deleteTarget.title}`,
      );
      if (editing?.id === deleteTarget.id) setModalOpen(false);
      setDeleteTarget(null);
      notify('success', 'Catatan bisnis dihapus.');
    } catch {
      notify('error', 'Gagal menghapus catatan bisnis.');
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
        `Menghapus dokumen: ${deleteDocTarget.title}`,
      );
      if (previewDoc?.id === deleteDocTarget.id) setPreviewDoc(null);
      if (editingDoc?.id === deleteDocTarget.id) setDocEditorOpen(false);
      setDeleteDocTarget(null);
      notify('success', 'Dokumen penting berhasil dihapus.');
    } catch {
      notify('error', 'Gagal menghapus dokumen.');
    } finally {
      setDeletingDoc(false);
    }
  };

  const findLinkedDocsForRecord = (item: BusinessRecord) => {
    const titleLower = item.title.toLowerCase();
    return documents.filter((d) => {
      const rel = (d.relatedTo || '').toLowerCase();
      return rel.includes(titleLower);
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Bisnis & SOP Dampingcare"
        subtitle="Pusat pengelolaan 14 pilar strategi, SOP & kebijakan internal, administrasi bisnis, beserta brankas dokumen penting."
        actions={
          <>
            <button
              type="button"
              onClick={() =>
                openAttachDoc(
                  selectedCat === 'Semua' ? 'SOP dan Kebijakan Internal' : selectedCat,
                )
              }
              className={btnBlueCls}
            >
              <Paperclip className="w-3.5 h-3.5" />
              Taruh Dokumen SOP / Penting
            </button>
            <button type="button" onClick={openAdd} className={btnPinkCls}>
              <Plus className="w-3.5 h-3.5" />
              Tambah Catatan Bisnis
            </button>
          </>
        }
      />

      <div className="bg-white border border-[#e6eff7] rounded-2xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#94a3b8] absolute left-3 top-2.5" />
            <input
              className={`${inputCls} pl-9`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul SOP, kebijakan, dokumen, atau strategi bisnis..."
            />
          </div>
          <select
            className={`${inputCls} sm:w-72`}
            value={selectedCat}
            onChange={(e) => setSelectedCat(e.target.value)}
            aria-label="Filter Subkategori Bisnis"
          >
            <option value="Semua">Semua 14 Subkategori ({records.length})</option>
            {BUSINESS_SUBCATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            'Semua',
            'SOP dan Kebijakan Internal',
            'Administrasi Bisnis',
            'Profil Perusahaan',
            'Model Bisnis',
            'Kerja Sama dan Kemitraan',
          ].map((quickCat) => (
            <button
              key={quickCat}
              type="button"
              onClick={() => setSelectedCat(quickCat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                selectedCat === quickCat
                  ? 'bg-[#fce8f1] border-[#e88bb5] text-[#c24d84]'
                  : 'bg-[#fafcff] border-[#e6eff7] text-[#475569] hover:border-[#91c9f4]'
              }`}
            >
              {quickCat === 'Semua' ? 'Semua Pilar' : quickCat}
            </button>
          ))}
        </div>
      </div>

      {/* Brankas Dokumen Penting & Lampiran SOP / Administrasi */}
      <div className="bg-white border border-[#f5cee0] rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-[#1f2937] flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-[#e88bb5]" />
              Tempat Dokumen Penting (SOP, Kebijakan, Administrasi & Perusahaan)
            </h3>
            <p className="text-xs text-[#64748b] mt-0.5">
              Unggah file PDF, Word, Excel, gambar, atau tempel tautan Google Drive penting di sini — otomatis tersinkronisasi dengan Pusat Dokumen.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex bg-[#f4f8fc] p-1 rounded-xl border border-[#e6eff7]">
              <button
                type="button"
                onClick={() => setDocScope('relevan')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  docScope === 'relevan' ? 'bg-white text-[#d974a2] shadow-xs' : 'text-[#64748b]'
                }`}
              >
                Sesuai Subkategori
              </button>
              <button
                type="button"
                onClick={() => setDocScope('semua')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  docScope === 'semua' ? 'bg-white text-[#4a90c4] shadow-xs' : 'text-[#64748b]'
                }`}
              >
                Semua Arsip ({documents.length})
              </button>
            </div>
            <button
              type="button"
              onClick={() =>
                openAttachDoc(
                  selectedCat === 'Semua' ? 'SOP dan Kebijakan Internal' : selectedCat,
                )
              }
              className={btnPinkCls}
            >
              <Plus className="w-3.5 h-3.5" />
              Unggah / Taruh Dokumen
            </button>
          </div>
        </div>

        {businessDocs.length === 0 ? (
          <div className="p-4 rounded-xl border border-dashed border-[#91c9f4] bg-[#f7fbff] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#475569]">
              Belum ada file dokumen penting untuk bagian{' '}
              <strong>{selectedCat === 'Semua' ? 'SOP & Bisnis' : selectedCat}</strong>.
            </span>
            <button
              type="button"
              onClick={() =>
                openAttachDoc(
                  selectedCat === 'Semua' ? 'SOP dan Kebijakan Internal' : selectedCat,
                )
              }
              className={btnOutlineCls}
            >
              <Paperclip className="w-3.5 h-3.5" />
              Unggah Dokumen Pertama
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {businessDocs.map((d) => {
              const safeUrl =
                d.externalUrl &&
                (d.externalUrl.startsWith('http://') || d.externalUrl.startsWith('https://'))
                  ? d.externalUrl
                  : '';
              return (
                <div
                  key={d.id}
                  className="p-3.5 rounded-xl border border-[#e6eff7] bg-[#fafcff] flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#4a90c4] truncate">
                        {d.category}
                      </span>
                      {d.sizeLabel && (
                        <span className="text-[10px] font-mono-tabular text-[#64748b] shrink-0">
                          {d.sizeLabel}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-extrabold text-[#1f2937] mt-1 flex items-start gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-[#e88bb5] shrink-0 mt-0.5" />
                      <span>{d.title}</span>
                    </div>
                    {d.relatedTo && (
                      <div className="text-[11px] text-[#c24d84] font-semibold mt-0.5">
                        {d.relatedTo}
                      </div>
                    )}
                    {d.fileName && (
                      <div className="text-[11px] text-[#64748b] font-mono-tabular mt-0.5 truncate">
                        {d.fileName}
                      </div>
                    )}
                    {d.notes && <div className="text-[11px] text-[#475569] mt-1">{d.notes}</div>}
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2563eb] hover:underline mt-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Buka Tautan
                      </a>
                    )}
                  </div>
                  <div className="pt-2 border-t border-[#e6eff7] flex flex-wrap items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(d)}
                        className={`${btnOutlineCls} px-2 py-1 text-[11px]`}
                      >
                        <Eye className="w-3 h-3" />
                        Lihat
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadDocumentRecord(d)}
                        className={`${btnOutlineCls} px-2 py-1 text-[11px]`}
                      >
                        <Download className="w-3 h-3" />
                        Unduh
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDoc(d);
                          setDocEditorOpen(true);
                        }}
                        className={`${btnOutlineCls} px-2 py-1 text-[11px]`}
                      >
                        <Edit2 className="w-3 h-3" />
                        Ubah
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteDocTarget(d)}
                      className={`${btnDangerCls} px-2 py-1 text-[11px]`}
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
      </div>

      {/* Daftar Catatan Pilar & SOP */}
      {filtered.length === 0 ? (
        <EmptyState
          title="Belum Ada Catatan pada Subkategori Ini"
          description="Tambahkan profil perusahaan, model bisnis, rencana jangka pendek, atau SOP internal Dampingcare."
          actionLabel="Tambah Catatan Bisnis"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const linkedDocs = findLinkedDocsForRecord(item);
            return (
              <div
                key={item.id}
                className="bg-white border border-[#e6eff7] rounded-2xl p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#64748b] mb-1.5">
                    <span className="font-bold text-[#4a90c4] truncate">{item.subCategory}</span>
                    <StatusText status={item.status} />
                  </div>
                  <h3 className="text-sm font-extrabold text-[#1f2937]">{item.title}</h3>
                  <p className="text-xs text-[#475569] mt-2 whitespace-pre-line leading-relaxed">
                    {item.summary}
                  </p>

                  {linkedDocs.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-[#f1f5f9] space-y-1.5">
                      <div className="text-[11px] font-bold text-[#334155]">
                        Dokumen Terlampir ({linkedDocs.length}):
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {linkedDocs.map((ld) => (
                          <button
                            key={ld.id}
                            type="button"
                            onClick={() => setPreviewDoc(ld)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#f7fbff] border border-[#cde4f7] text-[11px] font-semibold text-[#1e3a5f] hover:border-[#e88bb5] cursor-pointer"
                          >
                            <Paperclip className="w-3 h-3 text-[#4a90c4]" />
                            {ld.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#f1f5f9] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748b]">
                  <span>
                    PIC: <strong className="text-[#1f2937]">{item.pic || 'Founder'}</strong>
                    {item.targetDate ? ` · Target: ${item.targetDate}` : ''}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openAttachDoc(item.subCategory, item.title)}
                      className={`${btnOutlineCls} px-2.5 py-1.5`}
                    >
                      <Paperclip className="w-3 h-3" />
                      Lampirkan Dokumen
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className={`${btnOutlineCls} px-2.5 py-1.5`}
                    >
                      <Edit2 className="w-3 h-3" />
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className={btnDangerCls}
                    >
                      <Trash2 className="w-3 h-3" />
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Ubah Catatan Bisnis' : 'Tambah Catatan Bisnis'}
        onClose={() => setModalOpen(false)}
        footer={
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {editing && (
                <button
                  type="button"
                  onClick={() => setDeleteTarget(editing)}
                  className={btnDangerCls}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Catatan
                </button>
              )}
              <button
                type="button"
                onClick={() => openAttachDoc(form.subCategory, form.title || undefined)}
                className={btnBlueCls}
              >
                <Paperclip className="w-3.5 h-3.5" />
                Lampirkan File / SOP
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className={btnOutlineCls}>
                Batal
              </button>
              <button type="submit" form="biz-form" disabled={saving} className={btnPinkCls}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        }
      >
        <form id="biz-form" onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className={labelCls}>Subkategori Bisnis</label>
            <select
              className={inputCls}
              value={form.subCategory}
              onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
            >
              {BUSINESS_SUBCATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                <option value="Draft">Draft</option>
                <option value="Review">Review</option>
                <option value="Selesai">Selesai</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Penanggung Jawab</label>
              <input
                className={inputCls}
                value={form.pic}
                onChange={(e) => setForm({ ...form, pic: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Tanggal Target</label>
              <input
                type="date"
                className={inputCls}
                value={form.targetDate}
                onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Uraian & Isi Kebijakan / Strategi / SOP</label>
            <textarea
              className={inputCls}
              rows={5}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              required
            />
          </div>
        </form>
      </Modal>

      <DocumentEditorModal
        open={docEditorOpen}
        uid={uid}
        editing={editingDoc}
        defaultCategory={docDefaultCategory}
        defaultRelatedTo={docDefaultRelatedTo}
        onClose={() => setDocEditorOpen(false)}
        onRequestDelete={(docItem) => setDeleteDocTarget(docItem)}
        notify={notify}
      />

      <DocumentPreviewModal
        docItem={previewDoc}
        onClose={() => setPreviewDoc(null)}
        onEdit={(docItem) => {
          setEditingDoc(docItem);
          setDocEditorOpen(true);
        }}
        onDelete={(docItem) => setDeleteDocTarget(docItem)}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        loading={deleting}
        title="Hapus Catatan Bisnis"
        description={
          deleteTarget
            ? `Anda yakin ingin menghapus catatan "${deleteTarget.title}" (${deleteTarget.subCategory})?`
            : ''
        }
        confirmLabel="Ya, Hapus Catatan"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={executeDelete}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteDocTarget)}
        loading={deletingDoc}
        title="Hapus Dokumen Penting"
        description={
          deleteDocTarget
            ? `Anda yakin ingin menghapus dokumen "${deleteDocTarget.title}"?`
            : ''
        }
        confirmLabel="Ya, Hapus Dokumen"
        onCancel={() => setDeleteDocTarget(null)}
        onConfirm={executeDeleteDoc}
      />
    </div>
  );
}
