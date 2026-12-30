/**
 * Authoritative Daisy backend adapter.
 * Codes against Full-Build docs/contracts/DAISY_SESSION_PROTOCOL.md
 * (WSS /api/daisy/session) with HTTP POST /api/daisy/chat as a same-backend
 * fallback. Never calls an external LLM. Never substitutes the regex page guide
 * as if it were Daisy.
 */

import { DAISY_UNAVAILABLE_MESSAGE } from './types';

export const DEFAULT_DAISY_BACKEND_ORIGIN = 'https://solvex-kinetic-120-clone.onrender.com';

export interface DaisyChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

export type DaisyTurnResult =
  | {
      ok: true;
      text: string;
      audioBytes: Uint8Array | null;
      voiceUnavailable: boolean;
      scope: string | null;
      transport: 'websocket' | 'http-chat';
    }
  | {
      ok: false;
      text: typeof DAISY_UNAVAILABLE_MESSAGE;
      reason: string;
      code: string;
    };

export interface DaisySessionAdapterConfig {
  backendOrigin?: string;
  fetchImpl?: typeof fetch;
  webSocketImpl?: typeof WebSocket;
  connectTimeoutMs?: number;
  turnTimeoutMs?: number;
}

interface SessionHello {
  type: 'session';
  sessionId: string;
  state: string;
  scope?: string;
}

export class DaisySessionAdapter {
  private readonly backendOrigin: string;
  private readonly fetchImpl: typeof fetch;
  private readonly webSocketImpl?: typeof WebSocket;
  private readonly connectTimeoutMs: number;
  private readonly turnTimeoutMs: number;
  private socket: WebSocket | null = null;
  private sessionId: string | null = null;
  private history: DaisyChatHistoryItem[] = [];
  private turnSeq = 0;

  constructor(config: DaisySessionAdapterConfig = {}) {
    this.backendOrigin = (config.backendOrigin ?? DEFAULT_DAISY_BACKEND_ORIGIN).replace(/\/$/, '');
    this.fetchImpl = config.fetchImpl ?? fetch;
    this.webSocketImpl = config.webSocketImpl;
    this.connectTimeoutMs = config.connectTimeoutMs ?? 4000;
    this.turnTimeoutMs = config.turnTimeoutMs ?? 45000;
  }

  public getHistory(): DaisyChatHistoryItem[] {
    return this.history.slice();
  }

  public resetHistory(): void {
    this.history = [];
  }

  public interrupt(): void {
    this.sendJson({ type: 'interrupt' });
  }

  public disconnect(): void {
    try {
      this.socket?.close();
    } catch {
      // ignore
    }
    this.socket = null;
    this.sessionId = null;
  }

  public async probe(): Promise<{ available: boolean; reason: string }> {
    try {
      const response = await this.fetchImpl(`${this.backendOrigin}/api/daisy/guide`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (response.ok) return { available: true, reason: 'Public Daisy guide responded.' };
      return {
        available: false,
        reason: `Daisy guide returned HTTP ${response.status}.`,
      };
    } catch {
      return { available: false, reason: 'Daisy backend could not be reached.' };
    }
  }

  public async sendTurn(text: string): Promise<DaisyTurnResult> {
    const prompt = text.trim();
    if (!prompt) {
      return unavailable('EMPTY_TURN', 'Empty turns are not sent.');
    }

    const wsResult = await this.sendTurnOverWebSocket(prompt);
    if (wsResult.ok) {
      this.remember(prompt, wsResult.text);
      return wsResult;
    }

    const httpResult = await this.sendTurnOverHttp(prompt);
    if (httpResult.ok) {
      this.remember(prompt, httpResult.text);
      return httpResult;
    }

    return unavailable(
      httpResult.code || wsResult.code,
      `${wsResult.reason} ${httpResult.reason}`.trim()
    );
  }

  private remember(user: string, assistant: string): void {
    this.history.push({ role: 'user', content: user });
    this.history.push({ role: 'assistant', content: assistant });
    if (this.history.length > 20) this.history = this.history.slice(-20);
  }

  private async sendTurnOverWebSocket(prompt: string): Promise<DaisyTurnResult> {
    const SocketCtor = this.webSocketImpl ?? (typeof WebSocket !== 'undefined' ? WebSocket : undefined);
    if (!SocketCtor) {
      return unavailable('WEBSOCKET_UNAVAILABLE', 'WebSocket is not available in this environment.');
    }

    try {
      await this.ensureSocket(SocketCtor);
    } catch (error) {
      return unavailable(
        'SESSION_CONNECT_FAILED',
        error instanceof Error ? error.message : 'Daisy session WebSocket failed to connect.'
      );
    }

    const socket = this.socket;
    if (!socket) {
      return unavailable('SESSION_CONNECT_FAILED', 'Daisy session socket is not open.');
    }

    this.sendJson({ type: 'listen' });
    this.sendJson({ type: 'prompt', text: prompt });

    return await new Promise<DaisyTurnResult>((resolve) => {
      const chunks: Uint8Array[] = [];
      let text: string | null = null;
      let voiceUnavailable = false;
      let scope: string | null = null;
      const timer = setTimeout(() => {
        cleanup();
        resolve(unavailable('SESSION_TIMEOUT', 'Daisy session timed out.'));
      }, this.turnTimeoutMs);

      const onMessage = (event: MessageEvent) => {
        const payload = parseJson(event.data);
        if (!payload || typeof payload !== 'object') return;
        const frame = payload as Record<string, unknown>;
        if (frame.type === 'text' && typeof frame.text === 'string') {
          text = frame.text;
          scope = typeof frame.scope === 'string' ? frame.scope : scope;
        } else if (frame.type === 'audio_chunk' && typeof frame.audioBase64 === 'string') {
          if (!isCanonicalF4Chunk(frame)) {
            voiceUnavailable = true;
          } else {
            chunks.push(decodeBase64(frame.audioBase64));
          }
        } else if (frame.type === 'voice_unavailable') {
          voiceUnavailable = true;
        } else if (frame.type === 'error') {
          cleanup();
          resolve(
            unavailable(
              typeof frame.code === 'string' ? frame.code : 'SESSION_ERROR',
              typeof frame.message === 'string' ? frame.message : 'Daisy session error.'
            )
          );
        } else if (frame.type === 'audio_end' || (frame.type === 'state' && frame.state === 'idle' && text)) {
          cleanup();
          if (!text) {
            resolve(unavailable('SESSION_EMPTY_REPLY', 'Daisy session returned no text.'));
            return;
          }
          resolve({
            ok: true,
            text,
            audioBytes: chunks.length ? concatBytes(chunks) : null,
            voiceUnavailable: voiceUnavailable || chunks.length === 0,
            scope,
            transport: 'websocket',
          });
        }
      };

      const onClose = () => {
        cleanup();
        if (text) {
          resolve({
            ok: true,
            text,
            audioBytes: chunks.length ? concatBytes(chunks) : null,
            voiceUnavailable: voiceUnavailable || chunks.length === 0,
            scope,
            transport: 'websocket',
          });
        } else {
          resolve(unavailable('SESSION_CLOSED', 'Daisy session closed before a reply.'));
        }
      };

      const cleanup = () => {
        clearTimeout(timer);
        socket.removeEventListener('message', onMessage);
        socket.removeEventListener('close', onClose);
      };

      socket.addEventListener('message', onMessage);
      socket.addEventListener('close', onClose);
    });
  }

  private async ensureSocket(SocketCtor: typeof WebSocket): Promise<void> {
    if (this.socket && this.socket.readyState === SocketCtor.OPEN) return;
    this.disconnect();
    const wsUrl = this.backendOrigin.replace(/^http/, 'ws') + '/api/daisy/session';
    const resume = this.sessionId ? `?sessionId=${encodeURIComponent(this.sessionId)}` : '';
    const socket = new SocketCtor(wsUrl + resume);
    this.socket = socket;

    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error('Daisy session connect timed out.'));
      }, this.connectTimeoutMs);
      socket.addEventListener('open', () => {
        // Hello may arrive after open; resolve on open and capture session id from hello.
      });
      socket.addEventListener('message', (event) => {
        const payload = parseJson(event.data) as SessionHello | null;
        if (payload?.type === 'session' && payload.sessionId) {
          this.sessionId = payload.sessionId;
          clearTimeout(timer);
          resolve();
        }
      });
      socket.addEventListener('error', () => {
        clearTimeout(timer);
        reject(new Error('Daisy session WebSocket error.'));
      });
      socket.addEventListener('close', () => {
        clearTimeout(timer);
        reject(new Error('Daisy session WebSocket closed during connect.'));
      });
    });
  }

  private async sendTurnOverHttp(prompt: string): Promise<DaisyTurnResult> {
    try {
      const response = await this.fetchImpl(`${this.backendOrigin}/api/daisy/chat`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt,
          history: this.history,
        }),
        cache: 'no-store',
      });
      const payload = (await response.json().catch(() => null)) as
        | {
            success?: boolean;
            text?: string;
            scope?: string;
            code?: string;
            message?: string;
          }
        | null;
      if (!response.ok || !payload?.success || typeof payload.text !== 'string' || !payload.text.trim()) {
        return unavailable(
          payload?.code ?? `HTTP_${response.status}`,
          payload?.message ?? `Daisy chat returned HTTP ${response.status}.`
        );
      }
      return {
        ok: true,
        text: payload.text.trim(),
        audioBytes: null,
        voiceUnavailable: true,
        scope: payload.scope ?? null,
        transport: 'http-chat',
      };
    } catch {
      return unavailable('HTTP_CHAT_FAILED', 'Daisy chat could not be reached.');
    }
  }

  private sendJson(payload: Record<string, unknown>): void {
    if (!this.socket || this.socket.readyState !== 1) return;
    this.turnSeq += 1;
    this.socket.send(JSON.stringify(payload));
  }
}

function unavailable(code: string, reason: string): DaisyTurnResult {
  return {
    ok: false,
    text: DAISY_UNAVAILABLE_MESSAGE,
    reason,
    code,
  };
}

function parseJson(data: unknown): unknown {
  if (typeof data !== 'string') return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

function decodeBase64(value: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(value, 'base64'));
  }
  const binary = atob(value);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
  return out;
}

function isCanonicalF4Chunk(frame: Record<string, unknown>): boolean {
  if (frame.fallbackVoice != null) return false;
  if (frame.voiceId != null && frame.voiceId !== 'F4') return false;
  if (
    typeof frame.contentType === 'string' &&
    frame.contentType.length > 0 &&
    !frame.contentType.includes('wav')
  ) {
    return false;
  }
  return true;
}

function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

export function readDaisyBackendOriginFromEnv(
  env: Record<string, string | undefined> | undefined
): string {
  const configured = env?.VITE_DAISY_BACKEND_ORIGIN?.trim();
  return configured || DEFAULT_DAISY_BACKEND_ORIGIN;
}

export function createDaisySessionAdapter(
  config: DaisySessionAdapterConfig = {}
): DaisySessionAdapter {
  return new DaisySessionAdapter(config);
}
