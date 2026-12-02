import React, { useMemo, useState } from 'react';
import { Download, Edit2, ExternalLink, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { DOCUMENT_CATEGORIES, type DocumentRecord } from '../types/dampingcare';
import { clearAllModuleData, deleteRecord, deleteRecordsBatch } from '../lib/firestoreRepo';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import {
  DocumentEditorModal,
  DocumentPreviewModal,
  downloadDocumentRecord,
} from '../components/DocumentFormAndPreviewModal';
import {
  EmptyState,
  PageHeader,
  btnDangerCls,
  btnOutlineCls,
  btnPinkCls,
  inputCls,
} from '../components/UiPrimitives';

export function DocumentsPage({
  uid,
  documents,
  notify,
}: {
  uid: string;
  documents: DocumentRecord[];
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [catFilter, setCatFilter] = useState('Semua');
  const [search, setSearch] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<DocumentRecord | null>(null);
  const [previewDoc, setPreviewDoc] = useState<DocumentRecord | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<
    | { mode: 'single'; docItem: DocumentRecord }
    | { mode: 'selected'; ids: string[] }
    | { mode: 'all' }
    | null
  >(null);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of DOCUMENT_CATEGORIES) map.set(c, 0);
    for (const d of documents) {
      map.set(d.category, (map.get(d.category) || 0) + 1);
    }
    return map;
  }, [documents]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((d) => {
      if (catFilter !== 'Semua' && d.category !== catFilter) return false;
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
  }, [documents, catFilter, search]);

  const visibleSelectedIds = useMemo(() => {
    const valid = new Set(documents.map((d) => d.id));
    return selectedIds.filter((id) => valid.has(id));
  }, [selectedIds, documents]);

  const filteredIds = useMemo(() => filtered.map((d) => d.id), [filtered]);
  const allFilteredSelected =
    filteredIds.length > 0 && filteredIds.every((id) => visibleSelectedIds.includes(id));

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const set = new Set(filteredIds);
      setSelectedIds((prev) => prev.filter((id) => !set.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const openAdd = () => {
    setEditingDoc(null);
    setEditorOpen(true);
  };

  const openEdit = (d: DocumentRecord) => {
    setEditingDoc(d);
    setEditorOpen(true);
  };

  const executeDelete = async () => {
    if (!deleteDialog) return;
    setDeleting(true);
    try {
      if (deleteDialog.mode === 'single') {
        const d = deleteDialog.docItem;
        await deleteRecord(
          uid,
          'documents',
          d.id,
          'Pusat Dokumen',
          `Menghapus dokumen: ${d.title}`,
        );
        setSelectedIds((prev) => prev.filter((id) => id !== d.id));
        if (previewDoc?.id === d.id) setPreviewDoc(null);
        if (editingDoc?.id === d.id) setEditorOpen(false);
        notify('success', 'Dokumen berhasil dihapus.');
      } else if (deleteDialog.mode === 'selected') {
        await deleteRecordsBatch(
          uid,
          'documents',
          deleteDialog.ids,
          'Pusat Dokumen',
          `Menghapus ${deleteDialog.ids.length} dokumen terpilih`,
        );
        setSelectedIds([]);
        notify('success', `${deleteDialog.ids.length} dokumen berhasil dihapus.`);
      } else {
        const count = await clearAllModuleData(
          uid,
          'documents',
          'Pusat Dokumen',
          'Menghapus seluruh arsip dokumen',
        );
        setSelectedIds([]);
        notify('success', `${count} dokumen berhasil dihapus.`);
      }
      setDeleteDialog(null);
    } catch {
      notify('error', 'Gagal menghapus dokumen.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pusat Dokumen Dampingcare"
        subtitle="Tempat penyimpanan terpusat 9 folder penting: SOP, perusahaan, administrasi, keuangan, tim, regional, proyek, pemasaran, & kemitraan."
        actions={
          <>
            {documents.length > 0 && (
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
              Unggah / Simpan Dokumen
            </button>
          </>
        }
      />

      {/* Filter Kategori & Pencarian */}
      <div className="bg-white border border-[#e6eff7] rounded-2xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#94a3b8] absolute left-3 top-2.5" />
            <input
              className={`${inputCls} pl-9`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul dokumen, nama file, catatan, atau keterkaitan SOP..."
            />
          </div>
          {filtered.length > 0 && (
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#e6eff7] bg-[#fafcff] text-xs font-semibold text-[#334155] cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={allFilteredSelected}
                onChange={toggleSelectAllFiltered}
                className="w-4 h-4 accent-[#e88bb5] cursor-pointer"
              />
              Pilih Semua ({filtered.length})
            </label>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCatFilter('Semua')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
              catFilter === 'Semua'
                ? 'bg-[#fce8f1] border-[#e88bb5] text-[#c24d84]'
                : 'bg-[#fafcff] border-[#e6eff7] text-[#475569] hover:border-[#91c9f4]'
            }`}
          >
            Semua ({documents.length})
          </button>
          {DOCUMENT_CATEGORIES.map((c) => {
            const count = categoryCounts.get(c) || 0;
            const active = catFilter === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCatFilter(c)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#fce8f1] border-[#e88bb5] text-[#c24d84]'
                    : 'bg-[#fafcff] border-[#e6eff7] text-[#475569] hover:border-[#91c9f4]'
                }`}
              >
                {c} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {visibleSelectedIds.length > 0 && (
        <div className="bg-[#fdecef] border border-[#f6cbd3] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold text-[#991b1b]">
            {visibleSelectedIds.length} dokumen dipilih untuk dihapus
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
          title="Belum Ada Dokumen Tersimpan"
          description="Unggah SOP (PDF, Word, Excel, Gambar, atau Teks), template MoU, dokumen perusahaan, atau tautan Google Drive penting."
          actionLabel="Simpan Dokumen Sekarang"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((d) => {
            const isChecked = visibleSelectedIds.includes(d.id);
            const safeUrl =
              d.externalUrl &&
              (d.externalUrl.startsWith('http://') || d.externalUrl.startsWith('https://'))
                ? d.externalUrl
                : '';
            return (
              <div
                key={d.id}
                className={`bg-white border rounded-2xl p-5 flex flex-col justify-between gap-3 transition-colors ${
                  isChecked ? 'border-[#e88bb5] bg-[#fff8fb]' : 'border-[#e6eff7]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#4a90c4]">{d.category}</span>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleSelectOne(d.id)}
                      aria-label={`Pilih dokumen ${d.title}`}
                      className="w-4 h-4 accent-[#e88bb5] cursor-pointer"
                    />
                  </div>
                  <h3 className="text-sm font-extrabold text-[#1f2937] mt-1">{d.title}</h3>
                  {d.relatedTo && (
                    <div className="text-[11px] font-semibold text-[#c24d84] mt-0.5">
                      Bagian: {d.relatedTo}
                    </div>
                  )}
                  <div className="text-[11px] text-[#64748b] mt-1 font-mono-tabular">
                    {d.fileName || 'Dokumen Teks / Tautan'} {d.sizeLabel ? `· ${d.sizeLabel}` : ''}
                  </div>
                  {d.notes && <p className="text-xs text-[#475569] mt-2">{d.notes}</p>}
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2563eb] hover:underline mt-2"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Buka Tautan Dokumen
                    </a>
                  )}
                </div>

                <div className="pt-3 border-t border-[#f1f5f9] flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(d)}
                      className={`${btnOutlineCls} px-2.5 py-1.5`}
                    >
                      <Eye className="w-3 h-3" />
                      Lihat
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadDocumentRecord(d)}
                      className={`${btnOutlineCls} px-2.5 py-1.5`}
                    >
                      <Download className="w-3 h-3" />
                      Unduh
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(d)}
                      className={`${btnOutlineCls} px-2.5 py-1.5`}
                    >
                      <Edit2 className="w-3 h-3" />
                      Ubah
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteDialog({ mode: 'single', docItem: d })}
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

      <DocumentPreviewModal
        docItem={previewDoc}
        onClose={() => setPreviewDoc(null)}
        onEdit={(docItem) => openEdit(docItem)}
        onDelete={(docItem) => setDeleteDialog({ mode: 'single', docItem })}
      />

      <DocumentEditorModal
        open={editorOpen}
        uid={uid}
        editing={editingDoc}
        defaultCategory={catFilter === 'Semua' ? 'SOP' : catFilter}
        onClose={() => setEditorOpen(false)}
        onRequestDelete={(docItem) => setDeleteDialog({ mode: 'single', docItem })}
        notify={notify}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteDialog)}
        loading={deleting}
        title={
          deleteDialog?.mode === 'all'
            ? 'Hapus Semua Dokumen'
            : deleteDialog?.mode === 'selected'
              ? 'Hapus Dokumen Terpilih'
              : 'Hapus Dokumen'
        }
        description={
          deleteDialog?.mode === 'all'
            ? `Anda yakin ingin menghapus seluruh ${documents.length} dokumen di Pusat Dokumen?`
            : deleteDialog?.mode === 'selected'
              ? `Anda yakin ingin menghapus ${deleteDialog.ids.length} dokumen yang dipilih?`
              : deleteDialog?.mode === 'single'
                ? `Anda yakin ingin menghapus dokumen "${deleteDialog.docItem.title}"?`
                : ''
        }
        confirmLabel={
          deleteDialog?.mode === 'all'
            ? 'Ya, Hapus Semua'
            : deleteDialog?.mode === 'selected'
              ? `Ya, Hapus ${deleteDialog.ids.length} Dokumen`
              : 'Ya, Hapus Dokumen'
        }
        onCancel={() => setDeleteDialog(null)}
        onConfirm={executeDelete}
      />
    </div>
  );
}
