/**
 * Temporary anonymous person tracking.
 * Never identifies people. Track ids are ephemeral session labels.
 */

import type { FaceObservation, NormalizedBox, PartnerEstimate } from './types';
import { clamp01 } from './types';

export interface RawFaceBox {
  box: NormalizedBox;
  confidence: number;
}

interface InternalTrack {
  trackId: string;
  box: NormalizedBox;
  confidence: number;
  lastSeenMs: number;
  firstSeenMs: number;
  area: number;
  prevArea: number;
  hits: number;
}

function iou(a: NormalizedBox, b: NormalizedBox): number {
  const ax2 = a.x + a.width;
  const ay2 = a.y + a.height;
  const bx2 = b.x + b.width;
  const by2 = b.y + b.height;
  const ix = Math.max(0, Math.min(ax2, bx2) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(ay2, by2) - Math.max(a.y, b.y));
  const inter = ix * iy;
  const union = a.width * a.height + b.width * b.height - inter;
  return union > 0 ? inter / union : 0;
}

function boxArea(box: NormalizedBox): number {
  return Math.max(0, box.width) * Math.max(0, box.height);
}

export class AnonymousPersonTracker {
  private tracks: InternalTrack[] = [];
  private nextId = 1;
  private readonly maxMissMs: number;
  private readonly iouThreshold: number;

  constructor(options: { maxMissMs?: number; iouThreshold?: number } = {}) {
    this.maxMissMs = options.maxMissMs ?? 900;
    this.iouThreshold = options.iouThreshold ?? 0.28;
  }

  public reset(): void {
    this.tracks = [];
    this.nextId = 1;
  }

  public update(boxes: RawFaceBox[], nowMs: number): InternalTrack[] {
    const unmatched = new Set(this.tracks.map((_, i) => i));
    const assigned = new Map<number, RawFaceBox>();

    for (const detection of boxes) {
      let bestIdx = -1;
      let bestIou = this.iouThreshold;
      unmatched.forEach((idx) => {
        const score = iou(this.tracks[idx].box, detection.box);
        if (score > bestIou) {
          bestIou = score;
          bestIdx = idx;
        }
      });
      if (bestIdx >= 0) {
        unmatched.delete(bestIdx);
        assigned.set(bestIdx, detection);
      } else {
        this.tracks.push({
          trackId: `track-${this.nextId}`,
          box: detection.box,
          confidence: detection.confidence,
          lastSeenMs: nowMs,
          firstSeenMs: nowMs,
          area: boxArea(detection.box),
          prevArea: boxArea(detection.box),
          hits: 1,
        });
        this.nextId += 1;
      }
    }

    assigned.forEach((detection, idx) => {
      const track = this.tracks[idx];
      track.prevArea = track.area;
      track.box = detection.box;
      track.confidence = detection.confidence;
      track.area = boxArea(detection.box);
      track.lastSeenMs = nowMs;
      track.hits += 1;
    });

    this.tracks = this.tracks.filter((track) => nowMs - track.lastSeenMs <= this.maxMissMs);
    return this.tracks.slice();
  }

  public observations(
    decorate: (track: InternalTrack) => Omit<FaceObservation, 'trackId' | 'box' | 'presenceConfidence' | 'approaching' | 'departing'>
  ): FaceObservation[] {
    return this.tracks.map((track) => {
      const delta = track.area - track.prevArea;
      return {
        trackId: track.trackId,
        box: track.box,
        presenceConfidence: clamp01(track.confidence),
        approaching: delta > 0.008,
        departing: delta < -0.008,
        ...decorate(track),
      };
    });
  }
}

export function estimatePartner(options: {
  faces: FaceObservation[];
  previousPartnerId: string | null;
  vadSpeaking: boolean;
}): PartnerEstimate {
  const { faces, previousPartnerId, vadSpeaking } = options;
  if (faces.length === 0) {
    return {
      trackId: null,
      confidence: 0,
      ambiguous: false,
      reason: 'No anonymous tracks in view.',
    };
  }

  const scored = faces.map((face) => {
    const attention =
      face.gazeTowardDaisy.status === 'unsupported'
        ? face.headYaw.status === 'unsupported'
          ? 0.2
          : 1 - Math.min(1, Math.abs(face.headYaw.value ?? 0))
        : face.gazeTowardDaisy.value ?? 0;
    const mouth =
      face.mouthMoving.status === 'unsupported' ? 0 : face.mouthMoving.value ?? 0;
    const continuity = previousPartnerId === face.trackId ? 0.22 : 0;
    const speechBoost = vadSpeaking ? 0.12 : 0;
    // Closest/largest face is intentionally not treated as the speaker.
    const score = attention * 0.5 + mouth * 0.28 + continuity + speechBoost;
    return { face, score, attention, mouth };
  });

  scored.sort((a, b) => b.score - a.score);
  const best = scored[0];
  const second = scored[1];
  const ambiguous =
    faces.length > 1 &&
    Boolean(second) &&
    Math.abs(best.score - second.score) < 0.12 &&
    vadSpeaking;

  if (ambiguous) {
    return {
      trackId: previousPartnerId,
      confidence: 0.28,
      ambiguous: true,
      reason:
        'Multiple people are speaking or equally plausible. Daisy will ask for clarification rather than guessing.',
    };
  }

  return {
    trackId: best.face.trackId,
    confidence: clamp01(best.score),
    ambiguous: false,
    reason: 'Partner estimated from attention, optional mouth evidence, speech, and continuity.',
  };
}
