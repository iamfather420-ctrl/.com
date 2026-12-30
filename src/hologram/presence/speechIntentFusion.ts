/**
 * Speech-intent fusion.
 * Looking alone never starts a conversation.
 * Visual mouth/attention evidence is used only when the provider actually supplies it.
 */

import { estimatePartner } from './personTracker';
import type {
  FaceObservation,
  SpeechIntentResult,
  VadFrameResult,
  VisionFrameResult,
} from './types';
import { clamp01 } from './types';

export interface SpeechIntentInput {
  vision: VisionFrameResult | null;
  vad: VadFrameResult | null;
  autoConversation: boolean;
  alreadyConversing: boolean;
  previousPartnerId: string | null;
  pushToTalk: boolean;
}

function attentionScore(face: FaceObservation): {
  score: number;
  usedGaze: boolean;
  usedHead: boolean;
} {
  if (face.gazeTowardDaisy.status !== 'unsupported' && face.gazeTowardDaisy.value !== null) {
    return {
      score: face.gazeTowardDaisy.value * face.gazeTowardDaisy.confidence,
      usedGaze: true,
      usedHead: false,
    };
  }
  if (face.headYaw.status !== 'unsupported' && face.headYaw.value !== null) {
    const facing = 1 - Math.min(1, Math.abs(face.headYaw.value));
    return {
      score: facing * face.headYaw.confidence,
      usedGaze: false,
      usedHead: true,
    };
  }
  return { score: 0.15, usedGaze: false, usedHead: false };
}

export function fuseSpeechIntent(input: SpeechIntentInput): SpeechIntentResult {
  const faces = input.vision?.faces ?? [];
  const partner = estimatePartner({
    faces,
    previousPartnerId: input.previousPartnerId,
    vadSpeaking: Boolean(input.vad?.speaking || input.vad?.onset),
  });
  const partnerFace = faces.find((face) => face.trackId === partner.trackId) ?? faces[0];
  const attention = partnerFace
    ? attentionScore(partnerFace)
    : { score: 0, usedGaze: false, usedHead: false };
  const mouthSupported = Boolean(
    partnerFace && partnerFace.mouthMoving.status !== 'unsupported'
  );
  const gazeUnsupported = !partnerFace || partnerFace.gazeTowardDaisy.status === 'unsupported';
  const mouthMoving =
    mouthSupported && partnerFace?.mouthMoving.value !== null
      ? (partnerFace?.mouthMoving.value ?? 0) * (partnerFace?.mouthMoving.confidence ?? 0)
      : 0;

  const lookingAlone =
    faces.length > 0 &&
    attention.score >= 0.35 &&
    !(input.vad?.speaking || input.vad?.onset) &&
    !input.pushToTalk;

  if (input.pushToTalk) {
    return {
      detected: true,
      confidence: 0.9,
      lookingAlone: false,
      visualEvidenceUsed: false,
      mouthUnsupported: !mouthSupported,
      gazeUnsupported,
      ambiguousSpeakers: partner.ambiguous,
      partnerTrackId: partner.trackId,
      reason: 'Push-to-talk is an explicit listen request.',
    };
  }

  if (lookingAlone) {
    return {
      detected: false,
      confidence: clamp01(attention.score),
      lookingAlone: true,
      visualEvidenceUsed: attention.usedGaze || attention.usedHead,
      mouthUnsupported: !mouthSupported,
      gazeUnsupported,
      ambiguousSpeakers: partner.ambiguous,
      partnerTrackId: partner.trackId,
      reason: 'Looking toward Daisy does not start a conversation.',
    };
  }

  if (partner.ambiguous) {
    return {
      detected: false,
      confidence: partner.confidence,
      lookingAlone: false,
      visualEvidenceUsed: mouthSupported,
      mouthUnsupported: !mouthSupported,
      gazeUnsupported,
      ambiguousSpeakers: true,
      partnerTrackId: partner.trackId,
      reason: partner.reason,
    };
  }

  const vadSpeech = Boolean(
    input.vad &&
      (input.vad.onset || input.vad.speaking) &&
      !input.vad.coughLike &&
      !input.vad.noiseLike &&
      !input.vad.playbackGated
  );

  if (!vadSpeech) {
    return {
      detected: false,
      confidence: input.vad?.confidence ?? 0,
      lookingAlone: false,
      visualEvidenceUsed: mouthSupported && mouthMoving > 0,
      mouthUnsupported: !mouthSupported,
      gazeUnsupported,
      ambiguousSpeakers: false,
      partnerTrackId: partner.trackId,
      reason: mouthSupported && mouthMoving > 0.4
        ? 'Silent mouth movement without microphone speech is not treated as a turn.'
        : 'No microphone speech activity.',
    };
  }

  if (!input.autoConversation && !input.alreadyConversing) {
    return {
      detected: false,
      confidence: input.vad?.confidence ?? 0,
      lookingAlone: false,
      visualEvidenceUsed: false,
      mouthUnsupported: !mouthSupported,
      gazeUnsupported,
      ambiguousSpeakers: false,
      partnerTrackId: partner.trackId,
      reason: 'Automatic conversation is off. Use push-to-talk or text.',
    };
  }

  const visualBoost = mouthSupported ? mouthMoving * 0.25 : 0;
  const attentionBoost = attention.score * 0.2;
  const confidence = clamp01((input.vad?.confidence ?? 0.5) + visualBoost + attentionBoost);

  if (!input.alreadyConversing && faces.length > 0 && attention.score < 0.22) {
    return {
      detected: false,
      confidence,
      lookingAlone: false,
      visualEvidenceUsed: attention.usedHead || attention.usedGaze,
      mouthUnsupported: !mouthSupported,
      gazeUnsupported,
      ambiguousSpeakers: false,
      partnerTrackId: partner.trackId,
      reason: 'Speech was heard, but the speaker does not appear oriented toward Daisy.',
    };
  }

  return {
    detected: confidence >= 0.45,
    confidence,
    lookingAlone: false,
    visualEvidenceUsed: mouthSupported || attention.usedHead || attention.usedGaze,
    mouthUnsupported: !mouthSupported,
    gazeUnsupported,
    ambiguousSpeakers: false,
    partnerTrackId: partner.trackId,
    reason: mouthSupported
      ? 'Microphone speech aligned with visual mouth evidence.'
      : 'Microphone speech detected. Mouth landmarks are unsupported, so visual mouth evidence was not invented.',
  };
}

export function attentionDetected(vision: VisionFrameResult | null): {
  looking: boolean;
  confidence: number;
} {
  if (!vision || vision.faces.length === 0) return { looking: false, confidence: 0 };
  let best = 0;
  for (const face of vision.faces) {
    best = Math.max(best, attentionScore(face).score);
  }
  return { looking: best >= 0.32, confidence: clamp01(best) };
}
