/**
 * Pluggable VisionProvider interface.
 * Precise gaze and mouth landmarks need a future first-party landmark model.
 */

import type {
  RgbaFrame,
  VisionCapabilities,
  VisionFrameResult,
} from './types';

export interface VisionProvider {
  readonly id: string;
  readonly label: string;
  readonly capabilities: VisionCapabilities;
  start(): Promise<void>;
  stop(): void;
  processFrame(frame: RgbaFrame): Promise<VisionFrameResult> | VisionFrameResult;
}

export interface FaceDetectorLike {
  detect(
    image: ImageBitmapSource
  ): Promise<Array<{ boundingBox: { x: number; y: number; width: number; height: number } }>>;
}

export function getNativeFaceDetector(): FaceDetectorLike | null {
  if (typeof window === 'undefined') return null;
  const ctor = (
    window as typeof window & {
      FaceDetector?: new (options?: { fastMode?: boolean; maxDetectedFaces?: number }) => FaceDetectorLike;
    }
  ).FaceDetector;
  if (!ctor) return null;
  try {
    return new ctor({ fastMode: true, maxDetectedFaces: 4 });
  } catch {
    return null;
  }
}

export function isSkinPixel(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return (
    r > 95 &&
    g > 40 &&
    b > 20 &&
    r > g &&
    r > b &&
    max - min > 15 &&
    Math.abs(r - g) > 15
  );
}
