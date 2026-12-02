import React, { useState } from 'react';
import { Send, Sparkles, Trash2 } from 'lucide-react';
import type { AppDataState } from '../types/dampingcare';
import { buildAiContextSummary } from '../lib/exportUtils';
import { addActivityLog } from '../lib/firestoreRepo';
import { PageHeader, btnOutlineCls, btnPinkCls, inputCls } from '../components/UiPrimitives';

interface AiMsg {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

const AI_SCENARIOS = [
  { label: 'Analisis Bisnis', prompt: 'Analisis kondisi bisnis Dampingcare saat ini berdasarkan data aktual, lalu berikan estimasi fokus pertumbuhan dan rekomendasi prioritas.' },
  { label: 'Rekomendasi Strategi', prompt: 'Berikan rekomendasi strategi pengembangan 90 hari ke depan untuk memperkuat layanan Dampingcare.' },
  { label: 'Evaluasi Regional', prompt: 'Evaluasi kinerja 7 wilayah Dampingcare saat ini. Wilayah mana yang paling kuat dan mana yang butuh perhatian khusus?' },
  { label: 'Analisis Keuangan', prompt: 'Analisis posisi pemasukan, pengeluaran, dan selisih bersih keuangan kita saat ini.' },
  { label: 'Perencanaan Bisnis', prompt: 'Bantu susun kerangka rencana kerja kuartal berikutnya untuk tim pusat dan cabang regional.' },
  { label: 'Buat SOP', prompt: 'Buatkan draf ringkas SOP serah-terima shift pelaksana caregiver agar kualitas layanan di 7 wilayah seragam.' },
  { label: 'Agenda Rapat', prompt: 'Susunkan agenda rapat mingguan 45 menit bersama admin regional dan koordinator lapangan.' },
  { label: 'Rangkum Rapat', prompt: 'Berikan format standar notulensi rapat eksekutif Dampingcare agar keputusan dan tenggat tindak lanjut tercatat rapi.' },
  { label: 'Ide Pemasaran', prompt: 'Berikan 5 ide konten edukasi Instagram & Threads yang relevan untuk keluarga di Solo Raya dan Jogja.' },
  { label: 'Masalah Operasional', prompt: 'Analisis kendala operasional yang tercatat di data wilayah & order saat ini beserta langkah mitigasinya.' },
  { label: 'Laporan Perkembangan', prompt: 'Buatkan ringkasan laporan perkembangan eksekutif Dampingcare untuk catatan Founder bulan ini.' },
  { label: 'Target Bisnis', prompt: 'Bantu rumuskan target operasional dan kemitraan yang realistis untuk bulan depan berdasarkan data aktual.' },
];

export function AiAssistantPage({
  uid,
  state,
  idTokenGetter,
  notify,
}: {
  uid: string;
  state: AppDataState;
  idTokenGetter: () => Promise<string>;
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [messages, setMessages] = useState<AiMsg[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Halo Founder! Saya siap membantu menganalisis perkembangan bisnis, mengevaluasi tujuh wilayah, meninjau keuangan, menyusun SOP, agenda rapat, hingga strategi pemasaran berdasarkan data nyata di Founder Dampingcare Space.\n\nSetiap analisis akan memisahkan secara jelas antara [Data Aktual], [Estimasi], dan [Rekomendasi].',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendPrompt = async (text: string, topic?: string) => {
    const clean = text.trim();
    if (!clean || loading) return;

    const userMsg: AiMsg = { id: `u_${Date.now()}`, role: 'user', content: clean };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const token = await idTokenGetter();
      const contextSummary = buildAiContextSummary(state);
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: clean,
          topic: topic || 'Konsultasi Eksekutif Founder',
          contextSummary,
          history: nextHistory
            .filter((m) => m.id !== 'welcome')
            .slice(-6)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        const errText = data.error || 'Asisten AI gagal memproses permintaan.';
        notify('error', errText);
        setMessages((prev) => [
          ...prev,
          {
            id: `e_${Date.now()}`,
            role: 'assistant',
            content: `Mohon maaf, terjadi kendala saat memproses permintaan: ${errText}`,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        { id: `a_${Date.now()}`, role: 'assistant', content: data.reply || '' },
      ]);

      await addActivityLog(uid, 'Asisten AI Founder', `Konsultasi AI: ${topic || clean.slice(0, 60)}`);
    } catch {
      notify('error', 'Gagal terhubung ke endpoint Asisten AI server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Asisten AI Founder Dampingcare"
        subtitle="Didukung Gemini AI di sisi server menggunakan ringkasan data aktual Dampingcare Anda."
        actions={
          <button
            type="button"
            onClick={() => setMessages(messages.slice(0, 1))}
            className={btnOutlineCls}
          >
            <Trash2 className="w-3.5 h-3.5" />
            Bersihkan Percakapan
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-4 space-y-3 h-fit">
          <div className="text-xs font-extrabold text-[#1f2937] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#e88bb5]" />
            Menu Bantuan Cepat (12 Tugas)
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
            {AI_SCENARIOS.map((sc) => (
              <button
                key={sc.label}
                type="button"
                disabled={loading}
                onClick={() => sendPrompt(sc.prompt, sc.label)}
                className="text-left px-3 py-2 rounded-xl border border-[#e6eff7] bg-[#fafcff] hover:bg-[#fce8f1] hover:border-[#f4a6c8] text-xs font-semibold text-[#334155] transition-colors cursor-pointer disabled:opacity-50"
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 bg-white border border-[#e6eff7] rounded-2xl flex flex-col h-[620px] overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#fafcff]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-line ${
                  m.role === 'user'
                    ? 'ml-auto bg-[#e88bb5] text-white font-medium'
                    : 'mr-auto bg-white border border-[#e6eff7] text-[#1f2937]'
                }`}
              >
                {m.content}
              </div>
            ))}
            {loading && (
              <div className="mr-auto bg-white border border-[#e6eff7] rounded-2xl px-4 py-3 text-xs text-[#64748b]">
                Sedang menganalisis data Dampingcare...
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="p-3.5 border-t border-[#e6eff7] bg-white flex items-center gap-2.5"
          >
            <input
              className={inputCls}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tulis pertanyaan atau instruksi strategis untuk Asisten AI Founder..."
              disabled={loading}
            />
            <button type="submit" disabled={loading || !input.trim()} className={btnPinkCls}>
              <Send className="w-3.5 h-3.5" />
              <span>Kirim</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
