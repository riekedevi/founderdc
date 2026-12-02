import React, { useState } from 'react';
import { CheckCircle2, Download, Share, Smartphone, Wifi, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { Modal } from './Modal';
import { btnBlueCls, btnOutlineCls, btnPinkCls } from './UiPrimitives';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        title="Pasang aplikasi Founder Dampingcare Space ke perangkat Anda"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#e7f3fc] hover:bg-[#d5eafb] border border-[#cde4f7] text-xs font-bold text-[#2f6fa3] transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Pasang Aplikasi</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuideModal(true)}
          title="Panduan pemasangan di iPhone / iPad"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#e6eff7] bg-white hover:border-[#e88bb5] text-xs font-semibold text-[#475569] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-3.5 h-3.5 text-[#e88bb5]" />
          <span className="hidden sm:inline">Pasang di iPhone</span>
        </button>

        <Modal
          open={showGuideModal}
          title="Pasang di iPhone / iPad (iOS Safari)"
          onClose={() => setShowGuideModal(false)}
          maxWidth="max-w-sm"
          footer={
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className={btnPinkCls}
            >
              Mengerti
            </button>
          }
        >
          <div className="space-y-3 text-xs text-[#475569] leading-relaxed">
            <p>
              Pasang <strong>Founder Dampingcare Space</strong> ke layar utama perangkat iOS Anda agar dapat dibuka penuh layaknya aplikasi bawaan:
            </p>
            <ol className="list-decimal pl-4 space-y-2">
              <li>
                Ketuk tombol{' '}
                <strong className="inline-flex items-center gap-1 text-[#1f2937]">
                  <Share className="w-3.5 h-3.5 text-[#4a90c4]" /> Bagikan (Share)
                </strong>{' '}
                pada bilah menu Safari.
              </li>
              <li>
                Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
              </li>
              <li>
                Ketuk <strong>Tambah (Add)</strong> di pojok kanan atas.
              </li>
            </ol>
          </div>
        </Modal>
      </>
    );
  }

  return null;
};

export const PWASettingsCard: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [showHelpModal, setShowHelpModal] = useState(false);

  return (
    <div className="bg-white border border-[#e6eff7] rounded-2xl p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-[#e88bb5]" />
          <h3 className="text-sm font-bold text-[#1f2937]">
            Aplikasi Web Progresif (PWA) & Mode Offline
          </h3>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${
            isOnline ? 'text-[#15803d]' : 'text-[#b45309]'
          }`}
        >
          {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
          {isOnline ? 'Terhubung Online' : 'Mode Offline Aktif'}
        </span>
      </div>

      <p className="text-xs text-[#475569] leading-relaxed">
        Founder Dampingcare Space mendukung pemasangan sebagai aplikasi mandiri di desktop maupun ponsel (Android & iOS) lengkap dengan penyimpanan aset offline otomatis melalui Service Worker.
      </p>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {isInstalled ? (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#f0fdf4] border border-[#bbf7d0] text-xs font-bold text-[#15803d]">
            <CheckCircle2 className="w-4 h-4" />
            Sudah Terpasang sebagai Aplikasi Mandiri
          </div>
        ) : isInstallable ? (
          <button
            type="button"
            onClick={() => void install()}
            className={btnBlueCls}
          >
            <Download className="w-3.5 h-3.5" />
            Pasang Founder Dampingcare Space
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowHelpModal(true)}
            className={btnOutlineCls}
          >
            <Smartphone className="w-3.5 h-3.5 text-[#e88bb5]" />
            {isIOS ? 'Panduan Pasang di iPhone / iPad' : 'Cara Pasang ke Layar Utama'}
          </button>
        )}
      </div>

      <Modal
        open={showHelpModal}
        title="Cara Memasang Aplikasi (PWA)"
        onClose={() => setShowHelpModal(false)}
        maxWidth="max-w-md"
        footer={
          <button
            type="button"
            onClick={() => setShowHelpModal(false)}
            className={btnPinkCls}
          >
            Tutup
          </button>
        }
      >
        <div className="space-y-3 text-xs text-[#475569] leading-relaxed">
          {isIOS ? (
            <ol className="list-decimal pl-4 space-y-2">
              <li>Buka aplikasi ini melalui peramban <strong>Safari</strong> di iPhone atau iPad.</li>
              <li>Ketuk ikon <strong>Bagikan (Share)</strong> di bilah bawah atau atas Safari.</li>
              <li>Pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong> lalu ketuk <strong>Tambah</strong>.</li>
            </ol>
          ) : (
            <ol className="list-decimal pl-4 space-y-2">
              <li>Buka URL aplikasi langsung di tab browser Chrome, Edge, atau Android Browser (bukan pratinjau tersemat).</li>
              <li>Klik tombol <strong>Pasang Aplikasi</strong> di header kanan atas atau ikon instal di bilah alamat browser.</li>
              <li>Aplikasi akan muncul di layar utama atau desktop sebagai aplikasi mandiri tanpa bilah browser.</li>
            </ol>
          )}
        </div>
      </Modal>
    </div>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="no-print fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#fffbeb] border border-[#fde68a] px-3.5 py-2 text-xs font-bold text-[#92400e] shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#d97706] shrink-0" />
      <span>Mode Offline — Menampilkan aset & cache tersimpan.</span>
    </div>
  );
};
