/**
 * Presence-driven hologram orientation and expression targets.
 * Smoothing happens in the Three.js scene; this module only produces targets.
 * Speaking mouth motion still comes only from real audio energy.
 */

import type { DaisyConversationState, FaceObservation } from './types';
import { clamp } from './types';

export type PresenceExpression =
  | 'idle'
  | 'presence'
  | 'attention'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'handoff';

export interface HologramPresenceTarget {
  lookX: number;
  lookY: number;
  partnerPresent: boolean;
  expression: PresenceExpression;
  blinkIntervalMs: number;
  listening: boolean;
  thinking: boolean;
  speaking: boolean;
}

export function expressionForState(state: DaisyConversationState): PresenceExpression {
  switch (state) {
    case 'PRESENCE_DETECTED':
      return 'presence';
    case 'ATTENTION_DETECTED':
      return 'attention';
    case 'SPEECH_INTENT_DETECTED':
    case 'LISTENING':
    case 'WAITING_FOR_USER':
      return 'listening';
    case 'PROCESSING':
      return 'thinking';
    case 'RESPONDING':
      return 'speaking';
    case 'TURN_HANDOFF':
      return 'handoff';
    default:
      return 'idle';
  }
}

export function hologramTargetFromPresence(options: {
  state: DaisyConversationState;
  partner: FaceObservation | null;
  daisyScreenX: number;
}): HologramPresenceTarget {
  const expression = expressionForState(options.state);
  const partner = options.partner;
  if (!partner) {
    return {
      lookX: 0,
      lookY: 0,
      partnerPresent: false,
      expression,
      blinkIntervalMs: expression === 'listening' ? 2400 : 3200,
      listening: expression === 'listening' || expression === 'handoff',
      thinking: expression === 'thinking',
      speaking: expression === 'speaking',
    };
  }

  const cx = partner.box.x + partner.box.width / 2;
  const cy = partner.box.y + partner.box.height / 2;
  // Camera x grows to the right; Daisy looks toward the partner without snapping.
  const lookX = clamp((cx - options.daisyScreenX) * 1.15, -0.55, 0.55);
  const lookY = clamp((0.42 - cy) * 0.9, -0.35, 0.35);

  return {
    lookX,
    lookY,
    partnerPresent: true,
    expression,
    blinkIntervalMs:
      expression === 'listening' ? 2200 : expression === 'thinking' ? 2800 : 3000,
    listening: expression === 'listening' || expression === 'attention' || expression === 'handoff',
    thinking: expression === 'thinking',
    speaking: expression === 'speaking',
  };
}

/** Exponential smoothing helper used by tests and the runtime. */
export function smoothToward(
  current: number,
  target: number,
  dtSeconds: number,
  tauSeconds: number
): number {
  const tau = Math.max(0.001, tauSeconds);
  const alpha = 1 - Math.exp(-Math.max(0, dtSeconds) / tau);
  return current + (target - current) * alpha;
}
