/**
 * Daisy Haminja canonical voice adapter.
 *
 * The canonical voice is Supertonic 3, voice F4, served by Full-Build:
 *   GET  /api/daisy/voice/profile
 *   GET /api/daisy/voice/client, /client.mjs, /weights/*, /runtime/*
 *
 * Dynamic replies and walkthrough Part 1 run the pinned ONNX model locally. Browser
 * speechSynthesis and any other substitute voice are never used. If the
 * canonical endpoint returns 503, 502, or a network error, callers show the
 * reply as text with a visible "Voice unavailable" state.
 */

import { DAISY_PART1_SCRIPT } from './daisyPart1Script';

export const DAISY_CANONICAL_VOICE_ID = 'daisy-haminja-canonical-v1';
export const DAISY_CANONICAL_VOICE_PROVIDER = 'supertonic-3';
export const DAISY_CANONICAL_VOICE_F4 = 'F4';

export const DAISY_CANONICAL_VOICE_ORIGIN =
  'https://solvex-kinetic-120-clone.onrender.com';
export const DAISY_CANONICAL_VOICE_SPEAK_URL = `${DAISY_CANONICAL_VOICE_ORIGIN}/api/daisy/voice/speak`;
export const DAISY_CANONICAL_VOICE_PROFILE_URL = `${DAISY_CANONICAL_VOICE_ORIGIN}/api/daisy/voice/profile`;

export const DAISY_LEGACY_PART1_AUDIO_FILE = 'daisy_part1_matched.mp3';
export const DAISY_CANONICAL_PART1_AUDIO_FILE = 'daisy_part1_canonical_f4.wav';
export const DAISY_PART2_AUDIO_FILE =
  'for-those-of-you-visiting-to-explore-a-ttsmaker.app_3aacebb3.wav';

export const DAISY_CANONICAL_PART1_AUDIO_URL = `/assets/aistudio/${DAISY_CANONICAL_PART1_AUDIO_FILE}`;
export const DAISY_CANONICAL_PART2_AUDIO_URL = `/assets/aistudio/${DAISY_PART2_AUDIO_FILE}`;

export const DAISY_VOICE_UNAVAILABLE_LABEL = 'Voice unavailable';
export const DAISY_PART1_VOICE_UNAVAILABLE_NOTICE =
  'Voice unavailable. Walkthrough Part 1 could not be spoken in Daisy’s canonical voice.';

const SPEAK_CHUNK_CHARS = 420;
const MAX_SPEAK_CHARS = 2000;

export interface DaisyWalkthroughAudioSources {
  part1Url: string;
  part1FileName: string;
  part1Canonical: boolean;
  part1Unavailable: boolean;
  part2Url: string;
  part2FileName: string;
  part2Canonical: true;
  playOrder: readonly ['part1', 'part2'];
  revokePart1?: () => void;
}

export type DaisyVoiceResolution =
  | {
      kind: 'canonical-audio';
      audioUrl: string;
      revoke?: () => void;
    }
  | {
      kind: 'unavailable';
      text: string;
      reason: string;
    };

export interface DaisyCanonicalVoiceAdapter {
  readonly canonicalVoiceId: string;
  readonly canonicalReferenceAudioUrl: string;
  resolveWalkthroughSources(): Promise<DaisyWalkthroughAudioSources>;
  resolveUtterance(text: string): Promise<DaisyVoiceResolution>;
}

export interface DaisyCanonicalVoiceAdapterConfig {
  endpointUrl?: string;
  profileUrl?: string;
  part1AudioUrl?: string;
  part1Script?: string;
  fetchImpl?: typeof fetch;
  preferCommittedPart1?: boolean;
  clientLoader?: () => Promise<DaisyCanonicalVoiceClient>;
}

interface CanonicalSpeakPayload {
  ok?: unknown;
  code?: unknown;
  message?: unknown;
  profileId?: unknown;
  provider?: unknown;
  voiceId?: unknown;
  contentType?: unknown;
  audioBase64?: unknown;
  fallbackVoice?: unknown;
}

interface WavPcm {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  pcm: Uint8Array;
}

type DaisyCanonicalVoiceClientResult = {
  ok?: unknown;
  profileId?: unknown;
  provider?: unknown;
  voiceId?: unknown;
  sampleRateHz?: unknown;
  wavBytes?: ArrayBuffer;
  fallbackVoice?: unknown;
};

export interface DaisyCanonicalVoiceClient {
  speak(text: string): Promise<DaisyCanonicalVoiceClientResult>;
}

type DaisyCanonicalVoiceClientModule = {
  loadDaisyCanonicalVoiceClient(options: { apiBase: string; fetchImpl: typeof fetch }): Promise<DaisyCanonicalVoiceClient>;
};

function trimUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function fileNameFromUrl(url: string, fallback: string): string {
  try {
    const path = url.split('?')[0] ?? url;
    const name = path.substring(path.lastIndexOf('/') + 1);
    return name || fallback;
  } catch {
    return fallback;
  }
}

function unavailable(text: string, reason: string): DaisyVoiceResolution {
  return { kind: 'unavailable', text, reason };
}

async function describeSpeakFailure(response: Response): Promise<string> {
  try {
    const payload = (await response.clone().json()) as CanonicalSpeakPayload;
    if (typeof payload.code === 'string' && payload.code.trim()) {
      return `Canonical Daisy voice is unavailable (HTTP ${response.status} ${payload.code}).`;
    }
  } catch {
    // Empty or non-JSON error bodies still stay honest.
  }
  return `Canonical Daisy voice is unavailable (HTTP ${response.status}).`;
}

export function defaultDaisyVoiceSpeakUrl(
  hostname = typeof window === 'undefined' ? '' : window.location.hostname,
  isDev = Boolean(import.meta.env?.DEV)
): string {
  if (isDev && (hostname === 'localhost' || hostname === '127.0.0.1')) {
    return '/daisy-voice/speak';
  }
  return DAISY_CANONICAL_VOICE_SPEAK_URL;
}

export function chunkDaisySpeechText(text: string, maxChars = SPEAK_CHUNK_CHARS): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxChars) return [cleaned];

  const sentences = cleaned.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [cleaned];
  const chunks: string[] = [];
  let current = '';

  const pushCurrent = () => {
    const piece = current.trim();
    if (piece) chunks.push(piece);
    current = '';
  };

  for (const sentence of sentences) {
    const piece = sentence.trim();
    if (!piece) continue;
    if (piece.length > maxChars) {
      pushCurrent();
      for (let i = 0; i < piece.length; i += maxChars) {
        chunks.push(piece.slice(i, i + maxChars).trim());
      }
      continue;
    }
    const next = current ? `${current} ${piece}` : piece;
    if (next.length > maxChars) {
      pushCurrent();
      current = piece;
    } else {
      current = next;
    }
  }
  pushCurrent();
  return chunks.filter((chunk) => chunk.length > 0 && chunk.length <= MAX_SPEAK_CHARS);
}

function decodeBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(offset, offset + length));
}

function parseWav(bytes: Uint8Array): WavPcm | null {
  if (bytes.length < 44) return null;
  if (readAscii(bytes, 0, 4) !== 'RIFF' || readAscii(bytes, 8, 4) !== 'WAVE') return null;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 12;
  let sampleRate = 0;
  let channels = 0;
  let bitsPerSample = 0;
  let pcm: Uint8Array | null = null;

  while (offset + 8 <= bytes.length) {
    const chunkId = readAscii(bytes, offset, 4);
    const chunkSize = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;
    if (chunkId === 'fmt ') {
      channels = view.getUint16(dataStart + 2, true);
      sampleRate = view.getUint32(dataStart + 4, true);
      bitsPerSample = view.getUint16(dataStart + 14, true);
    } else if (chunkId === 'data') {
      pcm = bytes.subarray(dataStart, Math.min(bytes.length, dataStart + chunkSize));
    }
    offset = dataStart + chunkSize + (chunkSize % 2);
  }

  if (!pcm || !sampleRate || !channels || !bitsPerSample) return null;
  return { sampleRate, channels, bitsPerSample, pcm };
}

function encodeWav(parts: WavPcm[]): Uint8Array | null {
  if (parts.length === 0) return null;
  const first = parts[0];
  if (
    parts.some(
      (part) =>
        part.sampleRate !== first.sampleRate ||
        part.channels !== first.channels ||
        part.bitsPerSample !== first.bitsPerSample
    )
  ) {
    return null;
  }

  const pcmLength = parts.reduce((sum, part) => sum + part.pcm.length, 0);
  const bytes = new Uint8Array(44 + pcmLength);
  const view = new DataView(bytes.buffer);
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) bytes[offset + i] = text.charCodeAt(i);
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + pcmLength, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, first.channels, true);
  view.setUint32(24, first.sampleRate, true);
  const byteRate = (first.sampleRate * first.channels * first.bitsPerSample) / 8;
  view.setUint32(28, byteRate, true);
  view.setUint16(32, (first.channels * first.bitsPerSample) / 8, true);
  view.setUint16(34, first.bitsPerSample, true);
  writeAscii(36, 'data');
  view.setUint32(40, pcmLength, true);

  let cursor = 44;
  for (const part of parts) {
    bytes.set(part.pcm, cursor);
    cursor += part.pcm.length;
  }
  return bytes;
}

function blobUrlFromWav(bytes: Uint8Array): { audioUrl: string; revoke: () => void } {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: 'audio/wav' });
  const audioUrl = URL.createObjectURL(blob);
  return { audioUrl, revoke: () => URL.revokeObjectURL(audioUrl) };
}

function canonicalAudioFromPayload(payload: CanonicalSpeakPayload | null): Uint8Array | null {
  if (!payload || payload.ok !== true) return null;
  if (payload.fallbackVoice != null) return null;
  if (payload.voiceId !== DAISY_CANONICAL_VOICE_F4) return null;
  if (payload.profileId && payload.profileId !== DAISY_CANONICAL_VOICE_ID) return null;
  if (typeof payload.audioBase64 !== 'string' || payload.audioBase64.length === 0) return null;
  try {
    const bytes = decodeBase64(payload.audioBase64);
    return bytes.length > 44 ? bytes : null;
  } catch {
    return null;
  }
}

export class ConfigurableDaisyCanonicalVoiceAdapter implements DaisyCanonicalVoiceAdapter {
  public readonly canonicalVoiceId = DAISY_CANONICAL_VOICE_ID;
  public readonly canonicalReferenceAudioUrl = DAISY_CANONICAL_PART2_AUDIO_URL;
  private readonly endpointUrl: string;
  private readonly part1AudioUrl?: string;
  private readonly part1Script: string;
  private readonly fetchImpl: typeof fetch;
  private readonly preferCommittedPart1: boolean;
  private readonly clientLoader?: () => Promise<DaisyCanonicalVoiceClient>;
  private clientPromise: Promise<DaisyCanonicalVoiceClient> | null = null;
  private lastSpeakFailure = 'Canonical Daisy voice is unavailable.';

  constructor(config: DaisyCanonicalVoiceAdapterConfig = {}) {
    this.endpointUrl = trimUrl(config.endpointUrl) ?? defaultDaisyVoiceSpeakUrl();
    this.part1AudioUrl = trimUrl(config.part1AudioUrl);
    this.part1Script = (config.part1Script ?? DAISY_PART1_SCRIPT).trim();
    this.fetchImpl = config.fetchImpl ?? fetch.bind(globalThis);
    this.preferCommittedPart1 = config.preferCommittedPart1 ?? true;
    this.clientLoader = config.clientLoader;
  }

  private walkthroughSources(
    part1Url: string,
    part1Canonical: boolean,
    part1Unavailable: boolean,
    revokePart1?: () => void
  ): DaisyWalkthroughAudioSources {
    return {
      part1Url,
      part1FileName: fileNameFromUrl(part1Url, DAISY_CANONICAL_PART1_AUDIO_FILE),
      part1Canonical,
      part1Unavailable,
      part2Url: DAISY_CANONICAL_PART2_AUDIO_URL,
      part2FileName: DAISY_PART2_AUDIO_FILE,
      part2Canonical: true,
      playOrder: ['part1', 'part2'],
      revokePart1,
    };
  }

  private async committedPart1Available(url: string): Promise<boolean> {
    try {
      const response = await this.fetchImpl(url, { method: 'GET', cache: 'no-store' });
      if (!response.ok) return false;
      const contentType = response.headers.get('content-type') ?? '';
      if (contentType.includes('text/html')) return false;
      const bytes = new Uint8Array(await response.arrayBuffer());
      return bytes.length > 44 && String.fromCharCode(...bytes.subarray(0, 4)) === 'RIFF';
    } catch {
      return false;
    }
  }

  private async loadClient(): Promise<DaisyCanonicalVoiceClient> {
    if (!this.clientPromise) {
      this.clientPromise = (async () => {
        if (this.clientLoader) return this.clientLoader();
        const moduleUrl = `${DAISY_CANONICAL_VOICE_ORIGIN}/api/daisy/voice/client.mjs`;
        const clientModule = await import(/* @vite-ignore */ moduleUrl) as DaisyCanonicalVoiceClientModule;
        return clientModule.loadDaisyCanonicalVoiceClient({
          apiBase: DAISY_CANONICAL_VOICE_ORIGIN,
          fetchImpl: this.fetchImpl,
        });
      })().catch((error) => {
        this.clientPromise = null;
        this.lastSpeakFailure = error instanceof Error ? error.message : 'Canonical Daisy F4 client could not be loaded.';
        throw error;
      });
    }
    return this.clientPromise;
  }

  private async synthesizeText(text: string): Promise<Uint8Array | null> {
    const client = await this.loadClient();
    const result = await client.speak(text);
    if (result.ok !== true || result.fallbackVoice != null
      || result.profileId !== DAISY_CANONICAL_VOICE_ID
      || result.provider !== DAISY_CANONICAL_VOICE_PROVIDER
      || result.voiceId !== DAISY_CANONICAL_VOICE_F4
      || !(result.wavBytes instanceof ArrayBuffer)) {
      this.lastSpeakFailure = 'Canonical Daisy client returned a non-canonical or unavailable audio payload.';
      return null;
    }
    const bytes = new Uint8Array(result.wavBytes);
    const parsed = parseWav(bytes);
    if (!parsed || (result.sampleRateHz && parsed.sampleRate !== result.sampleRateHz)) {
      this.lastSpeakFailure = 'Canonical Daisy client returned invalid WAV audio.';
      return null;
    }
    this.lastSpeakFailure = '';
    return bytes;
  }

  public async resolveWalkthroughSources(): Promise<DaisyWalkthroughAudioSources> {
    if (this.part1AudioUrl) {
      return this.walkthroughSources(this.part1AudioUrl, true, false);
    }

    if (this.preferCommittedPart1) {
      const committed = await this.committedPart1Available(DAISY_CANONICAL_PART1_AUDIO_URL);
      if (committed) {
        return this.walkthroughSources(DAISY_CANONICAL_PART1_AUDIO_URL, true, false);
      }
    }

    try {
      const wav = await this.synthesizeText(this.part1Script);
      if (!wav) {
        return this.walkthroughSources('', false, true);
      }
      const created = blobUrlFromWav(wav);
      return this.walkthroughSources(created.audioUrl, true, false, created.revoke);
    } catch {
      return this.walkthroughSources('', false, true);
    }
  }

  public async resolveUtterance(text: string): Promise<DaisyVoiceResolution> {
    const cleaned = text.trim();
    if (!cleaned) {
      return unavailable(cleaned, 'Empty utterance.');
    }

    try {
      const wav = await this.synthesizeText(cleaned);
      if (!wav) {
        return unavailable(
          cleaned,
          `${this.lastSpeakFailure} Browser speech synthesis is not used.`
        );
      }
      const created = blobUrlFromWav(wav);
      return {
        kind: 'canonical-audio',
        audioUrl: created.audioUrl,
        revoke: created.revoke,
      };
    } catch {
      return unavailable(
        cleaned,
        `${this.lastSpeakFailure || 'Canonical Daisy F4 client could not be loaded.'} Browser speech synthesis is not used.`
      );
    }
  }
}

export function createDaisyCanonicalVoiceAdapter(
  config: DaisyCanonicalVoiceAdapterConfig = {}
): DaisyCanonicalVoiceAdapter {
  return new ConfigurableDaisyCanonicalVoiceAdapter(config);
}

export function readDaisyVoiceAdapterConfigFromEnv(
  env: Record<string, string | undefined> | undefined
): DaisyCanonicalVoiceAdapterConfig {
  return {
    endpointUrl: trimUrl(env?.VITE_DAISY_CANONICAL_VOICE_ENDPOINT),
    part1AudioUrl: trimUrl(env?.VITE_DAISY_WALKTHROUGH_PART1_AUDIO_URL),
  };
}
