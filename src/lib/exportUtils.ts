import type { AppDataState } from '../types/dampingcare';

export function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatDateId(dateStr?: string): string {
  if (!dateStr) return '-';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function escapeCsvCell(val: unknown): string {
  const str = String(val ?? '').replace(/\r?\n/g, ' ');
  if (str.includes(',') || str.includes('"') || str.includes(';')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsvFile(filename: string, headers: string[], rows: Array<Array<unknown>>): void {
  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  const bom = '\uFEFF';
  const blob = new Blob([bom + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadJsonBackup(data: AppDataState, filename = 'backup-founder-dampingcare-space.json'): void {
  const payload = {
    app: 'Founder Dampingcare Space',
    exportedAt: new Date().toISOString(),
    data,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function triggerPrintPdf(): void {
  window.print();
}

export function buildAiContextSummary(state: AppDataState): string {
  const totalIncome = state.transactions
    .filter((t) => t.type === 'Pemasukan')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalExpense = state.transactions
    .filter((t) => t.type === 'Pengeluaran')
    .reduce((acc, t) => acc + t.amount, 0);
  const netProfit = totalIncome - totalExpense;

  const regionLines = state.regions.map(
    (r) =>
      `- ${r.name}: status=${r.status}, pemesanan=${r.bookingCount}, pemasukan=${formatRupiah(r.income)}, pengeluaran=${formatRupiah(r.expense)}, tim=${r.teamCount ?? 0} (P:${r.femaleCount ?? 0}/L:${r.maleCount ?? 0}), kendala=${r.challenges || 'tidak ada catatan'}`,
  );

  const projectLines = state.projects.map(
    (p) => `- ${p.name} [${p.status}, ${p.progress}%, prioritas ${p.priority}, tenggat ${p.deadline || '-'}]`,
  );

  const opPending = state.operations.filter((o) => o.status !== 'Selesai' && o.status !== 'Dibatalkan').length;
  const opDone = state.operations.filter((o) => o.status === 'Selesai').length;

  return [
    `Founder: ${state.founderUser?.founderProfile?.fullName || state.founderUser?.displayName || 'Founder Dampingcare'}`,
    `Wilayah Operasional: ${state.regions.length} wilayah (${state.regions.filter((r) => r.status === 'Aktif').length} Aktif)`,
    `Total Tim Terdaftar: ${state.teamMembers.length} anggota (${state.teamMembers.filter((m) => m.status === 'Aktif').length} Aktif)`,
    `Total Transaksi Keuangan: ${state.transactions.length} catatan`,
    `Total Pemasukan Tercatat: ${formatRupiah(totalIncome)}`,
    `Total Pengeluaran Tercatat: ${formatRupiah(totalExpense)}`,
    `Laba / Selisih Bersih: ${formatRupiah(netProfit)}`,
    `Operasional Layanan: ${state.operations.length} total pemesanan (${opDone} selesai, ${opPending} aktif/terjadwal)`,
    `Kemitraan Terdaftar: ${state.partnerships.length} mitra (${state.partnerships.filter((p) => p.status === 'Aktif').length} aktif)`,
    `Dokumen Tersimpan: ${state.documents.length} arsip`,
    `Detail Regional:\n${regionLines.join('\n') || '- Belum ada data regional'}`,
    `Proyek Aktif & Terdaftar:\n${projectLines.join('\n') || '- Belum ada proyek'}`,
  ].join('\n');
}
