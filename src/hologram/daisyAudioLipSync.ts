import type { VocalFeatures } from './HologramHuman3D';

export const IDLE_VOCAL_FEATURES: VocalFeatures = {
  jawOpen: 0,
  lipWidth: 0.45,
  vocalEnergy: 0,
};

export interface AnalysableAudioElement {
  paused: boolean;
  ended: boolean;
}

export function isAudioElementPlaying(
  audio: AnalysableAudioElement | null | undefined
): boolean {
  return Boolean(audio && !audio.paused && !audio.ended);
}

export function vocalFeaturesFromTimeDomain(
  samples: ArrayLike<number>
): VocalFeatures {
  if (!samples.length) return IDLE_VOCAL_FEATURES;

  let sumSquares = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const centered = (Number(samples[i]) - 128) / 128;
    sumSquares += centered * centered;
  }
  const rms = Math.sqrt(sumSquares / samples.length);
  if (rms < 0.018) return IDLE_VOCAL_FEATURES;

  const jawOpen = Math.max(0, Math.min(1, rms * 3.4));
  const lipWidth = Math.max(0.32, Math.min(0.72, 0.4 + rms * 0.9));
  return {
    jawOpen,
    lipWidth,
    vocalEnergy: jawOpen,
  };
}

export interface DaisyAudioAnalyserHandle {
  sample: () => VocalFeatures;
  resume: () => Promise<void>;
  disconnect: () => void;
}

/**
 * Route a media element through a Web Audio analyser so mouth motion can follow
 * the actual playing waveform. The element is always connected through to the
 * destination so attaching the analyser does not mute playback.
 */
export function attachAudioAnalyser(
  audio: HTMLAudioElement
): DaisyAudioAnalyserHandle | null {
  if (typeof window === 'undefined') return null;
  const AudioContextCtor =
    window.AudioContext ||
    (window as typeof window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioContextCtor) return null;

  try {
    const context = new AudioContextCtor();
    const source = context.createMediaElementSource(audio);
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.35;
    source.connect(analyser);
    analyser.connect(context.destination);
    const samples = new Uint8Array(analyser.fftSize);

    return {
      sample: () => {
        if (!isAudioElementPlaying(audio)) return IDLE_VOCAL_FEATURES;
        analyser.getByteTimeDomainData(samples);
        return vocalFeaturesFromTimeDomain(samples);
      },
      resume: async () => {
        if (context.state === 'suspended') {
          await context.resume();
        }
      },
      disconnect: () => {
        try {
          source.disconnect();
          analyser.disconnect();
        } catch {
          // ignore
        }
        void context.close();
      },
    };
  } catch {
    return null;
  }
}
