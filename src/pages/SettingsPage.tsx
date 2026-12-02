import React, { useState } from 'react';
import { Download, Lock, Printer, RefreshCw, Shield, Trash2, Upload } from 'lucide-react';
import type { ActivityLog, AppDataState } from '../types/dampingcare';
import {
  clearAllModuleData,
  clearAllWorkspaceData,
  clearAndResetDemoData,
  deleteRecord,
  restoreFromBackupPayload,
  updateFounderUser,
} from '../lib/firestoreRepo';
import {
  downloadCsvFile,
  downloadJsonBackup,
  triggerPrintPdf,
} from '../lib/exportUtils';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { Modal } from '../components/Modal';
import { PWASettingsCard } from '../components/PWAComponents';
import {
  PageHeader,
  btnBlueCls,
  btnDangerCls,
  btnOutlineCls,
  btnPinkCls,
  inputCls,
  labelCls,
} from '../components/UiPrimitives';

export function SettingsPage({
  uid,
  state,
  idTokenGetter,
  onLockNow,
  onSignOut,
  notify,
}: {
  uid: string;
  state: AppDataState;
  idTokenGetter: () => Promise<string>;
  onLockNow: () => void;
  onSignOut: () => void;
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<
    | { mode: 'singleLog'; log: ActivityLog }
    | { mode: 'clearLogs' }
    | { mode: 'clearAllWorkspace' }
    | null
  >(null);

  const hasPin = Boolean(state.founderUser?.appPinHash);

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim().length < 4) {
      notify('error', 'Kata sandi / PIN keamanan minimal 4 karakter.');
      return;
    }
    if (pinInput !== pinConfirm) {
      notify('error', 'Konfirmasi kata sandi tidak cocok.');
      return;
    }
    setSavingPin(true);
    try {
      const token = await idTokenGetter();
      const res = await fetch('/api/auth/hash-pin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ pin: pinInput.trim() }),
      });
      const json = (await res.json()) as { hash?: string; error?: string };
      if (!res.ok || !json.hash) {
        notify('error', json.error || 'Gagal mengenkripsi kata sandi.');
        return;
      }
      await updateFounderUser(
        uid,
        { appPinHash: json.hash, aiModelPreference: state.founderUser?.aiModelPreference || 'gemini-4-hydrogen' },
        'Mengatur kata sandi kunci layar tambahan Founder',
      );
      setPinInput('');
      setPinConfirm('');
      notify('success', 'Kata sandi keamanan tambahan berhasil disimpan.');
    } catch {
      notify('error', 'Gagal menyimpan kata sandi keamanan.');
    } finally {
      setSavingPin(false);
    }
  };

  const handleDisablePin = async () => {
    try {
      await updateFounderUser(
        uid,
        { appPinHash: '', aiModelPreference: state.founderUser?.aiModelPreference || 'gemini-4-hydrogen' },
        'Menonaktifkan kunci layar PIN tambahan',
      );
      notify('success', 'Kunci layar PIN tambahan dinonaktifkan.');
    } catch {
      notify('error', 'Gagal menonaktifkan kunci layar.');
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      setRestoring(true);
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as { data?: Partial<AppDataState> };
        const payload = parsed.data || (parsed as unknown as Partial<AppDataState>);
        await restoreFromBackupPayload(uid, payload);
        notify('success', 'Cadangan data JSON berhasil dipulihkan ke database.');
      } catch {
        notify('error', 'Format berkas JSON tidak valid atau gagal dipulihkan.');
      } finally {
        setRestoring(false);
      }
    };
    reader.readAsText(file);
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await clearAndResetDemoData(uid);
      setResetModalOpen(false);
      notify('success', 'Seluruh data contoh awal berhasil dimuat ulang.');
    } catch {
      notify('error', 'Gagal mereset data contoh.');
    } finally {
      setResetting(false);
    }
  };

  const executeDeleteAction = async () => {
    if (!deleteDialog) return;
    setDeleting(true);
    try {
      if (deleteDialog.mode === 'singleLog') {
        await deleteRecord(uid, 'activityLogs', deleteDialog.log.id);
        notify('success', 'Entri riwayat aktivitas dihapus.');
      } else if (deleteDialog.mode === 'clearLogs') {
        const count = await clearAllModuleData(uid, 'activityLogs');
        notify('success', `${count} riwayat aktivitas dibersihkan.`);
      } else if (deleteDialog.mode === 'clearAllWorkspace') {
        await clearAllWorkspaceData(uid);
        notify('success', 'Seluruh data bisnis, keuangan, tim, operasional, dan modul lainnya telah dikosongkan.');
      }
      setDeleteDialog(null);
    } catch {
      notify('error', 'Gagal memproses penghapusan data.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan Sistem & Keamanan Founder"
        subtitle="Autentikasi, kunci sandi layar tambahan, integrasi AI, pencadangan JSON/Excel/PDF, dan riwayat aktivitas."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Keamanan & Kata Sandi Tambahan */}
        <div className="bg-white border border-[#f5cee0] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1f2937] flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#e88bb5]" />
              Keamanan Akun & Kata Sandi Lapis Kedua
            </h3>
            {hasPin && (
              <button type="button" onClick={onLockNow} className={btnOutlineCls}>
                <Lock className="w-3.5 h-3.5" />
                Kunci Layar Sekarang
              </button>
            )}
          </div>

          <div className="text-xs text-[#475569] bg-[#fff8fb] border border-[#f5cee0] rounded-xl p-3">
            Sesi Aktif: <strong>{state.founderUser?.email}</strong> · Peran:{' '}
            <strong className="uppercase">{state.founderUser?.role || 'founder'}</strong>
            <div className="mt-1">
              Status Kunci PIN Tambahan:{' '}
              <strong className={hasPin ? 'text-[#15803d]' : 'text-[#64748b]'}>
                {hasPin ? 'Aktif (Terlindungi)' : 'Belum Diaktifkan'}
              </strong>
            </div>
          </div>

          <form onSubmit={handleSavePin} className="space-y-3">
            <div>
              <label className={labelCls}>
                {hasPin ? 'Ubah Kata Sandi / PIN Tambahan' : 'Buat Kata Sandi / PIN Tambahan'}
              </label>
              <input
                type="password"
                className={inputCls}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Minimal 4 karakter..."
              />
            </div>
            <div>
              <label className={labelCls}>Konfirmasi Kata Sandi / PIN</label>
              <input
                type="password"
                className={inputCls}
                value={pinConfirm}
                onChange={(e) => setPinConfirm(e.target.value)}
                placeholder="Ulangi kata sandi..."
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button type="submit" disabled={savingPin} className={btnPinkCls}>
                {savingPin ? 'Menyimpan...' : 'Simpan Kata Sandi'}
              </button>
              {hasPin && (
                <button type="button" onClick={handleDisablePin} className={btnOutlineCls}>
                  Nonaktifkan Kunci PIN
                </button>
              )}
              <button type="button" onClick={onSignOut} className={btnDangerCls}>
                Keluar dari Sesi
              </button>
            </div>
          </form>
        </div>

        {/* Pencadangan, Ekspor & AI */}
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-[#1f2937]">
            Pencadangan Data, Ekspor Laporan, & Integrasi AI
          </h3>

          <div className="text-xs text-[#475569] bg-[#f7fbff] border border-[#d2e8fa] rounded-xl p-3">
            <div>
              <strong>Status Integrasi AI:</strong> Terhubung aman melalui endpoint server{' '}
              <code>/api/ai</code> (Model: Gemini 4 Hydrogen). Kunci API dikelola di sisi server.
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                downloadJsonBackup(state);
                notify('success', 'Cadangan lengkap JSON berhasil diunduh.');
              }}
              className={btnPinkCls}
            >
              <Download className="w-3.5 h-3.5" />
              Cadangkan JSON
            </button>

            <label className={`${btnOutlineCls} cursor-pointer`}>
              <Upload className="w-3.5 h-3.5" />
              <span>{restoring ? 'Memulihkan...' : 'Pulihkan JSON'}</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImportBackup}
                disabled={restoring}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                downloadCsvFile(
                  'ekspor-lengkap-keuangan-dampingcare.csv',
                  ['Tanggal', 'Jenis', 'Kategori', 'Wilayah', 'Nominal', 'Keterangan'],
                  state.transactions.map((t) => [
                    t.date,
                    t.type,
                    t.category,
                    t.region || '-',
                    t.amount,
                    t.description || '-',
                  ]),
                );
                notify('success', 'Data keuangan (.csv) diunduh.');
              }}
              className={btnOutlineCls}
            >
              <Download className="w-3.5 h-3.5" />
              Ekspor Excel (.csv)
            </button>

            <button type="button" onClick={triggerPrintPdf} className={btnBlueCls}>
              <Printer className="w-3.5 h-3.5" />
              Cetak PDF
            </button>
          </div>

          <div className="pt-3 border-t border-[#f1f5f9]">
            <div className="text-xs font-bold text-[#1f2937] mb-1">
              Pengelolaan Data Workspace & Contoh Awal
            </div>
            <p className="text-[11px] text-[#64748b] mb-2.5">
              Anda dapat menghapus atau mengubah semua data di tiap modul, mengosongkan seluruh data sekaligus untuk memulai dari nol, atau memuat ulang contoh awal bila diperlukan.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDeleteDialog({ mode: 'clearAllWorkspace' })}
                className={btnDangerCls}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Kosongkan Semua Data
              </button>
              <button
                type="button"
                onClick={() => setResetModalOpen(true)}
                className={btnOutlineCls}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reset ke Data Contoh Awal
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Aplikasi Web Progresif (PWA) */}
      <PWASettingsCard />

      {/* Riwayat Aktivitas */}
      <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-bold text-[#1f2937]">
            Riwayat Aktivitas & Keamanan ({state.activityLogs.length})
          </h3>
          {state.activityLogs.length > 0 && (
            <button
              type="button"
              onClick={() => setDeleteDialog({ mode: 'clearLogs' })}
              className={btnDangerCls}
            >
              <Trash2 className="w-3 h-3" />
              Bersihkan Riwayat
            </button>
          )}
        </div>
        {state.activityLogs.length === 0 ? (
          <p className="text-xs text-[#64748b]">Belum ada riwayat aktivitas tercatat.</p>
        ) : (
          <div className="divide-y divide-[#f1f5f9] max-h-72 overflow-y-auto">
            {state.activityLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-[#1f2937]">{log.action}</div>
                  {log.detail && <div className="text-[11px] text-[#64748b]">{log.detail}</div>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-semibold text-[#4a90c4] whitespace-nowrap">
                    {log.module}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDeleteDialog({ mode: 'singleLog', log })}
                    className={`${btnDangerCls} px-2 py-1`}
                    aria-label={`Hapus log ${log.action}`}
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

      <Modal
        open={resetModalOpen}
        title="Konfirmasi Reset Data Contoh Awal"
        onClose={() => setResetModalOpen(false)}
        maxWidth="max-w-md"
        footer={
          <>
            <button type="button" onClick={() => setResetModalOpen(false)} className={btnOutlineCls}>
              Batal
            </button>
            <button type="button" onClick={handleResetDemo} disabled={resetting} className={btnDangerCls}>
              {resetting ? 'Mereset...' : 'Ya, Muat Ulang Data Contoh'}
            </button>
          </>
        }
      >
        <p className="text-xs text-[#475569] leading-relaxed">
          Tindakan ini akan mengganti data bisnis, wilayah, tim, operasional, keuangan, proyek, pemasaran, kemitraan, dokumen, dan ruang kerja pribadi Anda dengan data contoh awal Dampingcare. Sebaiknya unduh cadangan JSON terlebih dahulu sebelum melanjutkan.
        </p>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteDialog)}
        loading={deleting}
        title={
          deleteDialog?.mode === 'clearAllWorkspace'
            ? 'Kosongkan Seluruh Data Workspace'
            : deleteDialog?.mode === 'clearLogs'
              ? 'Bersihkan Semua Riwayat Aktivitas'
              : 'Hapus Entri Riwayat Aktivitas'
        }
        description={
          deleteDialog?.mode === 'clearAllWorkspace'
            ? 'PERHATIAN: Seluruh data transaksi keuangan, operasional, tim, wilayah, bisnis, proyek, pemasaran, kemitraan, dokumen, agenda, dan catatan akan dihapus permanen tanpa mengisi ulang data contoh. Unduh cadangan JSON terlebih dahulu jika perlu.'
            : deleteDialog?.mode === 'clearLogs'
              ? `Anda yakin ingin menghapus seluruh ${state.activityLogs.length} catatan riwayat aktivitas?`
              : deleteDialog?.mode === 'singleLog'
                ? `Hapus catatan riwayat "${deleteDialog.log.action}"?`
                : ''
        }
        confirmLabel={
          deleteDialog?.mode === 'clearAllWorkspace'
            ? 'Ya, Kosongkan Semua Data'
            : deleteDialog?.mode === 'clearLogs'
              ? 'Ya, Bersihkan Riwayat'
              : 'Ya, Hapus'
        }
        onCancel={() => setDeleteDialog(null)}
        onConfirm={executeDeleteAction}
      />
    </div>
  );
}
