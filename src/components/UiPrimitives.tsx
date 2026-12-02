import React from 'react';

export const inputCls =
  'w-full px-3 py-2 rounded-xl border border-[#d9e5f2] bg-white text-sm text-[#1f2937] focus:outline-none focus:border-[#e88bb5] focus:ring-3 focus:ring-[#e88bb5]/15 transition-colors';

export const labelCls = 'block text-xs font-bold text-[#334155] mb-1.5';

export const btnPinkCls =
  'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#e88bb5] hover:bg-[#d974a2] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50';

export const btnBlueCls =
  'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#65a9dc] hover:bg-[#4a90c4] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50';

export const btnOutlineCls =
  'inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#e6eff7] hover:border-[#91c9f4] hover:bg-[#f7fbff] text-[#334155] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50';

export const btnDangerCls =
  'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#fdecef] border border-[#f6cbd3] hover:bg-[#fad8df] text-[#b91c1c] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0';

export function StatusText({ status }: { status: string }) {
  const s = status.toLowerCase();
  let colorCls = 'text-[#475569]';
  let symbol = '●';
  if (
    s.includes('aktif') ||
    s.includes('selesai') ||
    s.includes('siap') ||
    s.includes('disepakati')
  ) {
    colorCls = 'text-[#15803d]';
    symbol = '✓';
  } else if (
    s.includes('berjalan') ||
    s.includes('terjadwal') ||
    s.includes('progres') ||
    s.includes('persiapan')
  ) {
    colorCls = 'text-[#2563eb]';
    symbol = '▸';
  } else if (
    s.includes('menunggu') ||
    s.includes('review') ||
    s.includes('negosiasi') ||
    s.includes('draf') ||
    s.includes('draft') ||
    s.includes('riset') ||
    s.includes('eksplorasi') ||
    s.includes('cuti')
  ) {
    colorCls = 'text-[#b45309]';
    symbol = '◐';
  } else if (s.includes('tunda') || s.includes('batal') || s.includes('nonaktif')) {
    colorCls = 'text-[#b91c1c]';
    symbol = '✕';
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${colorCls}`}>
      <span aria-hidden="true">{symbol}</span>
      <span>{status}</span>
    </span>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="bg-white border border-[#e6eff7] rounded-2xl p-8 text-center">
      <h4 className="text-sm font-bold text-[#1f2937] mb-1">{title}</h4>
      <p className="text-xs text-[#64748b] max-w-md mx-auto mb-4">{description}</p>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className={btnPinkCls}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
      <div>
        <h2 className="text-lg font-extrabold text-[#1f2937] tracking-tight">{title}</h2>
        <p className="text-xs text-[#64748b] mt-0.5">{subtitle}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function DualBarSvgChart({
  items,
  formatVal,
  labelA = 'Pemasukan',
  labelB = 'Pengeluaran',
}: {
  items: Array<{ label: string; valueA: number; valueB: number }>;
  formatVal: (n: number) => string;
  labelA?: string;
  labelB?: string;
}) {
  const maxVal = Math.max(
    1,
    ...items.flatMap((i) => [i.valueA, i.valueB]),
  );

  if (items.length === 0) {
    return <p className="text-xs text-[#64748b] py-8 text-center">Belum ada data grafik.</p>;
  }

  return (
    <div>
      <div className="flex items-center gap-5 text-xs font-semibold text-[#475569] mb-3">
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 rounded-xs bg-[#e88bb5] inline-block" />
          {labelA}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 rounded-xs bg-[#65a9dc] inline-block" />
          {labelB}
        </span>
      </div>
      <div className="space-y-3">
        {items.map((item) => {
          const wA = Math.round((item.valueA / maxVal) * 100);
          const wB = Math.round((item.valueB / maxVal) * 100);
          return (
            <div key={item.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-bold text-[#1f2937] truncate">{item.label}</span>
                <span className="font-mono-tabular text-[11px] text-[#64748b] whitespace-nowrap">
                  {formatVal(item.valueA)} / {formatVal(item.valueB)}
                </span>
              </div>
              <div className="space-y-1">
                <div className="w-full h-2.5 bg-[#f4f8fc] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#e88bb5] rounded-full transition-all duration-300"
                    style={{ width: `${wA}%` }}
                  />
                </div>
                <div className="w-full h-2.5 bg-[#f4f8fc] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#65a9dc] rounded-full transition-all duration-300"
                    style={{ width: `${wB}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
