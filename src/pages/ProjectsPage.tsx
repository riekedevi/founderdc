import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Download,
  Edit2,
  Eye,
  FileText,
  FolderOpen,
  Paperclip,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import {
  PROJECT_STATUSES,
  type DocumentRecord,
  type ProjectItem,
  type ProjectTaskItem,
} from '../types/dampingcare';
import { addRecord, clearAllModuleData, deleteRecord, updateRecord } from '../lib/firestoreRepo';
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

export function ProjectsPage({
  uid,
  projects,
  documents,
  notify,
}: {
  uid: string;
  projects: ProjectItem[];
  documents: DocumentRecord[];
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [viewMode, setViewMode] = useState<'daftar' | 'kanban' | 'kalender'>('kanban');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<
    | { mode: 'single'; project: ProjectItem }
    | { mode: 'all' }
    | null
  >(null);

  const [docEditorOpen, setDocEditorOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<DocumentRecord | null>(null);
  const [docDefaultRelatedTo, setDocDefaultRelatedTo] = useState('');
  const [previewDoc, setPreviewDoc] = useState<DocumentRecord | null>(null);
  const [deleteDocTarget, setDeleteDocTarget] = useState<DocumentRecord | null>(null);
  const [deletingDoc, setDeletingDoc] = useState(false);

  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'Operasional & Mutu',
    lead: 'Rieke Devi F.',
    members: '',
    priority: 'Tinggi' as ProjectItem['priority'],
    startDate: new Date().toISOString().slice(0, 10),
    deadline: new Date().toISOString().slice(0, 10),
    status: 'Perencanaan' as ProjectItem['status'],
    progress: 0,
    tasksText: '',
    notes: '',
    evaluation: '',
  });

  const openAdd = (defaultStatus: ProjectItem['status'] = 'Perencanaan') => {
    setEditing(null);
    setForm({
      name: '',
      description: '',
      category: 'Operasional & Mutu',
      lead: 'Rieke Devi F.',
      members: '',
      priority: 'Tinggi',
      startDate: new Date().toISOString().slice(0, 10),
      deadline: new Date().toISOString().slice(0, 10),
      status: defaultStatus,
      progress: defaultStatus === 'Selesai' ? 100 : 10,
      tasksText: '',
      notes: '',
      evaluation: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: ProjectItem) => {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description || '',
      category: p.category || '',
      lead: p.lead || '',
      members: p.members || '',
      priority: p.priority,
      startDate: p.startDate || '',
      deadline: p.deadline || '',
      status: p.status,
      progress: p.progress,
      tasksText: (p.tasks || []).map((t) => `${t.done ? '[x] ' : ''}${t.title}`).join('\n'),
      notes: p.notes || '',
      evaluation: p.evaluation || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      notify('error', 'Nama proyek wajib diisi.');
      return;
    }
    setSaving(true);
    const parsedTasks: ProjectTaskItem[] = form.tasksText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 100)
      .map((line, idx) => {
        const done = line.toLowerCase().startsWith('[x]');
        const title = line.replace(/^\[x\]\s*/i, '').trim();
        return { id: `t_${idx + 1}`, title, done };
      });

    const payload = {
      name: form.name.trim(),
      description: form.description,
      category: form.category,
      lead: form.lead,
      members: form.members,
      priority: form.priority,
      startDate: form.startDate,
      deadline: form.deadline,
      status: form.status,
      progress: Math.min(100, Math.max(0, Math.round(Number(form.progress) || 0))),
      tasks: parsedTasks,
      notes: form.notes,
      evaluation: form.evaluation,
    };

    try {
      if (editing) {
        await updateRecord(
          uid,
          'projects',
          editing.id,
          payload,
          'Manajemen Proyek',
          `Memperbarui proyek: ${payload.name} (${payload.status})`,
        );
        notify('success', 'Proyek berhasil diperbarui.');
      } else {
        await addRecord(
          uid,
          'projects',
          'prj',
          payload,
          'Manajemen Proyek',
          `Membuat proyek baru: ${payload.name}`,
        );
        notify('success', 'Proyek baru berhasil ditambahkan.');
      }
      setModalOpen(false);
    } catch {
      notify('error', 'Gagal menyimpan data proyek.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleTask = async (p: ProjectItem, taskId: string) => {
    const tasks = (p.tasks || []).map((t) =>
      t.id === taskId ? { ...t, done: !t.done } : t,
    );
    const doneCount = tasks.filter((t) => t.done).length;
    const progress = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : p.progress;
    try {
      await updateRecord(uid, 'projects', p.id, { tasks, progress });
    } catch {
      notify('error', 'Gagal memperbarui status tugas proyek.');
    }
  };

  const handleMoveStatus = async (p: ProjectItem, newStatus: ProjectItem['status']) => {
    const nextProgress = newStatus === 'Selesai' ? 100 : p.progress;
    try {
      await updateRecord(
        uid,
        'projects',
        p.id,
        { status: newStatus, progress: nextProgress },
        'Manajemen Proyek',
        `Memindahkan proyek ${p.name} ke status ${newStatus}`,
      );
    } catch {
      notify('error', 'Gagal memindahkan status proyek.');
    }
  };

  const executeDelete = async () => {
    if (!deleteDialog) return;
    setDeleting(true);
    try {
      if (deleteDialog.mode === 'single') {
        const p = deleteDialog.project;
        await deleteRecord(
          uid,
          'projects',
          p.id,
          'Manajemen Proyek',
          `Menghapus proyek: ${p.name}`,
        );
        if (editing?.id === p.id) setModalOpen(false);
        notify('success', 'Proyek berhasil dihapus.');
      } else {
        const count = await clearAllModuleData(
          uid,
          'projects',
          'Manajemen Proyek',
          'Menghapus seluruh proyek',
        );
        notify('success', `${count} proyek berhasil dihapus.`);
      }
      setDeleteDialog(null);
    } catch {
      notify('error', 'Gagal menghapus proyek.');
    } finally {
      setDeleting(false);
    }
  };

  const projectsByDeadline = useMemo(
    () => [...projects].sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999')),
    [projects],
  );

  const projectDocs = useMemo(
    () =>
      documents.filter(
        (d) =>
          d.category === 'Dokumen Proyek' ||
          (d.relatedTo || '').toLowerCase().includes('proyek'),
      ),
    [documents],
  );

  const findLinkedDocsForProject = (p: ProjectItem) => {
    const nameLower = p.name.toLowerCase();
    return documents.filter(
      (d) => nameLower.length > 2 && (d.relatedTo || '').toLowerCase().includes(nameLower),
    );
  };

  const openAttachProjectDoc = (projectName?: string) => {
    setEditingDoc(null);
    setDocDefaultRelatedTo(projectName ? `Proyek — ${projectName}` : 'Manajemen Proyek');
    setDocEditorOpen(true);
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
        `Menghapus dokumen proyek: ${deleteDocTarget.title}`,
      );
      if (previewDoc?.id === deleteDocTarget.id) setPreviewDoc(null);
      if (editingDoc?.id === deleteDocTarget.id) setDocEditorOpen(false);
      setDeleteDocTarget(null);
      notify('success', 'Dokumen proyek berhasil dihapus.');
    } catch {
      notify('error', 'Gagal menghapus dokumen proyek.');
    } finally {
      setDeletingDoc(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Manajemen Proyek Dampingcare"
        subtitle="Pantau inisiatif strategis dalam tampilan daftar, papan Kanban 6 status, maupun kalender tenggat."
        actions={
          <>
            <div className="inline-flex bg-[#f4f8fc] p-1 rounded-xl border border-[#e6eff7]">
              {[
                { id: 'daftar', label: 'Daftar' },
                { id: 'kanban', label: 'Papan Kanban' },
                { id: 'kalender', label: 'Kalender Proyek' },
              ].map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setViewMode(v.id as typeof viewMode)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                    viewMode === v.id ? 'bg-white text-[#d974a2] shadow-xs' : 'text-[#64748b]'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
            {projects.length > 0 && (
              <button
                type="button"
                onClick={() => setDeleteDialog({ mode: 'all' })}
                className={btnDangerCls}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus Semua
              </button>
            )}
            <button
              type="button"
              onClick={() => openAttachProjectDoc()}
              className={btnOutlineCls}
            >
              <Paperclip className="w-3.5 h-3.5" />
              Taruh Dokumen
            </button>
            <button type="button" onClick={() => openAdd()} className={btnPinkCls}>
              <Plus className="w-3.5 h-3.5" />
              Proyek Baru
            </button>
          </>
        }
      />

      {projects.length === 0 ? (
        <EmptyState
          title="Belum Ada Proyek Terdaftar"
          description="Buat proyek pengembangan SOP, ekspansi regional, kampanye, atau sistem internal Dampingcare."
          actionLabel="Buat Proyek Baru"
          onAction={() => openAdd()}
        />
      ) : viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-3.5">
          {PROJECT_STATUSES.map((statusCol) => {
            const colProjects = projects.filter((p) => p.status === statusCol);
            return (
              <div
                key={statusCol}
                className="bg-[#f7fafe] border border-[#e6eff7] rounded-2xl p-3 flex flex-col gap-3 min-h-[280px]"
              >
                <div className="flex items-center justify-between border-b border-[#e6eff7] pb-2">
                  <span className="text-xs font-extrabold text-[#1f2937]">{statusCol}</span>
                  <span className="font-mono-tabular text-[11px] font-bold text-[#4a90c4]">
                    {colProjects.length}
                  </span>
                </div>
                <div className="space-y-2.5 flex-1">
                  {colProjects.map((p) => (
                    <div
                      key={p.id}
                      className="bg-white border border-[#e6eff7] rounded-xl p-3 space-y-2"
                    >
                      <div className="text-[11px] text-[#64748b]">
                        {p.category || 'Proyek'} · Prioritas {p.priority}
                      </div>
                      <div className="text-xs font-bold text-[#1f2937]">{p.name}</div>
                      <div className="w-full h-1.5 bg-[#edf3fa] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#e88bb5] rounded-full"
                          style={{ width: `${p.progress}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#64748b] font-mono-tabular">
                        <span>{p.progress}%</span>
                        <span>{formatDateId(p.deadline)}</span>
                      </div>
                      <div className="pt-1 flex items-center justify-between gap-1.5">
                        <select
                          className="text-[11px] border border-[#e6eff7] rounded-lg px-1.5 py-1 bg-[#fafcff] text-[#334155]"
                          value={p.status}
                          onChange={(e) =>
                            handleMoveStatus(p, e.target.value as ProjectItem['status'])
                          }
                          aria-label={`Ubah status ${p.name}`}
                        >
                          {PROJECT_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="text-[11px] font-bold text-[#4a90c4] hover:underline cursor-pointer"
                          >
                            Detail
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteDialog({ mode: 'single', project: p })}
                            className="text-[11px] font-bold text-[#b91c1c] hover:underline cursor-pointer"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => openAdd(statusCol)}
                  className="text-[11px] font-bold text-[#64748b] hover:text-[#d974a2] text-left cursor-pointer pt-1"
                >
                  + Tambah ke {statusCol}
                </button>
              </div>
            );
          })}
        </div>
      ) : viewMode === 'daftar' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((p) => (
            <div key={p.id} className="bg-white border border-[#e6eff7] rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] text-[#4a90c4] font-bold">
                    {p.category || 'Proyek'} · Prioritas {p.priority}
                  </div>
                  <h3 className="text-sm font-extrabold text-[#1f2937] mt-0.5">{p.name}</h3>
                </div>
                <StatusText status={p.status} />
              </div>

              {p.description && <p className="text-xs text-[#475569]">{p.description}</p>}

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#64748b]">Perkembangan</span>
                  <span className="font-mono-tabular font-bold text-[#1f2937]">{p.progress}%</span>
                </div>
                <div className="w-full h-2 bg-[#edf3fa] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#e88bb5] rounded-full"
                    style={{ width: `${p.progress}%` }}
                  />
                </div>
              </div>

              {p.tasks && p.tasks.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-bold text-[#334155]">Daftar Tugas:</div>
                  {p.tasks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleToggleTask(p, t.id)}
                      className="w-full flex items-center gap-2 text-left text-xs text-[#334155] hover:text-[#d974a2] cursor-pointer"
                    >
                      {t.done ? (
                        <CheckSquare className="w-3.5 h-3.5 text-[#15803d] shrink-0" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-[#94a3b8] shrink-0" />
                      )}
                      <span className={t.done ? 'line-through text-[#94a3b8]' : ''}>
                        {t.title}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {(() => {
                const linked = findLinkedDocsForProject(p);
                if (linked.length === 0) return null;
                return (
                  <div className="pt-2 border-t border-[#f1f5f9] space-y-1.5">
                    <div className="text-[11px] font-bold text-[#4a90c4] flex items-center gap-1.5">
                      <Paperclip className="w-3 h-3" />
                      Lampiran Dokumen ({linked.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {linked.map((doc) => (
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
                );
              })()}

              <div className="pt-3 border-t border-[#f1f5f9] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748b]">
                <span>
                  PJ: <strong className="text-[#1f2937]">{p.lead || '-'}</strong> · Tenggat:{' '}
                  <strong className="font-mono-tabular">{formatDateId(p.deadline)}</strong>
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openAttachProjectDoc(p.name)}
                    className={`${btnOutlineCls} px-2.5 py-1.5`}
                  >
                    <Paperclip className="w-3 h-3" />
                    Lampirkan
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
                    onClick={() => setDeleteDialog({ mode: 'single', project: p })}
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
      ) : (
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
          <h3 className="text-sm font-bold text-[#1f2937] mb-3">
            Linimasa & Tenggat Kalender Proyek
          </h3>
          <div className="divide-y divide-[#f1f5f9]">
            {projectsByDeadline.map((p) => (
              <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-extrabold text-[#1f2937]">{p.name}</div>
                  <div className="text-[11px] text-[#64748b]">
                    Mulai: {formatDateId(p.startDate)} · Tenggat: {formatDateId(p.deadline)} · PJ:{' '}
                    {p.lead || '-'}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular text-xs font-bold text-[#4a90c4]">
                    {p.progress}%
                  </span>
                  <StatusText status={p.status} />
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className={`${btnOutlineCls} px-2.5 py-1.5`}
                  >
                    Ubah
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteDialog({ mode: 'single', project: p })}
                    className={btnDangerCls}
                  >
                    <Trash2 className="w-3 h-3" />
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white border border-[#e6eff7] rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-[#1f2937] flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-[#e88bb5]" />
              Dokumen & Lampiran Penting Proyek ({projectDocs.length})
            </h3>
            <p className="text-xs text-[#64748b] mt-0.5">
              Simpan kerangka acuan (TOR), materi presentasi, laporan progres, atau berkas proyek Dampingcare.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openAttachProjectDoc()}
            className={btnPinkCls}
          >
            <Plus className="w-3.5 h-3.5" />
            Unggah Dokumen Proyek
          </button>
        </div>

        {projectDocs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#d9e7f5] bg-[#fafcff] p-4 text-xs text-[#64748b] flex flex-wrap items-center justify-between gap-2">
            <span>Belum ada dokumen proyek yang diunggah.</span>
            <button
              type="button"
              onClick={() => openAttachProjectDoc()}
              className="font-bold text-[#d974a2] hover:underline cursor-pointer"
            >
              + Unggah Dokumen Proyek Pertama
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {projectDocs.map((doc) => (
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
        title={editing ? `Ubah Proyek: ${editing.name}` : 'Buat Proyek Baru'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-2xl"
        footer={
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div>
              {editing && (
                <button
                  type="button"
                  onClick={() => setDeleteDialog({ mode: 'single', project: editing })}
                  className={btnDangerCls}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Proyek
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className={btnOutlineCls}>
                Batal
              </button>
              <button type="submit" form="proj-form" disabled={saving} className={btnPinkCls}>
                {saving ? 'Menyimpan...' : 'Simpan Proyek'}
              </button>
            </div>
          </div>
        }
      >
        <form id="proj-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className={labelCls}>Nama Proyek</label>
            <input
              className={inputCls}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Kategori</label>
            <input
              className={inputCls}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Penanggung Jawab</label>
            <input
              className={inputCls}
              value={form.lead}
              onChange={(e) => setForm({ ...form, lead: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Anggota Proyek</label>
            <input
              className={inputCls}
              value={form.members}
              onChange={(e) => setForm({ ...form, members: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Prioritas</label>
            <select
              className={inputCls}
              value={form.priority}
              onChange={(e) =>
                setForm({ ...form, priority: e.target.value as ProjectItem['priority'] })
              }
            >
              <option value="Tinggi">Tinggi</option>
              <option value="Sedang">Sedang</option>
              <option value="Rendah">Rendah</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Tanggal Mulai</label>
            <input
              type="date"
              className={inputCls}
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Tenggat Waktu</label>
            <input
              type="date"
              className={inputCls}
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Status Proyek</label>
            <select
              className={inputCls}
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as ProjectItem['status'] })
              }
            >
              {PROJECT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Persentase Perkembangan (0–100%)</label>
            <input
              type="number"
              min={0}
              max={100}
              className={inputCls}
              value={form.progress}
              onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Deskripsi Proyek</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>
              Daftar Tugas (satu tugas per baris, awali dengan [x] jika sudah selesai)
            </label>
            <textarea
              className={inputCls}
              rows={3}
              value={form.tasksText}
              onChange={(e) => setForm({ ...form, tasksText: e.target.value })}
              placeholder="[x] Susun draf awal&#10;Review bersama tim regional"
            />
          </div>
          <div>
            <label className={labelCls}>Catatan Proyek</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Hasil Evaluasi</label>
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
        open={Boolean(deleteDialog)}
        loading={deleting}
        title={deleteDialog?.mode === 'all' ? 'Hapus Semua Proyek' : 'Hapus Proyek'}
        description={
          deleteDialog?.mode === 'all'
            ? `Anda yakin ingin menghapus seluruh ${projects.length} proyek? Tindakan ini tidak dapat dibatalkan.`
            : deleteDialog?.mode === 'single'
              ? `Anda yakin ingin menghapus proyek "${deleteDialog.project.name}"?`
              : ''
        }
        confirmLabel={deleteDialog?.mode === 'all' ? 'Ya, Hapus Semua' : 'Ya, Hapus Proyek'}
        onCancel={() => setDeleteDialog(null)}
        onConfirm={executeDelete}
      />

      <DocumentEditorModal
        open={docEditorOpen}
        uid={uid}
        editing={editingDoc}
        defaultCategory="Dokumen Proyek"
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
        title="Hapus Dokumen Proyek"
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
