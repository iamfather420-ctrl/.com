/**
 * First-party voice activity detection.
 * Energy + spectral features, onset/endpoint, think-pause tolerance,
 * playback-aware mic gating, and barge-in.
 */

import { spectrumFeatures } from './fft';
import type { VadFrameInput, VadFrameResult, VadEventKind } from './types';
import { clamp01 } from './types';

export interface VadConfig {
  speechRmsThreshold: number;
  silenceRmsThreshold: number;
  onsetHoldMs: number;
  endpointSilenceMs: number;
  thinkPauseMs: number;
  coughMaxMs: number;
  bargeInRmsThreshold: number;
  bargeInHoldMs: number;
  playbackGateMargin: number;
  noiseFlatnessThreshold: number;
  speechBandMinRatio: number;
}

export const DEFAULT_VAD_CONFIG: VadConfig = {
  speechRmsThreshold: 0.045,
  silenceRmsThreshold: 0.022,
  onsetHoldMs: 80,
  endpointSilenceMs: 1100,
  thinkPauseMs: 700,
  coughMaxMs: 180,
  bargeInRmsThreshold: 0.07,
  bargeInHoldMs: 120,
  playbackGateMargin: 0.035,
  noiseFlatnessThreshold: 0.62,
  speechBandMinRatio: 0.45,
};

export function rmsOf(samples: ArrayLike<number>): number {
  if (!samples.length) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const v = Number(samples[i]);
    sum += v * v;
  }
  return Math.sqrt(sum / samples.length);
}

export function zeroCrossingRate(samples: ArrayLike<number>): number {
  if (samples.length < 2) return 0;
  let crossings = 0;
  let prev = Number(samples[0]);
  for (let i = 1; i < samples.length; i += 1) {
    const cur = Number(samples[i]);
    if ((prev >= 0 && cur < 0) || (prev < 0 && cur >= 0)) crossings += 1;
    prev = cur;
  }
  return crossings / (samples.length - 1);
}

export class DaisyVad {
  private readonly config: VadConfig;
  private speaking = false;
  private onsetCandidateSince: number | null = null;
  private silenceSince: number | null = null;
  private speechStartedAt: number | null = null;
  private bargeCandidateSince: number | null = null;
  private lastTimestampMs = 0;

  constructor(config: Partial<VadConfig> = {}) {
    this.config = { ...DEFAULT_VAD_CONFIG, ...config };
  }

  public reset(): void {
    this.speaking = false;
    this.onsetCandidateSince = null;
    this.silenceSince = null;
    this.speechStartedAt = null;
    this.bargeCandidateSince = null;
    this.lastTimestampMs = 0;
  }

  public process(input: VadFrameInput): VadFrameResult {
    const { samples, sampleRate, timestampMs } = input;
    this.lastTimestampMs = timestampMs;
    const rms = rmsOf(samples);
    const zcr = zeroCrossingRate(samples);
    const spectrum = spectrumFeatures(samples, sampleRate);

    const noiseLike =
      rms >= this.config.silenceRmsThreshold &&
      spectrum.flatness >= this.config.noiseFlatnessThreshold;
    const speechLike =
      rms >= this.config.speechRmsThreshold &&
      !noiseLike &&
      spectrum.speechBandRatio >= this.config.speechBandMinRatio &&
      spectrum.centroidHz >= 80 &&
      spectrum.centroidHz <= 3800;

    const playbackGated =
      input.daisyPlaybackActive &&
      rms < input.daisyPlaybackEnergy + this.config.playbackGateMargin &&
      rms < this.config.bargeInRmsThreshold;

    let bargeIn = false;
    if (input.daisyPlaybackActive && rms >= this.config.bargeInRmsThreshold && speechLike) {
      if (this.bargeCandidateSince === null) this.bargeCandidateSince = timestampMs;
      if (timestampMs - this.bargeCandidateSince >= this.config.bargeInHoldMs) {
        bargeIn = true;
      }
    } else {
      this.bargeCandidateSince = null;
    }

    const gatedSpeech = speechLike && !playbackGated;
    let onset = false;
    let endpoint = false;
    let thinkPause = false;
    let coughLike = false;

    if (gatedSpeech) {
      this.silenceSince = null;
      if (!this.speaking) {
        if (this.onsetCandidateSince === null) this.onsetCandidateSince = timestampMs;
        if (timestampMs - this.onsetCandidateSince >= this.config.onsetHoldMs) {
          this.speaking = true;
          this.speechStartedAt = this.onsetCandidateSince;
          onset = true;
        }
      }
    } else {
      this.onsetCandidateSince = null;
      if (this.speaking) {
        if (this.silenceSince === null) this.silenceSince = timestampMs;
        const silentFor = timestampMs - this.silenceSince;
        const spokenFor =
          this.speechStartedAt === null ? 0 : this.silenceSince - this.speechStartedAt;
        if (
          spokenFor > 0 &&
          spokenFor <= this.config.coughMaxMs &&
          zcr > 0.18 &&
          silentFor >= 40
        ) {
          coughLike = true;
          this.speaking = false;
          this.speechStartedAt = null;
          this.silenceSince = null;
        } else if (silentFor < this.config.thinkPauseMs) {
          thinkPause = rms < this.config.silenceRmsThreshold;
        } else if (silentFor >= this.config.endpointSilenceMs) {
          this.speaking = false;
          endpoint = true;
          this.speechStartedAt = null;
          this.silenceSince = null;
        } else if (silentFor >= this.config.thinkPauseMs) {
          thinkPause = true;
        }
      }
    }

    let event: VadEventKind = 'silence';
    if (bargeIn) event = 'barge-in';
    else if (playbackGated && input.daisyPlaybackActive) event = 'playback-gated';
    else if (coughLike) event = 'cough';
    else if (onset) event = 'onset';
    else if (endpoint) event = 'endpoint';
    else if (thinkPause) event = 'think-pause';
    else if (this.speaking) event = 'speech';
    else if (noiseLike) event = 'noise';

    const confidence = clamp01(
      (this.speaking || onset ? 0.45 : 0.1) +
        spectrum.speechBandRatio * 0.35 +
        Math.min(0.2, rms * 2) -
        (noiseLike ? 0.25 : 0)
    );

    return {
      timestampMs,
      rms,
      zeroCrossingRate: zcr,
      spectralCentroidHz: spectrum.centroidHz,
      spectralFlatness: spectrum.flatness,
      speechBandRatio: spectrum.speechBandRatio,
      speaking: this.speaking,
      onset,
      endpoint,
      thinkPause,
      coughLike,
      noiseLike,
      playbackGated,
      bargeIn,
      event,
      confidence,
    };
  }
}

export function generateTone(options: {
  sampleRate: number;
  durationMs: number;
  frequencyHz: number;
  amplitude: number;
}): Float32Array {
  const count = Math.max(1, Math.round((options.sampleRate * options.durationMs) / 1000));
  const out = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    out[i] =
      options.amplitude *
      Math.sin((2 * Math.PI * options.frequencyHz * i) / options.sampleRate);
  }
  return out;
}

export function generateNoise(options: {
  sampleRate: number;
  durationMs: number;
  amplitude: number;
  seed?: number;
}): Float32Array {
  const count = Math.max(1, Math.round((options.sampleRate * options.durationMs) / 1000));
  const out = new Float32Array(count);
  let seed = options.seed ?? 1;
  for (let i = 0; i < count; i += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    out[i] = ((seed / 0xffffffff) * 2 - 1) * options.amplitude;
  }
  return out;
}

export function generateSilence(sampleRate: number, durationMs: number): Float32Array {
  return new Float32Array(Math.max(1, Math.round((sampleRate * durationMs) / 1000)));
}

/** Split a buffer into hop-sized frames for deterministic VAD tests. */
export function framesFromBuffer(
  samples: Float32Array,
  sampleRate: number,
  frameMs: number,
  startMs: number
): Array<{ samples: Float32Array; timestampMs: number }> {
  const frameSize = Math.max(1, Math.round((sampleRate * frameMs) / 1000));
  const frames: Array<{ samples: Float32Array; timestampMs: number }> = [];
  for (let offset = 0; offset + frameSize <= samples.length; offset += frameSize) {
    frames.push({
      samples: samples.subarray(offset, offset + frameSize),
      timestampMs: startMs + (offset / sampleRate) * 1000,
    });
  }
  return frames;
}
