import { CheckCircle2, AlertCircle } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error';
  text: string;
}

export function ToastContainer({ toasts }: { toasts: ToastMessage[] }) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[70] flex flex-col gap-2 max-w-sm">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl bg-white border shadow-md text-xs font-semibold ${
            t.type === 'success'
              ? 'border-[#bde6cf] text-[#166534]'
              : 'border-[#f6cbd3] text-[#b91c1c]'
          }`}
        >
          {t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#16a34a]" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 text-[#dc2626]" />
          )}
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}
