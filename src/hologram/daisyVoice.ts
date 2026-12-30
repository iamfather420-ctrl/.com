/**
 * Daisy Haminja canonical voice adapter.
 *
 * Owner rule: one canonical voice on every surface. That voice is the recorded
 * walkthrough Part 2 WAV. Part 1 currently plays a different recording and is
 * not canonical. Dynamic replies must never fall back to browser speechSynthesis
 * or any other substitute voice.
 *
 * A future Full-Build canonical-voice endpoint can plug in through this adapter
 * by setting VITE_DAISY_CANONICAL_VOICE_ENDPOINT. No paid TTS provider or
 * credential is used here.
 */

export const DAISY_CANONICAL_VOICE_ID = 'daisy-haminja-part2-recorded';

export const DAISY_PART1_AUDIO_FILE = 'daisy_part1_matched.mp3';
export const DAISY_PART2_AUDIO_FILE =
  'for-those-of-you-visiting-to-explore-a-ttsmaker.app_3aacebb3.wav';

export const DAISY_DEFAULT_PART1_AUDIO_URL = `/assets/aistudio/${DAISY_PART1_AUDIO_FILE}`;
export const DAISY_CANONICAL_PART2_AUDIO_URL = `/assets/aistudio/${DAISY_PART2_AUDIO_FILE}`;

export const DAISY_VOICE_UNAVAILABLE_LABEL = 'Voice unavailable';
export const DAISY_PART1_NONCANONICAL_NOTICE =
  'Part 1 is playing a non-canonical recording while Daisy’s canonical Part 2 voice replacement is pending.';

export interface DaisyWalkthroughAudioSources {
  part1Url: string;
  part1FileName: string;
  part1Canonical: boolean;
  part1PendingCanonicalReplacement: boolean;
  part2Url: string;
  part2FileName: string;
  part2Canonical: true;
  playOrder: readonly ['part1', 'part2'];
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
  part1AudioUrl?: string;
  part1IsCanonicalReplacement?: boolean;
  fetchImpl?: typeof fetch;
}

interface CanonicalVoiceEndpointPayload {
  canonicalVoiceId?: unknown;
  walkthroughPart1AudioUrl?: unknown;
  walkthroughPart2AudioUrl?: unknown;
  audioUrl?: unknown;
  url?: unknown;
}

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

function defaultWalkthroughSources(
  part1Url = DAISY_DEFAULT_PART1_AUDIO_URL,
  part1Canonical = false
): DaisyWalkthroughAudioSources {
  return {
    part1Url,
    part1FileName: fileNameFromUrl(part1Url, DAISY_PART1_AUDIO_FILE),
    part1Canonical,
    part1PendingCanonicalReplacement: !part1Canonical,
    part2Url: DAISY_CANONICAL_PART2_AUDIO_URL,
    part2FileName: DAISY_PART2_AUDIO_FILE,
    part2Canonical: true,
    playOrder: ['part1', 'part2'],
  };
}

async function readEndpointPayload(
  response: Response
): Promise<CanonicalVoiceEndpointPayload | null> {
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) return null;
  try {
    const payload = (await response.json()) as CanonicalVoiceEndpointPayload;
    return payload && typeof payload === 'object' ? payload : null;
  } catch {
    return null;
  }
}

function audioUrlFromPayload(payload: CanonicalVoiceEndpointPayload | null): string | undefined {
  return trimUrl(payload?.audioUrl) ?? trimUrl(payload?.url);
}

export class ConfigurableDaisyCanonicalVoiceAdapter implements DaisyCanonicalVoiceAdapter {
  public readonly canonicalVoiceId = DAISY_CANONICAL_VOICE_ID;
  public readonly canonicalReferenceAudioUrl = DAISY_CANONICAL_PART2_AUDIO_URL;
  private readonly endpointUrl?: string;
  private readonly part1AudioUrl?: string;
  private readonly part1IsCanonicalReplacement: boolean;
  private readonly fetchImpl: typeof fetch;

  constructor(config: DaisyCanonicalVoiceAdapterConfig = {}) {
    this.endpointUrl = trimUrl(config.endpointUrl);
    this.part1AudioUrl = trimUrl(config.part1AudioUrl);
    this.part1IsCanonicalReplacement = Boolean(
      this.part1AudioUrl && config.part1IsCanonicalReplacement
    );
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  public async resolveWalkthroughSources(): Promise<DaisyWalkthroughAudioSources> {
    const configuredPart1 = this.part1AudioUrl;
    let sources = defaultWalkthroughSources(
      configuredPart1 ?? DAISY_DEFAULT_PART1_AUDIO_URL,
      this.part1IsCanonicalReplacement
    );

    if (!this.endpointUrl) {
      return sources;
    }

    try {
      const response = await this.fetchImpl(this.endpointUrl, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (!response.ok) return sources;
      const payload = await readEndpointPayload(response);
      const endpointPart1 = trimUrl(payload?.walkthroughPart1AudioUrl);
      const endpointPart2 = trimUrl(payload?.walkthroughPart2AudioUrl);

      if (endpointPart1) {
        sources = {
          ...sources,
          part1Url: endpointPart1,
          part1FileName: fileNameFromUrl(endpointPart1, DAISY_PART1_AUDIO_FILE),
          part1Canonical: true,
          part1PendingCanonicalReplacement: false,
        };
      }

      // Part 2 remains the canonical reference unless the endpoint supplies a
      // replacement URL for that same canonical recording.
      if (endpointPart2) {
        sources = {
          ...sources,
          part2Url: endpointPart2,
          part2FileName: fileNameFromUrl(endpointPart2, DAISY_PART2_AUDIO_FILE),
          part2Canonical: true,
        };
      }
    } catch {
      return sources;
    }

    return sources;
  }

  public async resolveUtterance(text: string): Promise<DaisyVoiceResolution> {
    const cleaned = text.trim();
    if (!cleaned) {
      return {
        kind: 'unavailable',
        text: cleaned,
        reason: 'Empty utterance.',
      };
    }

    if (!this.endpointUrl) {
      return {
        kind: 'unavailable',
        text: cleaned,
        reason:
          'No canonical Daisy audio is available for this reply. Browser speech synthesis is not used.',
      };
    }

    try {
      const response = await this.fetchImpl(this.endpointUrl, {
        method: 'POST',
        headers: {
          Accept: 'audio/wav, audio/mpeg, audio/*, application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: cleaned,
          canonicalVoiceId: this.canonicalVoiceId,
        }),
        cache: 'no-store',
      });

      if (!response.ok) {
        return {
          kind: 'unavailable',
          text: cleaned,
          reason: `Canonical voice endpoint returned HTTP ${response.status}.`,
        };
      }

      const contentType = response.headers.get('content-type') ?? '';
      if (contentType.startsWith('audio/')) {
        const blob = await response.blob();
        if (blob.size === 0) {
          return {
            kind: 'unavailable',
            text: cleaned,
            reason: 'Canonical voice endpoint returned empty audio.',
          };
        }
        const audioUrl = URL.createObjectURL(blob);
        return {
          kind: 'canonical-audio',
          audioUrl,
          revoke: () => URL.revokeObjectURL(audioUrl),
        };
      }

      const payload = await readEndpointPayload(response);
      const audioUrl = audioUrlFromPayload(payload);
      if (!audioUrl) {
        return {
          kind: 'unavailable',
          text: cleaned,
          reason: 'Canonical voice endpoint did not return audio in Daisy’s voice.',
        };
      }

      return { kind: 'canonical-audio', audioUrl };
    } catch {
      return {
        kind: 'unavailable',
        text: cleaned,
        reason: 'Canonical voice audio could not be loaded.',
      };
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
    part1IsCanonicalReplacement:
      env?.VITE_DAISY_WALKTHROUGH_PART1_IS_CANONICAL?.trim() === 'true',
  };
}
