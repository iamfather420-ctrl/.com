/**
 * DAISY_PRESENCE_AWARENESS shared types.
 *
 * First-party only. Presence never grants authorization.
 * Frames, landmarks, and biometric templates are never persisted or transmitted.
 */

export const DAISY_CONVERSATION_STATES = [
  'DISABLED',
  'PERMISSION_REQUIRED',
  'IDLE',
  'PRESENCE_DETECTED',
  'ATTENTION_DETECTED',
  'SPEECH_INTENT_DETECTED',
  'LISTENING',
  'PROCESSING',
  'RESPONDING',
  'TURN_HANDOFF',
  'WAITING_FOR_USER',
  'TEMPORARILY_UNAVAILABLE',
  'ERROR',
] as const;

export type DaisyConversationState = (typeof DAISY_CONVERSATION_STATES)[number];

export type PermissionState = 'unknown' | 'granted' | 'denied' | 'prompt';

export type EstimateStatus = 'available' | 'unsupported' | 'low-confidence';

export interface ScalarEstimate {
  value: number | null;
  confidence: number;
  status: EstimateStatus;
  reason?: string;
}

export const UNSUPPORTED_ESTIMATE: ScalarEstimate = {
  value: null,
  confidence: 0,
  status: 'unsupported',
};

export function unsupportedEstimate(reason: string): ScalarEstimate {
  return { value: null, confidence: 0, status: 'unsupported', reason };
}

export function lowConfidenceEstimate(
  value: number,
  confidence: number,
  reason: string
): ScalarEstimate {
  return {
    value,
    confidence: clamp01(confidence),
    status: 'low-confidence',
    reason,
  };
}

export function availableEstimate(value: number, confidence: number): ScalarEstimate {
  return { value, confidence: clamp01(confidence), status: 'available' };
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export interface NormalizedBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FaceObservation {
  /** Temporary anonymous track id. Never an identity. */
  trackId: string;
  box: NormalizedBox;
  presenceConfidence: number;
  approaching: boolean;
  departing: boolean;
  headYaw: ScalarEstimate;
  headPitch: ScalarEstimate;
  gazeTowardDaisy: ScalarEstimate;
  mouthOpen: ScalarEstimate;
  mouthMoving: ScalarEstimate;
}

export type VisionConfidenceClass =
  | 'face-detector'
  | 'heuristic-low-confidence'
  | 'simulated';

export interface VisionFrameResult {
  providerId: string;
  providerLabel: string;
  confidenceClass: VisionConfidenceClass;
  timestampMs: number;
  faces: FaceObservation[];
  motionEnergy: number;
  gazeSupported: boolean;
  mouthSupported: boolean;
}

export interface VisionCapabilities {
  faceBoxes: boolean;
  gaze: boolean;
  mouthLandmarks: boolean;
  headOrientation: 'geometry' | 'unsupported';
}

export interface RgbaFrame {
  width: number;
  height: number;
  data: Uint8ClampedArray | Uint8Array;
  timestampMs: number;
}

export interface VadFrameInput {
  samples: ArrayLike<number>;
  sampleRate: number;
  timestampMs: number;
  daisyPlaybackActive: boolean;
  daisyPlaybackEnergy: number;
}

export type VadEventKind =
  | 'silence'
  | 'speech'
  | 'onset'
  | 'endpoint'
  | 'think-pause'
  | 'noise'
  | 'cough'
  | 'playback-gated'
  | 'barge-in';

export interface VadFrameResult {
  timestampMs: number;
  rms: number;
  zeroCrossingRate: number;
  spectralCentroidHz: number;
  spectralFlatness: number;
  speechBandRatio: number;
  speaking: boolean;
  onset: boolean;
  endpoint: boolean;
  thinkPause: boolean;
  coughLike: boolean;
  noiseLike: boolean;
  playbackGated: boolean;
  bargeIn: boolean;
  event: VadEventKind;
  confidence: number;
}

export interface SpeechIntentResult {
  detected: boolean;
  confidence: number;
  lookingAlone: boolean;
  visualEvidenceUsed: boolean;
  mouthUnsupported: boolean;
  gazeUnsupported: boolean;
  ambiguousSpeakers: boolean;
  partnerTrackId: string | null;
  reason: string;
}

export interface PartnerEstimate {
  trackId: string | null;
  confidence: number;
  ambiguous: boolean;
  reason: string;
}

export interface PresencePrivacyState {
  cameraEnabled: boolean;
  micEnabled: boolean;
  autoConversation: boolean;
  cameraActive: boolean;
  micActive: boolean;
  pageHidden: boolean;
}

export const DAISY_UNAVAILABLE_MESSAGE =
  'Daisy is unavailable. The authoritative Daisy backend did not return a reply. No simulated answer was generated.';

export const OFFLINE_PAGE_GUIDE_LABEL =
  'Offline page guide (not Daisy). This local page helper is not Daisy’s intelligence.';

export const GAZE_MOUTH_LANDMARK_LIMITATION =
  'Precise gaze and mouth landmarks need a future first-party landmark model. Current providers report those estimates as unsupported rather than inventing them.';

export const HEURISTIC_VISION_LABEL =
  'Low-confidence first-party motion/skin-region heuristics. Not a face-landmark model.';
