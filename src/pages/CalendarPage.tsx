import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Edit2, Plus, Trash2 } from 'lucide-react';
import type { AppDataState, WorkspaceItem } from '../types/dampingcare';
import { addRecord, deleteRecord, updateRecord } from '../lib/firestoreRepo';
import { formatDateId } from '../lib/exportUtils';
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

interface UnifiedCalendarEvent {
  id: string;
  source: 'agenda' | 'operasional' | 'proyek' | 'konten';
  title: string;
  date: string;
  time?: string;
  detail: string;
  rawAgenda?: WorkspaceItem;
}

export function CalendarPage({
  uid,
  state,
  notify,
}: {
  uid: string;
  state: AppDataState;
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [viewMode, setViewMode] = useState<'harian' | 'mingguan' | 'bulanan'>('bulanan');
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WorkspaceItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WorkspaceItem | null>(null);

  const [form, setForm] = useState({
    title: '',
    category: 'Rapat Founder',
    date: new Date().toISOString().slice(0, 10),
    time: '09:00',
    status: 'Terjadwal',
    content: '',
  });

  const unifiedEvents = useMemo<UnifiedCalendarEvent[]>(() => {
    const list: UnifiedCalendarEvent[] = [];

    for (const w of state.workspaceItems) {
      if ((w.kind === 'agenda' || w.kind === 'target') && w.date) {
        list.push({
          id: `w_${w.id}`,
          source: 'agenda',
          title: w.title,
          date: w.date.slice(0, 10),
          time: w.time,
          detail: `${w.category || 'Agenda Founder'} · ${w.status}`,
          rawAgenda: w.kind === 'agenda' ? w : undefined,
        });
      }
    }

    for (const op of state.operations) {
      if (op.scheduleDate) {
        list.push({
          id: `op_${op.id}`,
          source: 'operasional',
          title: `${op.orderCode}: ${op.clientName}`,
          date: op.scheduleDate.slice(0, 10),
          time: op.scheduleTime,
          detail: `${op.serviceType} (${op.region}) · ${op.status}`,
        });
      }
    }

    for (const p of state.projects) {
      if (p.deadline) {
        list.push({
          id: `prj_${p.id}`,
          source: 'proyek',
          title: `Tenggat: ${p.name}`,
          date: p.deadline.slice(0, 10),
          detail: `Proyek ${p.status} (${p.progress}%)`,
        });
      }
    }

    for (const m of state.marketingItems) {
      if (m.kind === 'konten' && m.handleOrSchedule && /^\d{4}-\d{2}-\d{2}/.test(m.handleOrSchedule)) {
        list.push({
          id: `mkt_${m.id}`,
          source: 'konten',
          title: `Konten ${m.platform}: ${m.title}`,
          date: m.handleOrSchedule.slice(0, 10),
          time: m.handleOrSchedule.slice(11, 16),
          detail: `Wilayah ${m.region} · ${m.status}`,
        });
      }
    }

    return list.sort((a, b) => a.date.localeCompare(b.date));
  }, [state]);

  const monthCells = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Senin = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ dateStr: string; dayNum: number; inMonth: boolean }> = [];

    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      cells.push({
        dateStr: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
        dayNum: d.getDate(),
        inMonth: false,
      });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({ dateStr, dayNum: day, inMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const last = new Date(year, month, daysInMonth + (cells.length - startWeekday - daysInMonth) + 1);
      cells.push({
        dateStr: `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}-${String(last.getDate()).padStart(2, '0')}`,
        dayNum: last.getDate(),
        inMonth: false,
      });
    }
    return cells;
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const base = new Date(selectedDate || new Date().toISOString().slice(0, 10));
    const offsetToMon = (base.getDay() + 6) % 7;
    const mon = new Date(base);
    mon.setDate(base.getDate() - offsetToMon);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(mon);
      d.setDate(mon.getDate() + i);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    });
  }, [selectedDate]);

  const openAdd = (dateOverride?: string) => {
    setEditing(null);
    setForm({
      title: '',
      category: 'Rapat Founder',
      date: dateOverride || selectedDate,
      time: '09:00',
      status: 'Terjadwal',
      content: '',
    });
    setModalOpen(true);
  };

  const openEdit = (w: WorkspaceItem) => {
    setEditing(w);
    setForm({
      title: w.title,
      category: w.category || 'Rapat Founder',
      date: w.date || selectedDate,
      time: w.time || '',
      status: w.status,
      content: w.content || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      notify('error', 'Judul agenda wajib diisi.');
      return;
    }
    setSaving(true);
    const payload = {
      kind: 'agenda',
      title: form.title.trim(),
      category: form.category,
      date: form.date,
      time: form.time,
      status: form.status,
      content: form.content,
      pinned: false,
    };
    try {
      if (editing) {
        await updateRecord(
          uid,
          'workspaceItems',
          editing.id,
          payload,
          'Agenda & Kalender',
          `Memperbarui agenda: ${payload.title}`,
        );
        notify('success', 'Agenda diperbarui.');
      } else {
        await addRecord(
          uid,
          'workspaceItems',
          'wrk',
          payload,
          'Agenda & Kalender',
          `Menambah agenda: ${payload.title} (${payload.date})`,
        );
        notify('success', 'Agenda baru ditambahkan.');
      }
      setModalOpen(false);
    } catch {
      notify('error', 'Gagal menyimpan agenda.');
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
        'workspaceItems',
        deleteTarget.id,
        'Agenda & Kalender',
        `Menghapus agenda: ${deleteTarget.title}`,
      );
      if (editing?.id === deleteTarget.id) setModalOpen(false);
      setDeleteTarget(null);
      notify('success', 'Agenda berhasil dihapus.');
    } catch {
      notify('error', 'Gagal menghapus agenda.');
    } finally {
      setDeleting(false);
    }
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const selectedEvents = unifiedEvents.filter((ev) => ev.date === selectedDate);
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(cursorDate);

  const sourceColor = (src: UnifiedCalendarEvent['source']) => {
    if (src === 'agenda') return 'bg-[#fce8f1] text-[#c24d84]';
    if (src === 'operasional') return 'bg-[#e7f3fc] text-[#2563eb]';
    if (src === 'proyek') return 'bg-[#fff4e6] text-[#b45309]';
    return 'bg-[#e8f8ef] text-[#15803d]';
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Agenda dan Kalender Terintegrasi"
        subtitle="Menyatukan rapat founder, jadwal operasional layanan, tenggat proyek, publikasi konten, dan target bulanan."
        actions={
          <>
            <div className="inline-flex bg-[#f4f8fc] p-1 rounded-xl border border-[#e6eff7]">
              {(['harian', 'mingguan', 'bulanan'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setViewMode(v)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer whitespace-nowrap ${
                    viewMode === v ? 'bg-white text-[#d974a2] shadow-xs' : 'text-[#64748b]'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => openAdd()} className={btnPinkCls}>
              <Plus className="w-3.5 h-3.5" />
              Tambah Agenda
            </button>
          </>
        }
      />

      {viewMode === 'bulanan' && (
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#1f2937] capitalize">{monthLabel}</h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth() - 1, 1))
                }
                className={`${btnOutlineCls} p-2`}
                aria-label="Bulan Sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCursorDate(now);
                  setSelectedDate(now.toISOString().slice(0, 10));
                }}
                className={btnOutlineCls}
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={() =>
                  setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth() + 1, 1))
                }
                className={`${btnOutlineCls} p-2`}
                aria-label="Bulan Berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
              <div
                key={d}
                className="text-center text-[11px] font-bold text-[#4a90c4] py-1.5 bg-[#e7f3fc] rounded-lg"
              >
                {d}
              </div>
            ))}
            {monthCells.map((cell) => {
              const evs = unifiedEvents.filter((e) => e.date === cell.dateStr);
              const isToday = cell.dateStr === todayStr;
              const isSelected = cell.dateStr === selectedDate;
              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr)}
                  className={`min-h-[82px] p-1.5 rounded-xl border text-left flex flex-col gap-1 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#e88bb5] bg-[#fff8fb]'
                      : isToday
                        ? 'border-[#65a9dc] bg-[#f7fbff]'
                        : cell.inMonth
                          ? 'border-[#e6eff7] bg-white hover:border-[#91c9f4]'
                          : 'border-[#f1f5f9] bg-[#fafcff] text-[#94a3b8]'
                  }`}
                >
                  <div className="text-[11px] font-bold font-mono-tabular">{cell.dayNum}</div>
                  <div className="space-y-0.5 w-full overflow-hidden">
                    {evs.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md truncate ${sourceColor(ev.source)}`}
                      >
                        {ev.title}
                      </div>
                    ))}
                    {evs.length > 2 && (
                      <div className="text-[10px] text-[#64748b] font-semibold">
                        +{evs.length - 2} lainnya
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === 'mingguan' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map((dayStr) => {
            const evs = unifiedEvents.filter((e) => e.date === dayStr);
            return (
              <div
                key={dayStr}
                className={`bg-white border rounded-2xl p-3 space-y-2 min-h-[180px] ${
                  dayStr === todayStr ? 'border-[#e88bb5]' : 'border-[#e6eff7]'
                }`}
              >
                <div className="text-xs font-extrabold text-[#1f2937] font-mono-tabular border-b border-[#f1f5f9] pb-1.5">
                  {formatDateId(dayStr)}
                </div>
                {evs.length === 0 ? (
                  <p className="text-[11px] text-[#94a3b8]">Kosong</p>
                ) : (
                  <div className="space-y-1.5">
                    {evs.map((ev) => (
                      <div key={ev.id} className={`p-2 rounded-xl text-[11px] ${sourceColor(ev.source)}`}>
                        <div className="font-bold">{ev.title}</div>
                        {ev.time && <div className="text-[10px] opacity-80">{ev.time}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Harian / Tanggal Terpilih */}
      <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-[#1f2937]">
              Jadwal Tanggal {formatDateId(selectedDate)}
            </h3>
            <p className="text-xs text-[#64748b]">
              Klik tanggal pada kalender atau pilih tanggal di samping untuk melihat semua kegiatan.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              className={`${inputCls} w-44`}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
            <button type="button" onClick={() => openAdd(selectedDate)} className={btnOutlineCls}>
              <Plus className="w-3.5 h-3.5" />
              Agenda Tanggal Ini
            </button>
          </div>
        </div>

        {selectedEvents.length === 0 ? (
          <p className="text-xs text-[#64748b] py-4">
            Belum ada kegiatan terjadwal pada tanggal {formatDateId(selectedDate)}.
          </p>
        ) : (
          <div className="divide-y divide-[#f1f5f9]">
            {selectedEvents.map((ev) => (
              <div key={ev.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${sourceColor(ev.source)}`}>
                      {ev.source}
                    </span>
                    <span className="text-xs font-extrabold text-[#1f2937]">{ev.title}</span>
                  </div>
                  <div className="text-[11px] text-[#64748b] mt-1">
                    {ev.time ? `${ev.time} · ` : ''}
                    {ev.detail}
                  </div>
                </div>
                {ev.rawAgenda && (
                  <div className="flex items-center gap-1.5">
                    <StatusText status={ev.rawAgenda.status} />
                    <button
                      type="button"
                      onClick={() => openEdit(ev.rawAgenda!)}
                      className={`${btnOutlineCls} px-2.5 py-1.5`}
                    >
                      <Edit2 className="w-3 h-3" />
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ev.rawAgenda!)}
                      className={btnDangerCls}
                    >
                      <Trash2 className="w-3 h-3" />
                      Hapus
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={editing ? 'Ubah Agenda Founder' : 'Tambah Agenda Founder'}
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
                  Hapus Agenda
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className={btnOutlineCls}>
                Batal
              </button>
              <button type="submit" form="agenda-form" disabled={saving} className={btnPinkCls}>
                {saving ? 'Menyimpan...' : 'Simpan Agenda'}
              </button>
            </div>
          </div>
        }
      >
        <form id="agenda-form" onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className={labelCls}>Judul Agenda / Rapat / Pengingat</label>
            <input
              className={inputCls}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Kategori</label>
              <input
                className={inputCls}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select
                className={inputCls}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="Terjadwal">Terjadwal</option>
                <option value="Selesai">Selesai</option>
                <option value="Ditunda">Ditunda</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Tanggal</label>
              <input
                type="date"
                className={inputCls}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </div>
            <div>
              <label className={labelCls}>Jam</label>
              <input
                type="time"
                className={inputCls}
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Detail Agenda</label>
            <textarea
              className={inputCls}
              rows={3}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        loading={deleting}
        title="Hapus Agenda"
        description={
          deleteTarget
            ? `Anda yakin ingin menghapus agenda "${deleteTarget.title}" (${formatDateId(deleteTarget.date)})?`
            : ''
        }
        confirmLabel="Ya, Hapus Agenda"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={executeDelete}
      />
    </div>
  );
}
