import React, { useState } from 'react';
import { Award, BookOpen, Briefcase, Camera, Edit3, Target, Trash2, Upload } from 'lucide-react';
import type { FounderProfile, FounderUserDoc } from '../types/dampingcare';
import { FOUNDER_AVATAR_PATH, getDefaultFounderProfile } from '../lib/seedData';
import { updateFounderUser } from '../lib/firestoreRepo';
import { Modal } from '../components/Modal';
import { PageHeader, btnPinkCls, btnOutlineCls, inputCls, labelCls } from '../components/UiPrimitives';

const MAX_PHOTO_DATA_URL_LEN = 175000;

async function compressImageToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Berkas harus berupa gambar (JPG, PNG, atau WebP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Gagal membaca berkas gambar.'));
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Format gambar tidak didukung oleh browser.'));
    image.src = rawDataUrl;
  });

  const maxSide = 440;
  const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Perangkat tidak mendukung pemrosesan gambar.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  let result = canvas.toDataURL('image/jpeg', 0.86);
  if (result.length > MAX_PHOTO_DATA_URL_LEN) {
    result = canvas.toDataURL('image/jpeg', 0.7);
  }
  if (result.length > MAX_PHOTO_DATA_URL_LEN) {
    result = canvas.toDataURL('image/jpeg', 0.55);
  }
  if (result.length > MAX_PHOTO_DATA_URL_LEN) {
    throw new Error('Ukuran gambar terlalu besar setelah dikompresi. Pilih gambar lain.');
  }

  return result;
}

export function FounderProfilePage({
  uid,
  founderUser,
  notify,
}: {
  uid: string;
  founderUser: FounderUserDoc | null;
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const profile: FounderProfile =
    founderUser?.founderProfile || getDefaultFounderProfile(founderUser?.displayName);

  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [form, setForm] = useState<FounderProfile>(profile);

  const openEdit = () => {
    setForm(profile);
    setEditOpen(true);
  };

  const handleDirectPhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    saveImmediately: boolean,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setProcessingPhoto(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      if (saveImmediately) {
        const nextProfile: FounderProfile = { ...profile, photoUrl: dataUrl };
        await updateFounderUser(
          uid,
          {
            displayName: (profile.fullName || founderUser?.displayName || 'Founder').slice(0, 120),
            founderProfile: nextProfile,
          },
          'Mengunggah foto profil Founder baru',
        );
        notify('success', 'Foto profil Founder berhasil diperbarui.');
      } else {
        setForm((prev) => ({ ...prev, photoUrl: dataUrl }));
        notify('success', 'Foto siap disimpan. Klik Simpan Profil untuk menerapkan.');
      }
    } catch (err: unknown) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Gagal memproses unggahan foto.',
      );
    } finally {
      setProcessingPhoto(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      notify('error', 'Nama founder wajib diisi.');
      return;
    }
    setSaving(true);
    const sanitizedProfile: FounderProfile = {
      ...form,
      fullName: form.fullName.trim().slice(0, 150),
      nickname: form.nickname.trim().slice(0, 80),
      title: form.title.trim().slice(0, 150),
      photoUrl: (form.photoUrl || '').slice(0, MAX_PHOTO_DATA_URL_LEN),
      bio: form.bio.slice(0, 2000),
      education: form.education.slice(0, 2000),
      experience: form.experience.slice(0, 2000),
      responsibilities: form.responsibilities.slice(0, 2000),
      personalVision: form.personalVision.slice(0, 2000),
      personalTargets: form.personalTargets.slice(0, 2000),
      achievements: form.achievements.slice(0, 2000),
    };
    try {
      await updateFounderUser(
        uid,
        {
          displayName: sanitizedProfile.fullName.slice(0, 120),
          founderProfile: sanitizedProfile,
        },
        'Memperbarui Profil Founder',
      );
      notify('success', 'Profil Founder berhasil disimpan.');
      setEditOpen(false);
    } catch {
      notify('error', 'Gagal menyimpan profil founder.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profil Pribadi Founder"
        subtitle="Identitas kepemimpinan, rekam jejak, visi pribadi, dan pencapaian Founder Dampingcare."
        actions={
          <button type="button" onClick={openEdit} className={btnPinkCls}>
            <Edit3 className="w-3.5 h-3.5" />
            Ubah Profil Founder
          </button>
        }
      />

      <div className="bg-white border border-[#f5cee0] rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center gap-6">
        <div className="flex flex-col items-center gap-2 shrink-0">
          <img
            src={profile.photoUrl || FOUNDER_AVATAR_PATH}
            alt={profile.fullName}
            referrerPolicy="no-referrer"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = FOUNDER_AVATAR_PATH;
            }}
            className="w-24 h-24 rounded-2xl object-cover border-2 border-[#f4a6c8] bg-[#fce8f1]"
          />
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#fce8f1] hover:bg-[#f9d7e7] text-[11px] font-bold text-[#c24d84] cursor-pointer whitespace-nowrap">
            <Camera className="w-3 h-3" />
            <span>{processingPhoto ? 'Mengunggah...' : 'Unggah Foto'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => void handleDirectPhotoUpload(e, true)}
              disabled={processingPhoto}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex-1 min-w-0">
          <div className="text-xs font-bold text-[#d974a2]">{profile.title}</div>
          <h3 className="text-2xl font-extrabold text-[#1f2937] mt-0.5">
            {profile.fullName}{' '}
            {profile.nickname && (
              <span className="text-sm font-semibold text-[#64748b]">({profile.nickname})</span>
            )}
          </h3>
          <p className="text-sm text-[#475569] mt-2 leading-relaxed">{profile.bio}</p>
          <div className="mt-3 text-xs text-[#64748b]">
            Akun Terhubung: <strong className="text-[#1f2937]">{founderUser?.email}</strong>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
          <h4 className="text-sm font-bold text-[#1f2937] flex items-center gap-2 mb-2">
            <BookOpen className="w-4 h-4 text-[#65a9dc]" />
            Riwayat Pendidikan
          </h4>
          <p className="text-xs text-[#475569] whitespace-pre-line leading-relaxed">
            {profile.education || '-'}
          </p>
        </div>

        <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
          <h4 className="text-sm font-bold text-[#1f2937] flex items-center gap-2 mb-2">
            <Briefcase className="w-4 h-4 text-[#e88bb5]" />
            Riwayat Pengalaman
          </h4>
          <p className="text-xs text-[#475569] whitespace-pre-line leading-relaxed">
            {profile.experience || '-'}
          </p>
        </div>

        <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
          <h4 className="text-sm font-bold text-[#1f2937] flex items-center gap-2 mb-2">
            <Target className="w-4 h-4 text-[#e88bb5]" />
            Tanggung Jawab Founder
          </h4>
          <p className="text-xs text-[#475569] whitespace-pre-line leading-relaxed">
            {profile.responsibilities || '-'}
          </p>
        </div>

        <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
          <h4 className="text-sm font-bold text-[#1f2937] flex items-center gap-2 mb-2">
            <Award className="w-4 h-4 text-[#65a9dc]" />
            Riwayat Pencapaian
          </h4>
          <p className="text-xs text-[#475569] whitespace-pre-line leading-relaxed">
            {profile.achievements || '-'}
          </p>
        </div>

        <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
          <h4 className="text-sm font-bold text-[#1f2937] mb-2">Visi Pribadi</h4>
          <p className="text-xs text-[#475569] whitespace-pre-line leading-relaxed">
            {profile.personalVision || '-'}
          </p>
        </div>

        <div className="bg-white border border-[#e6eff7] rounded-2xl p-5">
          <h4 className="text-sm font-bold text-[#1f2937] mb-2">Target Pribadi & Profesional</h4>
          <p className="text-xs text-[#475569] whitespace-pre-line leading-relaxed">
            {profile.personalTargets || '-'}
          </p>
        </div>
      </div>

      <Modal
        open={editOpen}
        title="Ubah Profil Founder"
        onClose={() => setEditOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setEditOpen(false)} className={btnOutlineCls}>
              Batal
            </button>
            <button
              type="submit"
              form="founder-profile-form"
              disabled={saving || processingPhoto}
              className={btnPinkCls}
            >
              {saving ? 'Menyimpan...' : 'Simpan Profil'}
            </button>
          </>
        }
      >
        <form id="founder-profile-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2 bg-[#fafcff] border border-[#e6eff7] rounded-xl p-3.5 flex flex-wrap items-center gap-4">
            <img
              src={form.photoUrl || FOUNDER_AVATAR_PATH}
              alt={form.fullName || 'Foto Founder'}
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = FOUNDER_AVATAR_PATH;
              }}
              className="w-16 h-16 rounded-xl object-cover border border-[#f4a6c8] bg-[#fce8f1] shrink-0"
            />
            <div className="flex-1 min-w-[200px] space-y-2">
              <div className="text-xs font-bold text-[#1f2937]">Foto Profil Founder</div>
              <div className="flex flex-wrap items-center gap-2">
                <label className={`${btnOutlineCls} cursor-pointer`}>
                  <Upload className="w-3.5 h-3.5 text-[#e88bb5]" />
                  <span>{processingPhoto ? 'Memproses...' : 'Pilih & Unggah Foto'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleDirectPhotoUpload(e, false)}
                    disabled={processingPhoto}
                    className="hidden"
                  />
                </label>
                {form.photoUrl && form.photoUrl !== FOUNDER_AVATAR_PATH && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, photoUrl: FOUNDER_AVATAR_PATH })}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#f6cbd3] bg-[#fdecef] text-[11px] font-bold text-[#b91c1c] cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Reset Default
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#64748b]">
                Unggah langsung dari galeri/komputer (JPG, PNG, WebP). Foto otomatis dioptimalkan agar tersimpan cepat.
              </p>
            </div>
          </div>

          <div>
            <label className={labelCls}>Nama Lengkap Founder</label>
            <input
              className={inputCls}
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Nama Panggilan</label>
            <input
              className={inputCls}
              value={form.nickname}
              onChange={(e) => setForm({ ...form, nickname: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Jabatan</label>
            <input
              className={inputCls}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Deskripsi Singkat</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Riwayat Pendidikan</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.education}
              onChange={(e) => setForm({ ...form, education: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Riwayat Pengalaman</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.experience}
              onChange={(e) => setForm({ ...form, experience: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Tanggung Jawab Founder</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.responsibilities}
              onChange={(e) => setForm({ ...form, responsibilities: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Visi Pribadi</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.personalVision}
              onChange={(e) => setForm({ ...form, personalVision: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Target Pribadi & Profesional</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.personalTargets}
              onChange={(e) => setForm({ ...form, personalTargets: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Riwayat Pencapaian</label>
            <textarea
              className={inputCls}
              rows={2}
              value={form.achievements}
              onChange={(e) => setForm({ ...form, achievements: e.target.value })}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
