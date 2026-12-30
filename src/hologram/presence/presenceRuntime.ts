/**
 * DAISY_PRESENCE_AWARENESS runtime.
 * Wires sensors, VAD, vision, speech-intent fusion, and the conversation state machine.
 * Deterministic tick() supports simulated tests. Live sensors stay in the browser layer.
 */

import { DaisyConversationStateMachine } from './conversationStateMachine';
import { DaisyVad } from './vad';
import { fuseSpeechIntent, attentionDetected } from './speechIntentFusion';
import { hologramTargetFromPresence, type HologramPresenceTarget } from './hologramBehavior';
import { PresenceDiagnostics } from './diagnostics';
import type { VisionProvider } from './visionProvider';
import type {
  DaisyConversationState,
  RgbaFrame,
  VadFrameResult,
  VisionFrameResult,
} from './types';

export interface PresenceRuntimeConfig {
  vision: VisionProvider;
  daisyScreenX?: number;
}

export interface PresenceTickInput {
  nowMs: number;
  frame?: RgbaFrame | null;
  audio?: {
    samples: ArrayLike<number>;
    sampleRate: number;
    daisyPlaybackActive: boolean;
    daisyPlaybackEnergy: number;
  } | null;
  autoConversation: boolean;
  pushToTalk: boolean;
  cameraEnabled: boolean;
  micEnabled: boolean;
}

export interface PresenceTickResult {
  state: DaisyConversationState;
  vision: VisionFrameResult | null;
  vad: VadFrameResult | null;
  hologram: HologramPresenceTarget;
  speechIntentReason: string;
  lookingAlone: boolean;
  ambiguousSpeakers: boolean;
  bargeIn: boolean;
  endpoint: boolean;
  stateProcessingMs: number;
}

export class DaisyPresenceRuntime {
  public readonly machine = new DaisyConversationStateMachine();
  public readonly vad = new DaisyVad();
  public readonly diagnostics = new PresenceDiagnostics();
  private readonly vision: VisionProvider;
  private daisyScreenX: number;
  private lastVision: VisionFrameResult | null = null;
  private lastVad: VadFrameResult | null = null;
  private partnerTrackId: string | null = null;
  private started = false;

  constructor(config: PresenceRuntimeConfig) {
    this.vision = config.vision;
    this.daisyScreenX = config.daisyScreenX ?? 0.8;
  }

  public async start(): Promise<void> {
    await this.vision.start();
    this.started = true;
    this.machine.dispatch({ type: 'ENABLE', nowMs: 0 });
  }

  public stop(): void {
    this.vision.stop();
    this.vad.reset();
    this.started = false;
    this.lastVision = null;
    this.lastVad = null;
    this.partnerTrackId = null;
    this.machine.dispatch({ type: 'DISABLE', nowMs: Date.now() });
  }

  public setDaisyScreenX(x: number): void {
    this.daisyScreenX = x;
  }

  public async tick(input: PresenceTickInput): Promise<PresenceTickResult> {
    const started = nowMs();
    if (!this.started) {
      await this.start();
    }

    if (input.cameraEnabled && input.frame) {
      this.lastVision = await this.vision.processFrame(input.frame);
    } else if (!input.cameraEnabled) {
      this.lastVision = null;
    }

    if (input.micEnabled && input.audio) {
      this.lastVad = this.vad.process({
        samples: input.audio.samples,
        sampleRate: input.audio.sampleRate,
        timestampMs: input.nowMs,
        daisyPlaybackActive: input.audio.daisyPlaybackActive,
        daisyPlaybackEnergy: input.audio.daisyPlaybackEnergy,
      });
    } else if (!input.micEnabled) {
      this.lastVad = null;
    }

    const snapshot = this.machine.snapshot();
    const faces = this.lastVision?.faces ?? [];
    if (faces.length > 0) {
      this.machine.dispatch({
        type: 'PRESENCE',
        nowMs: input.nowMs,
        confidence: faces[0].presenceConfidence,
      });
    } else if (input.cameraEnabled && this.lastVision) {
      this.machine.dispatch({ type: 'PRESENCE_LOST', nowMs: input.nowMs });
    }

    const attention = attentionDetected(this.lastVision);
    if (attention.looking) {
      this.machine.dispatch({
        type: 'ATTENTION',
        nowMs: input.nowMs,
        confidence: attention.confidence,
      });
    } else if (faces.length > 0) {
      this.machine.dispatch({ type: 'ATTENTION_LOST', nowMs: input.nowMs });
    }

    const intent = fuseSpeechIntent({
      vision: this.lastVision,
      vad: this.lastVad,
      autoConversation: input.autoConversation,
      alreadyConversing: snapshot.conversationActive,
      previousPartnerId: this.partnerTrackId,
      pushToTalk: input.pushToTalk,
    });
    this.partnerTrackId = intent.partnerTrackId;

    if (intent.ambiguousSpeakers) {
      this.machine.dispatch({
        type: 'TICK',
        nowMs: input.nowMs,
      });
    } else if (intent.detected && !intent.lookingAlone) {
      this.machine.dispatch({
        type: 'SPEECH_INTENT',
        nowMs: input.nowMs,
        confidence: intent.confidence,
        partnerTrackId: intent.partnerTrackId,
      });
      if (input.autoConversation || input.pushToTalk || snapshot.conversationActive) {
        this.machine.dispatch({
          type: input.pushToTalk ? 'PUSH_TO_TALK' : 'LISTEN_START',
          nowMs: input.nowMs,
        });
      }
    }

    if (input.pushToTalk && this.machine.snapshot().state !== 'LISTENING') {
      this.machine.dispatch({ type: 'PUSH_TO_TALK', nowMs: input.nowMs });
    }

    if (this.lastVad?.endpoint && this.machine.snapshot().state === 'LISTENING') {
      this.machine.dispatch({ type: 'UTTERANCE_ENDPOINT', nowMs: input.nowMs });
    }

    if (
      this.lastVad?.bargeIn &&
      (this.machine.snapshot().state === 'RESPONDING' ||
        this.machine.snapshot().state === 'PROCESSING')
    ) {
      this.machine.dispatch({ type: 'BARGE_IN', nowMs: input.nowMs });
    }

    this.machine.dispatch({ type: 'TICK', nowMs: input.nowMs });

    const next = this.machine.snapshot();
    const partner =
      faces.find((face) => face.trackId === this.partnerTrackId) ?? faces[0] ?? null;
    const hologram = hologramTargetFromPresence({
      state: next.state,
      partner,
      daisyScreenX: this.daisyScreenX,
    });

    const stateProcessingMs = nowMs() - started;
    this.diagnostics.record('state', stateProcessingMs);
    this.diagnostics.recordFrame(input.nowMs);

    return {
      state: next.state,
      vision: this.lastVision,
      vad: this.lastVad,
      hologram,
      speechIntentReason: intent.reason,
      lookingAlone: intent.lookingAlone,
      ambiguousSpeakers: intent.ambiguousSpeakers,
      bargeIn: Boolean(this.lastVad?.bargeIn),
      endpoint: Boolean(this.lastVad?.endpoint),
      stateProcessingMs,
    };
  }
}

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}
