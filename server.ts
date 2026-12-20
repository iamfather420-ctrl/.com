import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Shared server-side Gemini clients (never exposed to browser)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client required for Gemini 3.8 TTS speechMetadata & speechConfig
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Voice profile calibrated directly against Daisy's second voice upload (for-those-of-you-visiting-to-explore...wav):
// Neutral General American female narrator, late 20s to early 30s, steady ~195 Hz medium pitch,
// smooth clear studio timbre, calm, poised, informative corporate guide cadence.
const DAISY_TOUR_VOICE_STYLE =
  'Calm, clear, neutral General American female narrator in her late 20s to early 30s. Steady medium pitch around 195 Hz, clean smooth studio voice with crisp natural articulation, poised and informative corporate presentation tone, unhurried even cadence with gentle natural pauses, zero theatricality or foreign accent coloration.';

// In-memory LRU cache for synthesized WAV audio so repeated answers play instantaneously
const TTS_CACHE_LIMIT = 48;
const ttsCache = new Map<string, Buffer>();

function getCachedTts(key: string): Buffer | null {
  const existing = ttsCache.get(key);
  if (!existing) return null;
  ttsCache.delete(key);
  ttsCache.set(key, existing);
  return existing;
}

function setCachedTts(key: string, wav: Buffer): void {
  if (ttsCache.has(key)) {
    ttsCache.delete(key);
  } else if (ttsCache.size >= TTS_CACHE_LIMIT) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey !== undefined) {
      ttsCache.delete(oldestKey);
    }
  }
  ttsCache.set(key, wav);
}

async function synthesizeDaisyWav(text: string): Promise<Buffer> {
  const normalized = text
    .replace(/—/g, ', ')
    .replace(/≠/g, ' is not ')
    .replace(/\s+/g, ' ')
    .trim();

  const cached = getCachedTts(normalized);
  if (cached) return cached;

  const attemptModel = async (model: 'gemini-3.8-flash-tts' | 'gemini-3.8-flash-lite-tts') => {
    const response = await ttsAi.models.generateContent({
      model,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: normalized,
              speechMetadata: {
                style: DAISY_TOUR_VOICE_STYLE,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Zephyr' },
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error(`No audio data returned from ${model}`);
    }
    return Buffer.from(base64Audio, 'base64');
  };

  let wavBuffer: Buffer;
  try {
    wavBuffer = await attemptModel('gemini-3.8-flash-tts');
  } catch {
    wavBuffer = await attemptModel('gemini-3.8-flash-lite-tts');
  }

  setCachedTts(normalized, wavBuffer);
  return wavBuffer;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // 1. Walkie-Talkie Audio Transcription (Gemini 3.5 Transcribe)
  app.post('/api/daisy/transcribe', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }

      const { audioBase64, mimeType } = (req.body ?? {}) as {
        audioBase64?: unknown;
        mimeType?: unknown;
      };

      if (typeof audioBase64 !== 'string' || audioBase64.length < 100) {
        res.status(400).json({ error: 'Audio recording is too short or missing.' });
        return;
      }

      const safeMime =
        typeof mimeType === 'string' && /^audio\/[a-z0-9.+-]+/i.test(mimeType)
          ? mimeType.split(';')[0].trim().toLowerCase()
          : 'audio/webm';

      const audioParts = [
        {
          inlineData: {
            mimeType: safeMime,
            data: audioBase64,
          },
        },
        {
          text: 'Transcribe the spoken English accurately. Return ONLY the spoken words with no commentary, labels, or brackets. If there is only silence or unintelligible background noise, return an empty string.',
        },
      ];

      let response;
      try {
        response = await ttsAi.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: { parts: audioParts },
        });
      } catch {
        response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts: audioParts },
        });
      }

      const raw = (response.text ?? '').trim();
      const cleaned = /^(\[?(silence|inaudible|no speech|blank_audio|music|noise)\]?\.?)$/i.test(
        raw
      )
        ? ''
        : raw;

      res.json({ transcript: cleaned });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Transcription failed.';
      console.error('[daisy/transcribe]', msg);
      res.status(500).json({ error: msg });
    }
  });

  // 2. Daisy Natural Voice Synthesis matching her Southern Irish tour voice (Gemini 3.8 TTS)
  app.post('/api/daisy/speak', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }

      const { text } = (req.body ?? {}) as { text?: unknown };
      if (typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Text is required for speech synthesis.' });
        return;
      }

      const trimmed = text.trim().slice(0, 900);
      const wavBuffer = await synthesizeDaisyWav(trimmed);

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Content-Length', String(wavBuffer.length));
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).send(wavBuffer);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Speech synthesis failed.';
      console.error('[daisy/speak]', msg);
      res.status(500).json({ error: msg });
    }
  });

  // Public read-only proxy to the canonical Full-Build marketplace catalog.
  // The upstream URL is server-side configuration; no private token is exposed.
  app.options('/api/marketplace/catalog', (_req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Accept');
    res.status(204).end();
  });

  app.get('/api/marketplace/catalog', async (_req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    const configuredBase = process.env.SOLVEX_MARKETPLACE_API_BASE_URL?.trim();
    if (!configuredBase) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(503).json({ state: 'AUTHORITATIVE_CATALOG_UNAVAILABLE', products: [] });
      return;
    }

    try {
      const base = new URL(configuredBase);
      if (base.protocol !== 'https:') {
        throw new Error('Marketplace upstream must use HTTPS.');
      }
      const upstream = await fetch(new URL('/api/enterprise/marketplace/catalog', base), {
        method: 'GET',
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      });
      if (!upstream.ok) {
        throw new Error(`Marketplace upstream returned HTTP ${upstream.status}.`);
      }
      const payload = await upstream.json() as { state?: unknown; products?: unknown };
      if (payload.state !== 'AUTHORITATIVE_PUBLISHED_CATALOG' || !Array.isArray(payload.products)) {
        throw new Error('Marketplace upstream returned an invalid catalog envelope.');
      }
      res.status(200).json(payload);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Catalog upstream failed.';
      console.error('[marketplace/catalog]', message);
      res.setHeader('Cache-Control', 'no-store');
      res.status(503).json({ state: 'AUTHORITATIVE_CATALOG_UNAVAILABLE', products: [] });
    }
  });

  // Mount Vite middleware in dev, or serve static dist/ in production
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SOLVEX server listening on http://0.0.0.0:${PORT}`);
  });
}

void createServer();
