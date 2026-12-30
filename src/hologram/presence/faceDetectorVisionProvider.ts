/**
 * Shape Detection FaceDetector provider.
 * Uses face boxes for presence, position, approach/departure, anonymous tracks,
 * and coarse head orientation from box geometry.
 * Gaze and mouth movement are unsupported — never faked.
 */

import { AnonymousPersonTracker, type RawFaceBox } from './personTracker';
import type { FaceDetectorLike, VisionProvider } from './visionProvider';
import {
  GAZE_MOUTH_LANDMARK_LIMITATION,
  type RgbaFrame,
  type VisionFrameResult,
  lowConfidenceEstimate,
  unsupportedEstimate,
} from './types';

function coarseHeadFromBox(box: {
  x: number;
  y: number;
  width: number;
  height: number;
}): { yaw: number; pitch: number; confidence: number } {
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const aspect = box.height > 0 ? box.width / box.height : 1;
  // Frontal faces are taller than wide in a typical webcam crop. A very wide
  // box is treated as a coarse profile cue, not as gaze.
  const yaw = (cx - 0.5) * 1.4 + (aspect > 0.95 ? Math.sign(cx - 0.5) * 0.25 : 0);
  const pitch = (0.42 - cy) * 0.8;
  const confidence = Math.max(0.25, Math.min(0.62, 0.7 - Math.abs(aspect - 0.75)));
  return { yaw, pitch, confidence };
}

export class FaceDetectorVisionProvider implements VisionProvider {
  public readonly id = 'face-detector-api';
  public readonly label =
    'Browser Shape Detection FaceDetector (boxes only; gaze and mouth unsupported)';
  public readonly capabilities = {
    faceBoxes: true,
    gaze: false,
    mouthLandmarks: false,
    headOrientation: 'geometry' as const,
  };

  private readonly detector: FaceDetectorLike;
  private readonly tracker = new AnonymousPersonTracker();
  private running = false;
  private prevLuma: Float32Array | null = null;

  constructor(detector: FaceDetectorLike) {
    this.detector = detector;
  }

  public async start(): Promise<void> {
    this.running = true;
  }

  public stop(): void {
    this.running = false;
    this.tracker.reset();
    this.prevLuma = null;
  }

  public async processFrame(frame: RgbaFrame): Promise<VisionFrameResult> {
    if (!this.running) {
      return emptyResult(this, frame.timestampMs);
    }

    const image = toDetectableFrame(frame);
    let detections: RawFaceBox[] = [];
    try {
      const faces = await this.detector.detect(image);
      detections = faces.map((face) => ({
        box: {
          x: face.boundingBox.x / Math.max(1, frame.width),
          y: face.boundingBox.y / Math.max(1, frame.height),
          width: face.boundingBox.width / Math.max(1, frame.width),
          height: face.boundingBox.height / Math.max(1, frame.height),
        },
        confidence: 0.78,
      }));
    } catch {
      detections = [];
    }

    this.tracker.update(detections, frame.timestampMs);
    const motionEnergy = frameMotion(frame, this.prevLuma);
    this.prevLuma = lumaField(frame);

    return {
      providerId: this.id,
      providerLabel: this.label,
      confidenceClass: 'face-detector',
      timestampMs: frame.timestampMs,
      motionEnergy,
      gazeSupported: false,
      mouthSupported: false,
      faces: this.tracker.observations((track) => {
        const head = coarseHeadFromBox(track.box);
        return {
          headYaw: lowConfidenceEstimate(
            head.yaw,
            head.confidence,
            'Coarse head yaw from face-box geometry, not gaze.'
          ),
          headPitch: lowConfidenceEstimate(
            head.pitch,
            head.confidence * 0.85,
            'Coarse head pitch from face-box geometry, not gaze.'
          ),
          gazeTowardDaisy: unsupportedEstimate(GAZE_MOUTH_LANDMARK_LIMITATION),
          mouthOpen: unsupportedEstimate(GAZE_MOUTH_LANDMARK_LIMITATION),
          mouthMoving: unsupportedEstimate(GAZE_MOUTH_LANDMARK_LIMITATION),
        };
      }),
    };
  }
}

function emptyResult(
  provider: FaceDetectorVisionProvider,
  timestampMs: number
): VisionFrameResult {
  return {
    providerId: provider.id,
    providerLabel: provider.label,
    confidenceClass: 'face-detector',
    timestampMs,
    faces: [],
    motionEnergy: 0,
    gazeSupported: false,
    mouthSupported: false,
  };
}

function toDetectableFrame(frame: RgbaFrame): ImageBitmapSource {
  const data =
    frame.data instanceof Uint8ClampedArray
      ? frame.data
      : new Uint8ClampedArray(frame.data);
  if (typeof ImageData !== 'undefined') {
    const copy = new Uint8ClampedArray(data.length);
    copy.set(data);
    return new ImageData(copy, frame.width, frame.height);
  }
  return { width: frame.width, height: frame.height, data } as unknown as ImageBitmapSource;
}

function lumaField(frame: RgbaFrame): Float32Array {
  const out = new Float32Array(frame.width * frame.height);
  for (let i = 0, p = 0; i < out.length; i += 1, p += 4) {
    out[i] = (frame.data[p] * 0.299 + frame.data[p + 1] * 0.587 + frame.data[p + 2] * 0.114) / 255;
  }
  return out;
}

function frameMotion(frame: RgbaFrame, prev: Float32Array | null): number {
  if (!prev) return 0;
  const current = lumaField(frame);
  const n = Math.min(current.length, prev.length);
  let sum = 0;
  for (let i = 0; i < n; i += 1) sum += Math.abs(current[i] - prev[i]);
  return n > 0 ? sum / n : 0;
}
