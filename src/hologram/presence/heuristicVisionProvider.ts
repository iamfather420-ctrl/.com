/**
 * First-party lightweight fallback: motion + skin-region heuristics.
 * Honestly labelled low-confidence. Gaze and mouth remain unsupported.
 */

import { AnonymousPersonTracker, type RawFaceBox } from './personTracker';
import { isSkinPixel, type VisionProvider } from './visionProvider';
import {
  GAZE_MOUTH_LANDMARK_LIMITATION,
  HEURISTIC_VISION_LABEL,
  type NormalizedBox,
  type RgbaFrame,
  type VisionFrameResult,
  lowConfidenceEstimate,
  unsupportedEstimate,
} from './types';

interface Region {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  count: number;
}

export class HeuristicVisionProvider implements VisionProvider {
  public readonly id = 'heuristic-motion-skin';
  public readonly label = HEURISTIC_VISION_LABEL;
  public readonly capabilities = {
    faceBoxes: true,
    gaze: false,
    mouthLandmarks: false,
    headOrientation: 'geometry' as const,
  };

  private readonly tracker = new AnonymousPersonTracker({ iouThreshold: 0.22 });
  private running = false;
  private prevLuma: Float32Array | null = null;

  public async start(): Promise<void> {
    this.running = true;
  }

  public stop(): void {
    this.running = false;
    this.tracker.reset();
    this.prevLuma = null;
  }

  public processFrame(frame: RgbaFrame): VisionFrameResult {
    if (!this.running) {
      return {
        providerId: this.id,
        providerLabel: this.label,
        confidenceClass: 'heuristic-low-confidence',
        timestampMs: frame.timestampMs,
        faces: [],
        motionEnergy: 0,
        gazeSupported: false,
        mouthSupported: false,
      };
    }

    const { boxes, motionEnergy, luma } = detectSkinRegions(frame, this.prevLuma);
    this.prevLuma = luma;
    this.tracker.update(boxes, frame.timestampMs);

    return {
      providerId: this.id,
      providerLabel: this.label,
      confidenceClass: 'heuristic-low-confidence',
      timestampMs: frame.timestampMs,
      motionEnergy,
      gazeSupported: false,
      mouthSupported: false,
      faces: this.tracker.observations((track) => {
        const cx = track.box.x + track.box.width / 2;
        const cy = track.box.y + track.box.height / 2;
        return {
          headYaw: lowConfidenceEstimate(
            (cx - 0.5) * 1.2,
            0.28,
            'Low-confidence yaw from skin-region centroid. Not gaze.'
          ),
          headPitch: lowConfidenceEstimate(
            (0.4 - cy) * 0.7,
            0.22,
            'Low-confidence pitch from skin-region centroid. Not gaze.'
          ),
          gazeTowardDaisy: unsupportedEstimate(GAZE_MOUTH_LANDMARK_LIMITATION),
          mouthOpen: unsupportedEstimate(GAZE_MOUTH_LANDMARK_LIMITATION),
          mouthMoving: unsupportedEstimate(GAZE_MOUTH_LANDMARK_LIMITATION),
        };
      }),
    };
  }
}

function detectSkinRegions(
  frame: RgbaFrame,
  prevLuma: Float32Array | null
): { boxes: RawFaceBox[]; motionEnergy: number; luma: Float32Array } {
  const step = frame.width >= 240 ? 4 : 2;
  const cols = Math.ceil(frame.width / step);
  const rows = Math.ceil(frame.height / step);
  const skin = new Uint8Array(cols * rows);
  const luma = new Float32Array(frame.width * frame.height);
  let motion = 0;
  let motionCount = 0;

  for (let y = 0; y < frame.height; y += 1) {
    for (let x = 0; x < frame.width; x += 1) {
      const p = (y * frame.width + x) * 4;
      const r = frame.data[p];
      const g = frame.data[p + 1];
      const b = frame.data[p + 2];
      const yv = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
      const idx = y * frame.width + x;
      luma[idx] = yv;
      if (prevLuma) {
        motion += Math.abs(yv - prevLuma[idx]);
        motionCount += 1;
      }
      if (x % step === 0 && y % step === 0 && isSkinPixel(r, g, b)) {
        skin[(y / step) * cols + x / step] = 1;
      }
    }
  }

  const visited = new Uint8Array(skin.length);
  const regions: Region[] = [];
  for (let i = 0; i < skin.length; i += 1) {
    if (!skin[i] || visited[i]) continue;
    const region = flood(skin, visited, cols, rows, i);
    if (region.count >= 8) regions.push(region);
  }

  regions.sort((a, b) => b.count - a.count);
  const boxes: RawFaceBox[] = regions.slice(0, 4).map((region) => {
    const box: NormalizedBox = {
      x: (region.minX * step) / frame.width,
      y: (region.minY * step) / frame.height,
      width: ((region.maxX - region.minX + 1) * step) / frame.width,
      height: ((region.maxY - region.minY + 1) * step) / frame.height,
    };
    return { box, confidence: Math.min(0.42, 0.18 + region.count / 180) };
  });

  return {
    boxes,
    motionEnergy: motionCount > 0 ? motion / motionCount : 0,
    luma,
  };
}

function flood(
  skin: Uint8Array,
  visited: Uint8Array,
  cols: number,
  rows: number,
  start: number
): Region {
  const stack = [start];
  visited[start] = 1;
  let minX = cols;
  let minY = rows;
  let maxX = 0;
  let maxY = 0;
  let count = 0;
  while (stack.length) {
    const i = stack.pop() as number;
    const x = i % cols;
    const y = (i / cols) | 0;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
    count += 1;
    const neighbors = [i - 1, i + 1, i - cols, i + cols];
    for (const n of neighbors) {
      if (n < 0 || n >= skin.length || visited[n] || !skin[n]) continue;
      const nx = n % cols;
      if (Math.abs(nx - x) > 1) continue;
      visited[n] = 1;
      stack.push(n);
    }
  }
  return { minX, minY, maxX, maxY, count };
}
