import React, { useState } from 'react';
import { Lock, LogIn, ShieldCheck } from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { DampingcareLogo } from './DampingcareLogo';
import { btnPinkCls, inputCls, labelCls } from './UiPrimitives';

export function LoginScreen({
  onAuthError,
}: {
  onAuthError?: (msg: string) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGoogleLogin = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal masuk dengan akun Google. Pastikan jendela pop-up tidak diblokir browser.';
      setErrorMsg(msg);
      onAuthError?.(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-4xl grid md:grid-cols-2 bg-white border border-[#e6eff7] rounded-3xl shadow-sm overflow-hidden">
        <div className="p-8 md:p-10 bg-gradient-to-br from-[#fce8f1] via-[#ffffff] to-[#e7f3fc] flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#e6eff7]">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <DampingcareLogo sizeClass="w-12 h-12" />
              <div>
                <div className="text-base font-extrabold text-[#1f2937] tracking-tight">
                  FOUNDER DAMPINGCARE SPACE
                </div>
                <div className="text-xs font-bold text-[#d974a2] tracking-wide">
                  KELOLA. PANTAU. EVALUASI. KEMBANGKAN.
                </div>
              </div>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-[#1f2937] leading-tight mb-3 [text-wrap:balance]">
              Pusat Kendali Digital Eksekutif Founder Dampingcare
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed">
              Ruang kerja terpadu khusus Founder untuk mengelola strategi bisnis, operasional tujuh wilayah, sumber daya manusia, keuangan, kemitraan, dan asisten AI pribadi secara aman.
            </p>
          </div>

          <div className="mt-8 pt-5 border-t border-[#f5cee0] grid grid-cols-2 gap-4 text-xs text-[#475569]">
            <div>
              <div className="font-bold text-[#1f2937]">7 Cabang Regional</div>
              <div>Solo Raya & Yogyakarta</div>
            </div>
            <div>
              <div className="font-bold text-[#1f2937]">Keamanan Terisolasi</div>
              <div>Akses pribadi terverifikasi</div>
            </div>
          </div>
        </div>

        <div className="p-8 md:p-10 flex flex-col justify-center">
          <div className="flex items-center gap-2 text-xs font-bold text-[#4a90c4] mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>AUTENTIKASI FOUNDER</span>
          </div>
          <h2 className="text-xl font-extrabold text-[#1f2937] mb-2">
            Masuk ke Ruang Kendali
          </h2>
          <p className="text-xs text-[#64748b] mb-6 leading-relaxed">
            Informasi internal perusahaan, catatan pribadi founder, dan laporan keuangan hanya dapat diakses setelah akun Anda terverifikasi.
          </p>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-[#fdecef] border border-[#f6cbd3] text-xs text-[#b91c1c] font-medium">
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className={`${btnPinkCls} w-full py-3 text-sm`}
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? 'Memverifikasi Akun...' : 'Masuk dengan Akun Google Founder'}</span>
          </button>

          <p className="mt-5 text-[11px] text-[#64748b] leading-relaxed">
            Seluruh data Anda tersimpan secara persisten di database terenkripsi dan tetap terjaga saat halaman dimuat ulang maupun ketika keluar dari sesi.
          </p>
        </div>
      </div>
    </div>
  );
}

export function PinLockScreen({
  founderName,
  storedHash,
  idTokenGetter,
  onUnlocked,
  onSignOut,
}: {
  founderName: string;
  storedHash: string;
  idTokenGetter: () => Promise<string>;
  onUnlocked: () => void;
  onSignOut: () => void;
}) {
  const [pin, setPin] = useState('');
  const [checking, setChecking] = useState(false);
  const [err, setErr] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) return;
    setChecking(true);
    setErr('');
    try {
      const token = await idTokenGetter();
      const res = await fetch('/api/auth/verify-pin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ pin: pin.trim(), storedHash }),
      });
      const json = (await res.json()) as { valid?: boolean; error?: string };
      if (!res.ok) {
        setErr(json.error || 'Gagal memverifikasi kata sandi.');
      } else if (json.valid) {
        onUnlocked();
      } else {
        setErr('Kata sandi / PIN Founder tidak cocok.');
      }
    } catch {
      setErr('Gagal terhubung ke server verifikasi.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white border border-[#f5cee0] rounded-3xl p-8 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-[#fce8f1] text-[#d974a2] grid place-items-center mb-4">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-extrabold text-[#1f2937] mb-1">Layar Terkunci</h2>
        <p className="text-xs text-[#64748b] mb-5">
          Masukkan kata sandi keamanan tambahan untuk membuka sesi <strong>{founderName}</strong>.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="pin-unlock-input" className={labelCls}>
              Kata Sandi / PIN Keamanan
            </label>
            <input
              id="pin-unlock-input"
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Masukkan kata sandi founder..."
              className={inputCls}
              autoFocus
            />
          </div>

          {err && (
            <p className="text-xs text-[#b91c1c] font-semibold">{err}</p>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={onSignOut}
              className="text-xs font-semibold text-[#64748b] hover:text-[#1f2937] cursor-pointer"
            >
              Keluar Akun
            </button>
            <button type="submit" disabled={checking} className={btnPinkCls}>
              {checking ? 'Memeriksa...' : 'Buka Ruang Kerja'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
