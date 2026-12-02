import React, { useEffect, useState } from 'react';
import { Download, Edit2, ExternalLink, FileText, Trash2, Upload } from 'lucide-react';
import { DOCUMENT_CATEGORIES, type DocumentRecord } from '../types/dampingcare';
import { addRecord, updateRecord } from '../lib/firestoreRepo';
import { Modal } from './Modal';
import {
  btnBlueCls,
  btnDangerCls,
  btnOutlineCls,
  btnPinkCls,
  inputCls,
  labelCls,
} from './UiPrimitives';

export function downloadDocumentRecord(d: DocumentRecord): void {
  const content =
    d.contentPreview || `${d.title}\nKategori: ${d.category}\n${d.notes || ''}`;
  if (content.startsWith('data:')) {
    const a = document.createElement('a');
    a.href = content;
    a.download = d.fileName || `${d.title}.bin`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download =
    d.fileName || `${d.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

interface DocumentEditorModalProps {
  open: boolean;
  uid: string;
  editing: DocumentRecord | null;
  defaultCategory?: string;
  defaultRelatedTo?: string;
  onClose: () => void;
  onRequestDelete?: (docItem: DocumentRecord) => void;
  notify: (type: 'success' | 'error', text: string) => void;
}

export function DocumentEditorModal({
  open,
  uid,
  editing,
  defaultCategory = 'SOP',
  defaultRelatedTo = '',
  onClose,
  onRequestDelete,
  notify,
}: DocumentEditorModalProps) {
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [form, setForm] = useState({
    title: '',
    category: defaultCategory,
    fileName: '',
    mimeType: 'text/plain',
    sizeLabel: '',
    contentPreview: '',
    externalUrl: '',
    notes: '',
    relatedTo: defaultRelatedTo,
  });

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setForm({
        title: editing.title,
        category: editing.category || defaultCategory,
        fileName: editing.fileName || '',
        mimeType: editing.mimeType || 'text/plain',
        sizeLabel: editing.sizeLabel || '',
        contentPreview: editing.contentPreview || '',
        externalUrl: editing.externalUrl || '',
        notes: editing.notes || '',
        relatedTo: editing.relatedTo || '',
      });
    } else {
      setForm({
        title: '',
        category: defaultCategory,
        fileName: '',
        mimeType: 'text/plain',
        sizeLabel: '',
        contentPreview: '',
        externalUrl: '',
        notes: '',
        relatedTo: defaultRelatedTo,
      });
    }
  }, [open, editing, defaultCategory, defaultRelatedTo]);

  const processSelectedFile = (file: File) => {
    if (file.size > 460000) {
      notify(
        'error',
        'Ukuran file langsung maksimal 450 KB agar tersimpan cepat di database. Untuk file lebih besar, masukkan tautan Google Drive / cloud pada kolom Tautan Eksternal.',
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (content.length > 645000) {
        notify(
          'error',
          'Ukuran berkas setelah enkripsi melebihi batas database. Gunakan tautan Google Drive / cloud untuk file ini.',
        );
        return;
      }
      setForm((prev) => ({
        ...prev,
        title: prev.title || file.name.replace(/\.[^.]+$/, ''),
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        contentPreview: content,
      }));
    };
    const isText =
      file.type.startsWith('text/') ||
      /\.(csv|json|txt|md|log)$/i.test(file.name);
    if (isText) {
      reader.readAsText(file);
    } else {
      reader.readAsDataURL(file);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processSelectedFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processSelectedFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      notify('error', 'Judul dokumen wajib diisi.');
      return;
    }
    if (form.contentPreview.length > 645000) {
      notify('error', 'Isi dokumen terlalu panjang (maksimal 645 KB).');
      return;
    }
    setSaving(true);
    const payload = {
      title: form.title.trim().slice(0, 200),
      category: form.category.slice(0, 100),
      fileName: form.fileName.trim().slice(0, 200),
      mimeType: form.mimeType.slice(0, 120),
      sizeLabel: form.sizeLabel.slice(0, 40),
      contentPreview: form.contentPreview.slice(0, 645000),
      externalUrl: form.externalUrl.trim().slice(0, 1000),
      notes: form.notes.trim().slice(0, 2000),
      relatedTo: form.relatedTo.trim().slice(0, 200),
    };
    try {
      if (editing) {
        await updateRecord(
          uid,
          'documents',
          editing.id,
          payload,
          'Pusat Dokumen',
          `Memperbarui dokumen: ${payload.title} (${payload.category})`,
        );
        notify('success', 'Dokumen berhasil diperbarui.');
      } else {
        await addRecord(
          uid,
          'documents',
          'doc',
          payload,
          'Pusat Dokumen',
          `Menyimpan dokumen penting: ${payload.title} (${payload.category})`,
        );
        notify('success', 'Dokumen penting berhasil disimpan.');
      }
      onClose();
    } catch {
      notify('error', 'Gagal menyimpan dokumen.');
    } finally {
      setSaving(false);
    }
  };

  const isBinaryDataUrl = form.contentPreview.startsWith('data:');

  return (
    <Modal
      open={open}
      title={editing ? `Ubah Dokumen: ${editing.title}` : 'Simpan / Unggah Dokumen Penting'}
      onClose={onClose}
      maxWidth="max-w-2xl"
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          <div>
            {editing && onRequestDelete && (
              <button
                type="button"
                onClick={() => onRequestDelete(editing)}
                className={btnDangerCls}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus Dokumen
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className={btnOutlineCls}>
              Batal
            </button>
            <button type="submit" form="doc-editor-form" disabled={saving} className={btnPinkCls}>
              {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan Dokumen'}
            </button>
          </div>
        </div>
      }
    >
      <form id="doc-editor-form" onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className={labelCls}>
            Unggah Berkas dari Perangkat (PDF, Word, Excel, Gambar, Teks — maks. 450 KB)
          </label>
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col sm:flex-row items-center justify-between gap-2 px-4 py-3.5 rounded-xl border border-dashed text-xs font-semibold cursor-pointer transition-colors ${
              dragging
                ? 'border-[#e88bb5] bg-[#fce8f1] text-[#c24d84]'
                : 'border-[#91c9f4] bg-[#f7fbff] text-[#4a90c4] hover:border-[#e88bb5]'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Upload className="w-4 h-4 shrink-0" />
              <span>
                {form.fileName
                  ? `Berkas terpasang: ${form.fileName} (${form.sizeLabel || 'Siap'})`
                  : 'Seret & lepas file ke sini, atau klik untuk memilih berkas (.pdf, .docx, .xlsx, .jpg, .png, .txt)'}
              </span>
            </span>
            <input type="file" onChange={handleFileInput} className="hidden" />
          </label>
          {form.fileName && (
            <div className="mt-1.5 flex justify-end">
              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    fileName: '',
                    mimeType: 'text/plain',
                    sizeLabel: '',
                    contentPreview: isBinaryDataUrl ? '' : prev.contentPreview,
                  }))
                }
                className="text-[11px] font-semibold text-[#b91c1c] hover:underline cursor-pointer"
              >
                Lepas file terlampir
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Judul Dokumen</label>
            <input
              className={inputCls}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Contoh: SOP Pendampingan Pasien Rawat Inap"
              required
            />
          </div>
          <div>
            <label className={labelCls}>Kategori / Folder Dokumen</label>
            <select
              className={inputCls}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {DOCUMENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Terkait Bagian / SOP / Mitra (Opsional)</label>
            <input
              className={inputCls}
              value={form.relatedTo}
              onChange={(e) => setForm({ ...form, relatedTo: e.target.value })}
              placeholder="Contoh: SOP & Kebijakan Internal / Solo"
            />
          </div>
          <div>
            <label className={labelCls}>Tautan Cloud (Google Drive / Docs / Link File Besar)</label>
            <input
              className={inputCls}
              value={form.externalUrl}
              onChange={(e) => setForm({ ...form, externalUrl: e.target.value })}
              placeholder="https://drive.google.com/..."
            />
          </div>
        </div>

        {!isBinaryDataUrl && (
          <div>
            <label className={labelCls}>Isi / Naskah Dokumen (Opsional — untuk teks SOP/kebijakan langsung)</label>
            <textarea
              className={inputCls}
              rows={4}
              value={form.contentPreview}
              onChange={(e) => setForm({ ...form, contentPreview: e.target.value })}
              placeholder="Tulis atau tempel isi ringkasan dokumen / langkah SOP di sini..."
            />
          </div>
        )}

        <div>
          <label className={labelCls}>Catatan Penting / Nomor Versi</label>
          <input
            className={inputCls}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Contoh: Revisi v2.1 berlaku mulai Desember 2026"
          />
        </div>
      </form>
    </Modal>
  );
}

interface DocumentPreviewModalProps {
  docItem: DocumentRecord | null;
  onClose: () => void;
  onEdit?: (docItem: DocumentRecord) => void;
  onDelete?: (docItem: DocumentRecord) => void;
}

export function DocumentPreviewModal({
  docItem,
  onClose,
  onEdit,
  onDelete,
}: DocumentPreviewModalProps) {
  const safeUrl =
    docItem?.externalUrl &&
    (docItem.externalUrl.startsWith('http://') || docItem.externalUrl.startsWith('https://'))
      ? docItem.externalUrl
      : '';

  const preview = docItem?.contentPreview || '';
  const isImage = preview.startsWith('data:image/');
  const isPdf = preview.startsWith('data:application/pdf');
  const isOtherBinary = preview.startsWith('data:') && !isImage && !isPdf;

  return (
    <Modal
      open={Boolean(docItem)}
      title={docItem ? `Pratinjau: ${docItem.title}` : 'Pratinjau Dokumen'}
      onClose={onClose}
      maxWidth="max-w-3xl"
      footer={
        docItem && (
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(docItem)}
                  className={btnDangerCls}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus
                </button>
              )}
              {onEdit && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(docItem);
                  }}
                  className={btnOutlineCls}
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Ubah Dokumen
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              {safeUrl && (
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={btnBlueCls}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Buka Tautan
                </a>
              )}
              <button
                type="button"
                onClick={() => downloadDocumentRecord(docItem)}
                className={btnPinkCls}
              >
                <Download className="w-3.5 h-3.5" />
                Unduh Berkas
              </button>
            </div>
          </div>
        )
      }
    >
      {docItem && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#64748b] bg-[#fafcff] border border-[#e6eff7] rounded-xl px-3.5 py-2.5">
            <span>
              Kategori: <strong className="text-[#1f2937]">{docItem.category}</strong>
            </span>
            {docItem.relatedTo && (
              <span>
                Terkait: <strong className="text-[#4a90c4]">{docItem.relatedTo}</strong>
              </span>
            )}
            <span>
              Berkas: <strong className="text-[#1f2937]">{docItem.fileName || 'Dokumen Teks'}</strong>{' '}
              {docItem.sizeLabel ? `(${docItem.sizeLabel})` : ''}
            </span>
          </div>

          {docItem.notes && (
            <div className="text-xs text-[#334155] bg-[#fff8fb] border border-[#f5cee0] rounded-xl px-3.5 py-2.5">
              <strong>Catatan:</strong> {docItem.notes}
            </div>
          )}

          {safeUrl && (
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#e7f3fc]/60 border border-[#cde4f7]">
              <span className="truncate text-[#1e3a5f] font-medium">{safeUrl}</span>
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-[#2563eb] hover:underline whitespace-nowrap inline-flex items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Buka
              </a>
            </div>
          )}

          {isImage ? (
            <div className="rounded-xl border border-[#e6eff7] bg-[#fafcff] p-3 flex justify-center">
              <img
                src={preview}
                alt={docItem.title}
                className="max-h-96 rounded-lg object-contain"
              />
            </div>
          ) : isPdf ? (
            <iframe
              src={preview}
              title={docItem.title}
              className="w-full h-96 rounded-xl border border-[#e6eff7] bg-white"
            />
          ) : isOtherBinary ? (
            <div className="p-6 rounded-xl border border-[#e6eff7] bg-[#fafcff] text-center space-y-2">
              <FileText className="w-8 h-8 text-[#65a9dc] mx-auto" />
              <div className="font-bold text-[#1f2937]">
                {docItem.fileName || docItem.title}
              </div>
              <p className="text-[#64748b]">
                Format berkas siap diunduh ke perangkat Anda melalui tombol &ldquo;Unduh Berkas&rdquo; di bawah.
              </p>
            </div>
          ) : (
            <pre className="p-4 rounded-xl bg-[#fafcff] border border-[#e6eff7] whitespace-pre-wrap text-xs text-[#1f2937] max-h-80 overflow-y-auto font-sans leading-relaxed">
              {preview || docItem.notes || 'Belum ada pratinjau teks untuk dokumen ini.'}
            </pre>
          )}
        </div>
      )}
    </Modal>
  );
}
