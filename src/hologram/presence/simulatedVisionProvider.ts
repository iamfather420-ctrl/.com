/**
 * Deterministic simulated vision provider for unit tests.
 * Distinct from real-device camera checks.
 */

import type { VisionProvider } from './visionProvider';
import type { FaceObservation, RgbaFrame, VisionFrameResult } from './types';
import { unsupportedEstimate, GAZE_MOUTH_LANDMARK_LIMITATION } from './types';

export interface SimulatedVisionScriptFrame {
  timestampMs: number;
  faces: FaceObservation[];
  motionEnergy?: number;
}

export class SimulatedVisionProvider implements VisionProvider {
  public readonly id = 'simulated-vision';
  public readonly label = 'SIMULATED vision input (not a real camera)';
  public readonly capabilities = {
    faceBoxes: true,
    gaze: false,
    mouthLandmarks: false,
    headOrientation: 'geometry' as const,
  };

  private running = false;
  private script: SimulatedVisionScriptFrame[] = [];
  private cursor = 0;

  public setScript(frames: SimulatedVisionScriptFrame[]): void {
    this.script = frames.slice();
    this.cursor = 0;
  }

  public async start(): Promise<void> {
    this.running = true;
  }

  public stop(): void {
    this.running = false;
  }

  public processFrame(frame: RgbaFrame): VisionFrameResult {
    const scripted =
      this.script.find((item) => item.timestampMs === frame.timestampMs) ??
      this.script[this.cursor];
    if (scripted) this.cursor = Math.min(this.cursor + 1, this.script.length);
    return {
      providerId: this.id,
      providerLabel: this.label,
      confidenceClass: 'simulated',
      timestampMs: frame.timestampMs,
      faces: this.running ? scripted?.faces ?? [] : [],
      motionEnergy: scripted?.motionEnergy ?? 0,
      gazeSupported: false,
      mouthSupported: false,
    };
  }
}

export function simulatedFace(options: {
  trackId: string;
  x: number;
  y?: number;
  width?: number;
  height?: number;
  approaching?: boolean;
  departing?: boolean;
  headYaw?: number;
}): FaceObservation {
  return {
    trackId: options.trackId,
    box: {
      x: options.x,
      y: options.y ?? 0.22,
      width: options.width ?? 0.22,
      height: options.height ?? 0.3,
    },
    presenceConfidence: 0.8,
    approaching: Boolean(options.approaching),
    departing: Boolean(options.departing),
    headYaw: {
      value: options.headYaw ?? 0,
      confidence: 0.5,
      status: 'low-confidence',
      reason: 'SIMULATED coarse head yaw',
    },
    headPitch: {
      value: 0,
      confidence: 0.4,
      status: 'low-confidence',
    },
    gazeTowardDaisy: unsupportedEstimate(GAZE_MOUTH_LANDMARK_LIMITATION),
    mouthOpen: unsupportedEstimate(GAZE_MOUTH_LANDMARK_LIMITATION),
    mouthMoving: unsupportedEstimate(GAZE_MOUTH_LANDMARK_LIMITATION),
  };
}
