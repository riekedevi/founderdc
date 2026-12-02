import React from 'react';
import { Trash2 } from 'lucide-react';
import { Modal } from './Modal';
import { btnOutlineCls } from './UiPrimitives';

interface ConfirmDeleteModalProps {
  open: boolean;
  title?: string;
  description: string;
  confirmLabel?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({
  open,
  title = 'Konfirmasi Penghapusan',
  description,
  confirmLabel = 'Ya, Hapus',
  loading = false,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={loading ? () => {} : onCancel}
      maxWidth="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className={btnOutlineCls}
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {loading ? 'Menghapus...' : confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-xs text-[#475569] leading-relaxed">{description}</p>
    </Modal>
  );
}
