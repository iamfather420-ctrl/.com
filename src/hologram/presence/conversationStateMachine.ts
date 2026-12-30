/**
 * Central Daisy conversation state machine.
 * Explicit transitions, hysteresis, confidence, timeouts, and recovery.
 */

import {
  DAISY_CONVERSATION_STATES,
  type DaisyConversationState,
  clamp01,
} from './types';

export interface ConversationTimeouts {
  speechIntentMs: number;
  listeningMs: number;
  processingMs: number;
  turnHandoffMs: number;
  waitingForUserMs: number;
  trackingLossMs: number;
  attentionHoldMs: number;
  lookAwayGraceMs: number;
  presenceHoldMs: number;
  unavailableRecoverMs: number;
}

export const DEFAULT_CONVERSATION_TIMEOUTS: ConversationTimeouts = {
  speechIntentMs: 2500,
  listeningMs: 20000,
  processingMs: 45000,
  turnHandoffMs: 450,
  waitingForUserMs: 25000,
  trackingLossMs: 1600,
  attentionHoldMs: 280,
  lookAwayGraceMs: 900,
  presenceHoldMs: 180,
  unavailableRecoverMs: 4000,
};

export type ConversationEventType =
  | 'ENABLE'
  | 'DISABLE'
  | 'PERMISSIONS_REQUIRED'
  | 'PERMISSIONS_GRANTED'
  | 'PERMISSIONS_DENIED'
  | 'PRESENCE'
  | 'PRESENCE_LOST'
  | 'ATTENTION'
  | 'ATTENTION_LOST'
  | 'SPEECH_INTENT'
  | 'LISTEN_START'
  | 'UTTERANCE_ENDPOINT'
  | 'RESPONSE_READY'
  | 'RESPONSE_DONE'
  | 'BARGE_IN'
  | 'BACKEND_UNAVAILABLE'
  | 'BACKEND_RECOVERED'
  | 'TRACKING_LOST'
  | 'TRACKING_RECOVERED'
  | 'ERROR'
  | 'RECOVER'
  | 'PAGE_HIDE'
  | 'PUSH_TO_TALK'
  | 'TEXT_SUBMIT'
  | 'STOP'
  | 'TICK';

export interface ConversationEvent {
  type: ConversationEventType;
  nowMs: number;
  confidence?: number;
  message?: string;
  partnerTrackId?: string | null;
}

export interface ConversationSnapshot {
  state: DaisyConversationState;
  previousState: DaisyConversationState | null;
  confidence: number;
  enteredAtMs: number;
  lastTransitionAtMs: number;
  reason: string;
  partnerTrackId: string | null;
  conversationActive: boolean;
  lastError: string | null;
}

const ACTIVE_CONVERSATION: ReadonlySet<DaisyConversationState> = new Set([
  'SPEECH_INTENT_DETECTED',
  'LISTENING',
  'PROCESSING',
  'RESPONDING',
  'TURN_HANDOFF',
  'WAITING_FOR_USER',
]);

export class DaisyConversationStateMachine {
  private readonly timeouts: ConversationTimeouts;
  private state: DaisyConversationState = 'DISABLED';
  private previousState: DaisyConversationState | null = null;
  private confidence = 1;
  private enteredAtMs = 0;
  private lastTransitionAtMs = 0;
  private reason = 'Presence awareness is disabled.';
  private partnerTrackId: string | null = null;
  private lastError: string | null = null;
  private presenceSinceMs: number | null = null;
  private attentionSinceMs: number | null = null;
  private lookAwaySinceMs: number | null = null;
  private trackingLostSinceMs: number | null = null;
  private unavailableSinceMs: number | null = null;

  constructor(timeouts: Partial<ConversationTimeouts> = {}) {
    this.timeouts = { ...DEFAULT_CONVERSATION_TIMEOUTS, ...timeouts };
  }

  public snapshot(): ConversationSnapshot {
    return {
      state: this.state,
      previousState: this.previousState,
      confidence: this.confidence,
      enteredAtMs: this.enteredAtMs,
      lastTransitionAtMs: this.lastTransitionAtMs,
      reason: this.reason,
      partnerTrackId: this.partnerTrackId,
      conversationActive: ACTIVE_CONVERSATION.has(this.state),
      lastError: this.lastError,
    };
  }

  public dispatch(event: ConversationEvent): ConversationSnapshot {
    const now = event.nowMs;
    if (typeof event.confidence === 'number') {
      this.confidence = clamp01(event.confidence);
    }
    if (event.partnerTrackId !== undefined) {
      this.partnerTrackId = event.partnerTrackId;
    }

    switch (event.type) {
      case 'DISABLE':
      case 'PAGE_HIDE':
      case 'STOP':
        this.transition('DISABLED', now, event.type === 'PAGE_HIDE'
          ? 'Page hidden; sensors stopped.'
          : 'Presence awareness stopped.');
        this.resetHysteresis();
        break;
      case 'ENABLE':
        if (this.state === 'DISABLED' || this.state === 'ERROR') {
          this.transition('IDLE', now, 'Presence awareness enabled.');
        }
        break;
      case 'PERMISSIONS_REQUIRED':
        if (this.state !== 'DISABLED') {
          this.transition('PERMISSION_REQUIRED', now, 'Camera or microphone permission is required.');
        }
        break;
      case 'PERMISSIONS_GRANTED':
        if (this.state === 'PERMISSION_REQUIRED' || this.state === 'DISABLED') {
          this.transition('IDLE', now, 'Permissions granted.');
        }
        break;
      case 'PERMISSIONS_DENIED':
        this.transition(
          'PERMISSION_REQUIRED',
          now,
          'Permission denied. Text input remains available.'
        );
        break;
      case 'PRESENCE':
        this.onPresence(now, event.confidence ?? 0.6);
        break;
      case 'PRESENCE_LOST':
        this.onPresenceLost(now);
        break;
      case 'ATTENTION':
        this.onAttention(now, event.confidence ?? 0.55);
        break;
      case 'ATTENTION_LOST':
        this.onAttentionLost(now);
        break;
      case 'SPEECH_INTENT':
        this.onSpeechIntent(now, event.confidence ?? 0.6);
        break;
      case 'LISTEN_START':
      case 'PUSH_TO_TALK':
        this.onListenStart(now, event.type === 'PUSH_TO_TALK');
        break;
      case 'TEXT_SUBMIT':
        if (this.state !== 'DISABLED') {
          this.transition('PROCESSING', now, 'Text turn submitted.');
        }
        break;
      case 'UTTERANCE_ENDPOINT':
        if (this.state === 'LISTENING') {
          this.transition('PROCESSING', now, 'Utterance endpoint detected.');
        }
        break;
      case 'RESPONSE_READY':
        if (this.state === 'PROCESSING') {
          this.transition('RESPONDING', now, 'Authoritative Daisy reply is ready.');
        }
        break;
      case 'RESPONSE_DONE':
        if (this.state === 'RESPONDING') {
          this.transition('TURN_HANDOFF', now, 'Daisy finished speaking.');
        }
        break;
      case 'BARGE_IN':
        if (this.state === 'RESPONDING' || this.state === 'PROCESSING') {
          this.transition('LISTENING', now, 'Visitor interrupted Daisy.');
        }
        break;
      case 'BACKEND_UNAVAILABLE':
        this.unavailableSinceMs = now;
        this.transition(
          'TEMPORARILY_UNAVAILABLE',
          now,
          event.message ?? 'Daisy is unavailable.'
        );
        break;
      case 'BACKEND_RECOVERED':
        if (this.state === 'TEMPORARILY_UNAVAILABLE') {
          this.transition('IDLE', now, 'Daisy backend recovered.');
        }
        break;
      case 'TRACKING_LOST':
        this.onTrackingLost(now);
        break;
      case 'TRACKING_RECOVERED':
        this.trackingLostSinceMs = null;
        if (this.state === 'TEMPORARILY_UNAVAILABLE') {
          this.transition(
            this.previousState && this.previousState !== 'TEMPORARILY_UNAVAILABLE'
              ? this.previousState
              : 'PRESENCE_DETECTED',
            now,
            'Tracking recovered.'
          );
        }
        break;
      case 'ERROR':
        this.lastError = event.message ?? 'Presence awareness error.';
        this.transition('ERROR', now, this.lastError);
        break;
      case 'RECOVER':
        this.lastError = null;
        this.transition('IDLE', now, 'Recovered from error.');
        break;
      case 'TICK':
        this.onTick(now);
        break;
      default:
        break;
    }

    return this.snapshot();
  }

  private onPresence(now: number, confidence: number): void {
    if (
      this.state === 'DISABLED' ||
      this.state === 'PERMISSION_REQUIRED' ||
      this.state === 'ERROR'
    ) {
      return;
    }
    if (this.presenceSinceMs === null) this.presenceSinceMs = now;
    if (now - this.presenceSinceMs < this.timeouts.presenceHoldMs) return;
    if (this.state === 'IDLE') {
      this.transition('PRESENCE_DETECTED', now, 'A person entered the camera field.');
      this.confidence = clamp01(confidence);
    }
  }

  private onPresenceLost(now: number): void {
    this.presenceSinceMs = null;
    this.attentionSinceMs = null;
    if (
      this.state === 'PRESENCE_DETECTED' ||
      this.state === 'ATTENTION_DETECTED' ||
      this.state === 'SPEECH_INTENT_DETECTED'
    ) {
      this.transition('IDLE', now, 'Person left the camera field.');
      this.partnerTrackId = null;
    }
  }

  private onAttention(now: number, confidence: number): void {
    this.lookAwaySinceMs = null;
    if (this.attentionSinceMs === null) this.attentionSinceMs = now;
    if (now - this.attentionSinceMs < this.timeouts.attentionHoldMs) return;
    if (this.state === 'PRESENCE_DETECTED' || this.state === 'IDLE') {
      this.transition(
        'ATTENTION_DETECTED',
        now,
        'Likely conversation partner is oriented toward Daisy. Looking alone does not start a conversation.'
      );
      this.confidence = clamp01(confidence);
    } else if (this.state === 'WAITING_FOR_USER') {
      this.confidence = clamp01(confidence);
    }
  }

  private onAttentionLost(now: number): void {
    this.attentionSinceMs = null;
    if (this.lookAwaySinceMs === null) this.lookAwaySinceMs = now;
    if (now - this.lookAwaySinceMs < this.timeouts.lookAwayGraceMs) return;
    if (this.state === 'ATTENTION_DETECTED' || this.state === 'SPEECH_INTENT_DETECTED') {
      this.transition(
        'PRESENCE_DETECTED',
        now,
        'Attention moved away; conversation was not started by looking.'
      );
    }
  }

  private onSpeechIntent(now: number, confidence: number): void {
    if (
      this.state === 'ATTENTION_DETECTED' ||
      this.state === 'WAITING_FOR_USER' ||
      this.state === 'PRESENCE_DETECTED'
    ) {
      this.transition(
        'SPEECH_INTENT_DETECTED',
        now,
        'Speech activity aligned with a likely partner.'
      );
      this.confidence = clamp01(confidence);
    }
  }

  private onListenStart(now: number, pushToTalk: boolean): void {
    if (this.state === 'DISABLED' || this.state === 'ERROR') return;
    if (this.state === 'PERMISSION_REQUIRED' && !pushToTalk) return;
    this.transition(
      'LISTENING',
      now,
      pushToTalk ? 'Push-to-talk listening started.' : 'Automatic listening started.'
    );
  }

  private onTrackingLost(now: number): void {
    if (this.trackingLostSinceMs === null) this.trackingLostSinceMs = now;
    if (now - this.trackingLostSinceMs < this.timeouts.trackingLossMs) return;
    if (ACTIVE_CONVERSATION.has(this.state) || this.state === 'PRESENCE_DETECTED') {
      this.transition(
        'TEMPORARILY_UNAVAILABLE',
        now,
        'Visual tracking was lost. Conversation context is preserved.'
      );
    }
  }

  private onTick(now: number): void {
    const elapsed = now - this.enteredAtMs;
    if (this.state === 'SPEECH_INTENT_DETECTED' && elapsed >= this.timeouts.speechIntentMs) {
      this.transition('ATTENTION_DETECTED', now, 'Speech intent timed out without listening.');
    } else if (this.state === 'LISTENING' && elapsed >= this.timeouts.listeningMs) {
      this.transition('WAITING_FOR_USER', now, 'Listening timed out.');
    } else if (this.state === 'PROCESSING' && elapsed >= this.timeouts.processingMs) {
      this.transition(
        'TEMPORARILY_UNAVAILABLE',
        now,
        'Daisy backend timed out. No simulated reply was generated.'
      );
    } else if (this.state === 'TURN_HANDOFF' && elapsed >= this.timeouts.turnHandoffMs) {
      this.transition('WAITING_FOR_USER', now, 'Turn handed back to the visitor.');
    } else if (this.state === 'WAITING_FOR_USER' && elapsed >= this.timeouts.waitingForUserMs) {
      this.transition(
        this.presenceSinceMs !== null ? 'PRESENCE_DETECTED' : 'IDLE',
        now,
        'Waiting for the next turn timed out.'
      );
    } else if (
      this.state === 'TEMPORARILY_UNAVAILABLE' &&
      this.unavailableSinceMs !== null &&
      now - this.unavailableSinceMs >= this.timeouts.unavailableRecoverMs
    ) {
      this.transition('IDLE', now, 'Temporary unavailability window elapsed.');
      this.unavailableSinceMs = null;
    }
  }

  private transition(
    next: DaisyConversationState,
    nowMs: number,
    reason: string
  ): void {
    if (!(DAISY_CONVERSATION_STATES as readonly string[]).includes(next)) {
      throw new Error(`Unknown conversation state: ${next}`);
    }
    if (this.state === next) {
      this.reason = reason;
      return;
    }
    this.previousState = this.state;
    this.state = next;
    this.enteredAtMs = nowMs;
    this.lastTransitionAtMs = nowMs;
    this.reason = reason;
  }

  private resetHysteresis(): void {
    this.presenceSinceMs = null;
    this.attentionSinceMs = null;
    this.lookAwaySinceMs = null;
    this.trackingLostSinceMs = null;
    this.unavailableSinceMs = null;
    this.partnerTrackId = null;
  }
}
