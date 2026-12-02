import 'dotenv/config';
import crypto from 'crypto';
import http from 'http';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

let firebaseApiKey = '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { apiKey?: string };
    firebaseApiKey = parsed.apiKey || '';
  }
} catch {
  firebaseApiKey = '';
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface AuthenticatedRequest extends Request {
  authUid?: string;
  authEmail?: string;
}

async function verifyFirebaseBearer(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Autentikasi diperlukan. Silakan masuk terlebih dahulu.' });
    return;
  }

  if (!firebaseApiKey) {
    res.status(503).json({ error: 'Konfigurasi Firebase server belum tersedia.' });
    return;
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token }),
      },
    );
    if (!lookupRes.ok) {
      res.status(401).json({ error: 'Sesi autentikasi tidak valid atau telah kedaluwarsa.' });
      return;
    }
    const data = (await lookupRes.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId || !user.emailVerified) {
      res.status(403).json({ error: 'Akun belum terverifikasi atau tidak memiliki akses.' });
      return;
    }
    req.authUid = user.localId;
    req.authEmail = user.email;
    next();
  } catch (err) {
    console.error('Token verification error:', err);
    res.status(500).json({ error: 'Gagal memverifikasi sesi pengguna.' });
  }
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AiRequestBody {
  message?: string;
  history?: ChatMessage[];
  contextSummary?: string;
  topic?: string;
}

interface PinHashBody {
  pin?: string;
  storedHash?: string;
}

function hashPinScrypt(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPinScrypt(pin: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(pin, salt, 32);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/auth/hash-pin', verifyFirebaseBearer, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as PinHashBody;
    const pin = typeof body?.pin === 'string' ? body.pin.trim() : '';
    if (pin.length < 4 || pin.length > 64) {
      res.status(400).json({ error: 'Kata sandi / PIN keamanan harus terdiri dari 4 hingga 64 karakter.' });
      return;
    }
    const hash = hashPinScrypt(pin);
    res.json({ hash });
  });

  app.post('/api/auth/verify-pin', verifyFirebaseBearer, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as PinHashBody;
    const pin = typeof body?.pin === 'string' ? body.pin.trim() : '';
    const storedHash = typeof body?.storedHash === 'string' ? body.storedHash.trim() : '';
    if (!pin || !storedHash) {
      res.status(400).json({ error: 'PIN dan hash verifikasi wajib diisi.' });
      return;
    }
    const valid = verifyPinScrypt(pin, storedHash);
    res.json({ valid });
  });

  app.post('/api/ai', verifyFirebaseBearer, async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as AiRequestBody;
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!message) {
      res.status(400).json({ error: 'Pertanyaan atau instruksi untuk Asisten AI tidak boleh kosong.' });
      return;
    }
    if (message.length > 4000) {
      res.status(400).json({ error: 'Pesan terlalu panjang (maksimal 4000 karakter).' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'GEMINI_API_KEY belum tersedia di konfigurasi server. Silakan periksa panel Settings > Secrets.',
      });
      return;
    }

    const historyText = Array.isArray(body.history)
      ? body.history
          .slice(-8)
          .map((m) => `${m.role === 'user' ? 'Founder' : 'Asisten AI'}: ${String(m.content || '').slice(0, 1200)}`)
          .join('\n')
      : '';

    const systemInstruction = [
      'Anda adalah Asisten AI Eksekutif resmi untuk Founder Dampingcare Space (layanan pendampingan kesehatan, perawatan lansia/keluarga, dan caregiver profesional di tujuh wilayah: Solo, Sukoharjo, Karanganyar, Sragen, Boyolali, Klaten, dan Jogja).',
      'Wajib menggunakan Bahasa Indonesia yang profesional, hangat, terstruktur, dan ringkas.',
      'ATURAN INTEGRITAS DATA (WAJIB DIPATUHI):',
      '1. Pisahkan jawaban Anda secara eksplisit ke dalam bagian berlabel: [Data Aktual], [Estimasi], dan [Rekomendasi] bila relevan dengan angka atau kinerja.',
      '2. Gunakan HANYA angka dan fakta yang benar-benar ada di Ringkasan Data Aplikasi Dampingcare di bawah. JANGAN pernah mengarang angka, persentase, nama mitra, atau metrik yang tidak tersedia. Jika data belum tersedia atau bernilai 0, nyatakan dengan jujur bahwa data belum tercatat.',
      '3. Jangan tampilkan kode teknis atau format JSON mentah.',
    ].join('\n');

    const promptParts = [
      body.topic ? `Fokus Topik: ${body.topic}` : '',
      body.contextSummary ? `Ringkasan Data Aktual Aplikasi Dampingcare:\n${String(body.contextSummary).slice(0, 14000)}` : '',
      historyText ? `Riwayat Percakapan Terakhir:\n${historyText}` : '',
      `Permintaan Founder:\n${message}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: promptParts,
        config: {
          systemInstruction,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Asisten AI tidak mengembalikan respons teks.' });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : 'Gagal berkomunikasi dengan layanan Gemini AI.';
      console.error('Gemini API error:', err);
      res.status(500).json({ error: errorMessage });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Founder Dampingcare Space running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
