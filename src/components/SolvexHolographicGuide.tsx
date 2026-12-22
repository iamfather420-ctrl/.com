import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HologramCanvas, HologramCanvasHandle } from './HologramCanvas';
import type { ExtendedHologramGesture } from '../hologram/HologramHuman3D';
import {
  DAISY_LIPSYNC_DURATION,
  DAISY_PART1_DURATION,
  sampleDaisyLipSync,
  sampleDaisyPart2LipSync,
} from '../hologram/daisyLipSyncTrack';
import type { LegalDocumentType } from './LegalModal';
import {
  createHologramIntelligence,
  DaisyAdapterConfig,
  WalkthroughSectionId,
} from '../hologram/daisyAdapter';
import { findLiveDomMatch, matchAnyPageTopic } from '../hologram/pageKnowledge';

// Unified single voice across Part 1, Part 2, and Walkie-Talkie answers (matching the second voice upload!)
const DAISY_PART1_AUDIO_URL = '/assets/aistudio/daisy_part1_matched.mp3';
const DAISY_PART2_AUDIO_URL =
  '/assets/aistudio/for-those-of-you-visiting-to-explore-a-ttsmaker.app_3aacebb3.wav';

interface DaisyTimelineCue {
  time: number;
  sectionId: WalkthroughSectionId;
  targetSelector?: string;
  aimXRatio?: number;
  aimYRatio?: number;
  gesture: ExtendedHologramGesture;
  targetScreenX: number;
  targetDepthZ: number;
  facingRight?: boolean;
  pointLookStyle?: 'headTurn' | 'sidewaysLook';
  triggerPalmRipple?: boolean;
  glassTouchSelector?: string;
}

/**
 * Choreographed to the exact sentence timestamps of Daisy's unified Part 1 (0 -> 122.68s)
 * and Part 2 continuation (122.68s -> 203.67s) walkthrough tracks.
 * Alternates natural headTurn & full 45° sidewaysLook poses while pointing, and dynamically
 * positions Daisy opposite each explained element so her laser never points behind her.
 */
const DAISY_AUDIO_TIMELINE: readonly DaisyTimelineCue[] = [
  // === PART 1: SOLVEX OVERVIEW (0.00s -> 122.68s) ===
  {
    time: 0,
    sectionId: 'home',
    targetSelector: '[data-daisy-target="hero-panel"]',
    aimXRatio: 0.68,
    aimYRatio: 0.3,
    gesture: 'welcome',
    targetScreenX: 0.8,
    targetDepthZ: 0.18,
    facingRight: false,
  },
  {
    time: 5.86,
    sectionId: 'home',
    targetSelector: '[data-daisy-target="hero-panel"]',
    aimXRatio: 0.65,
    aimYRatio: 0.36,
    gesture: 'pointLeft',
    pointLookStyle: 'headTurn',
    targetScreenX: 0.82,
    targetDepthZ: 0.22,
    facingRight: false,
  },
  {
    time: 14.32,
    sectionId: 'singularity',
    targetSelector: '[data-daisy-target="singularity-stages"]',
    aimXRatio: 0.44,
    aimYRatio: 0.38,
    gesture: 'pointLeft',
    pointLookStyle: 'sidewaysLook',
    targetScreenX: 0.82,
    targetDepthZ: 0.22,
    facingRight: false,
  },
  {
    time: 26.64,
    sectionId: 'about',
    targetSelector: '[data-daisy-target="about-intro"]',
    aimXRatio: 0.62,
    aimYRatio: 0.34,
    gesture: 'pointLeft',
    pointLookStyle: 'headTurn',
    targetScreenX: 0.82,
    targetDepthZ: 0.24,
    facingRight: false,
  },
  {
    time: 40.76,
    sectionId: 'about',
    targetSelector: '[data-daisy-target="about-solvex-card"]',
    aimXRatio: 0.52,
    aimYRatio: 0.36,
    gesture: 'touchScreen',
    targetScreenX: 0.2,
    targetDepthZ: 0.44,
    facingRight: true,
    triggerPalmRipple: true,
    glassTouchSelector: '[data-daisy-target="about-solvex-card"]',
  },
  {
    time: 48.92,
    sectionId: 'technology',
    targetSelector: '[data-daisy-target="technology-steps"]',
    aimXRatio: 0.56,
    aimYRatio: 0.3,
    gesture: 'pointLeft',
    pointLookStyle: 'sidewaysLook',
    targetScreenX: 0.82,
    targetDepthZ: 0.22,
    facingRight: false,
  },
  {
    time: 72.08,
    sectionId: 'philosophy',
    targetSelector: '[data-daisy-target="philosophy-principles"]',
    aimXRatio: 0.48,
    aimYRatio: 0.34,
    gesture: 'present',
    targetScreenX: 0.8,
    targetDepthZ: 0.24,
    facingRight: false,
  },
  {
    time: 88.24,
    sectionId: 'philosophy',
    targetSelector: '[data-daisy-target="philosophy-distinctions"]',
    aimXRatio: 0.46,
    aimYRatio: 0.32,
    gesture: 'pointLeft',
    pointLookStyle: 'headTurn',
    targetScreenX: 0.82,
    targetDepthZ: 0.24,
    facingRight: false,
  },
  {
    time: 112.05,
    sectionId: 'marketplace',
    targetSelector: '[data-daisy-target="marketplace-catalog"]',
    aimXRatio: 0.48,
    aimYRatio: 0.34,
    gesture: 'pointLeft',
    pointLookStyle: 'sidewaysLook',
    targetScreenX: 0.82,
    targetDepthZ: 0.22,
    facingRight: false,
    glassTouchSelector: '[data-daisy-target="marketplace-catalog"]',
  },

  // === PART 2: SEAMLESS CONTINUATION — ACCESS PATHWAYS, GUEST PROFILE, INQUIRY & PARTNERSHIPS ===
  {
    time: DAISY_PART1_DURATION + 0.0,
    sectionId: 'contact',
    targetSelector: '[data-daisy-target="access-pathways"]',
    aimXRatio: 0.5,
    aimYRatio: 0.25,
    gesture: 'present',
    targetScreenX: 0.82,
    targetDepthZ: 0.22,
    facingRight: false,
  },
  {
    time: DAISY_PART1_DURATION + 10.5,
    sectionId: 'contact',
    targetSelector: '[data-daisy-target="guest-profile-button"]',
    aimXRatio: 0.5,
    aimYRatio: 0.5,
    gesture: 'pointLeft',
    pointLookStyle: 'headTurn',
    targetScreenX: 0.82,
    targetDepthZ: 0.24,
    facingRight: false,
    glassTouchSelector: '[data-daisy-target="guest-profile-access"]',
  },
  {
    time: DAISY_PART1_DURATION + 30.0,
    sectionId: 'contact',
    targetSelector: '[data-daisy-target="business-inquiry-button"]',
    aimXRatio: 0.5,
    aimYRatio: 0.5,
    gesture: 'pointLeft',
    pointLookStyle: 'sidewaysLook',
    targetScreenX: 0.18,
    targetDepthZ: 0.24,
    facingRight: true,
    glassTouchSelector: '[data-daisy-target="business-inquiry-access"]',
  },
  {
    time: DAISY_PART1_DURATION + 52.0,
    sectionId: 'contact',
    targetSelector: '[data-daisy-target="partnership-button"]',
    aimXRatio: 0.5,
    aimYRatio: 0.5,
    gesture: 'pointLeft',
    pointLookStyle: 'headTurn',
    targetScreenX: 0.18,
    targetDepthZ: 0.24,
    facingRight: true,
    glassTouchSelector: '[data-daisy-target="partnership-access"]',
  },
  {
    time: DAISY_PART1_DURATION + 67.5,
    sectionId: 'contact',
    targetSelector: '[data-daisy-target="contact-form"]',
    aimXRatio: 0.5,
    aimYRatio: 0.35,
    gesture: 'touchScreen',
    targetScreenX: 0.8,
    targetDepthZ: 0.44,
    facingRight: false,
    triggerPalmRipple: true,
    glassTouchSelector: '[data-daisy-target="contact-form"]',
  },
];

const TOUR_DURATION_SECONDS = DAISY_LIPSYNC_DURATION;
const CONVERSATION_WINDOW_MS = 26000;

// Concise, accurate SOLVEX voice notes for Hover & Curiosity Tracking when Daisy is paused/idle
const HOVER_VOICE_NOTES: Record<string, string> = {
  'hero-panel':
    'SOLVEX starts with your actual problem, develops a verified solution first, and builds purpose-built software only after proof.',
  'daisy-banner':
    'DAISY AI OS is coming soon, built upon The Infinite Space Solution Engine to bring smarter, safer, more powerful intelligence.',
  'about-intro':
    'Unlike application-first software, SOLVEX reverses the path so operations never have to bend around rigid generic tools.',
  'conventional-card':
    'Conventional software starts with a generic application and forces your workflows to adapt to its limits and unused bloat.',
  'about-solvex-card':
    'Here is the SOLVEX problem-first sequence: start with the problem, separate variables, verify independently, then generate just-in-time software.',
  'singularity-stages':
    'Autonomy creates capability, and SOLVEX is being built as the verification and execution layer that makes capability accountable.',
  'singularity-proposition':
    'We are not funding the acceleration of autonomy; we are funding the verification and execution infrastructure required to make its outcomes dependable.',
  'technology-steps':
    'These seven documented stages separate solution generation from independent verification and authorized just-in-time software generation.',
  'technology-specs':
    'The documented architecture defines one hundred twenty paradoxes and fifty-four canonical DN nodes across the engine specification.',
  'philosophy-principles':
    'Prove Before Power and Proof Before Purchase govern every step from initial solution design through commercial release.',
  'philosophy-distinctions':
    'Information is not evidence, evidence is not proof, and capability is never automatic authorization.',
  'capabilities-grid':
    'Each capability focuses on targeted, verified software shaped around concrete operational needs rather than generic bloat.',
  'marketplace-catalog':
    'The SOLVEX marketplace is where reusable JIT solutions become available after successful testing and verification. Customers can start with an existing offering or submit a new problem; proven solutions can then join the marketplace.',
  'contact-form':
    'Use this public inquiry form on uarefake.com for business, partnership, or commercial questions. Operational execution stays separate on uarefake.space.',
  'site-footer':
    'This footer links to SOLVEX navigation, legal policies, and the strictly separate operational environment at uarefake.space.',
};

const SECTION_IDLE_POSES: Record<
  WalkthroughSectionId,
  { gesture: ExtendedHologramGesture; selector: string; summary: string }
> = {
  home: {
    gesture: 'welcome',
    selector: '[data-daisy-target="hero-panel"]',
    summary: HOVER_VOICE_NOTES['hero-panel'],
  },
  singularity: {
    gesture: 'present',
    selector: '[data-daisy-target="singularity-stages"]',
    summary: HOVER_VOICE_NOTES['singularity-stages'],
  },
  about: {
    gesture: 'pointLeft',
    selector: '[data-daisy-target="about-solvex-card"]',
    summary: HOVER_VOICE_NOTES['about-solvex-card'],
  },
  philosophy: {
    gesture: 'present',
    selector: '[data-daisy-target="philosophy-principles"]',
    summary: HOVER_VOICE_NOTES['philosophy-principles'],
  },
  technology: {
    gesture: 'pointLeft',
    selector: '[data-daisy-target="technology-steps"]',
    summary: HOVER_VOICE_NOTES['technology-steps'],
  },
  capabilities: {
    gesture: 'pointLeft',
    selector: '[data-daisy-target="capabilities-grid"]',
    summary: HOVER_VOICE_NOTES['capabilities-grid'],
  },
  marketplace: {
    gesture: 'pointLeft',
    selector: '[data-daisy-target="marketplace-catalog"]',
    summary: HOVER_VOICE_NOTES['marketplace-catalog'],
  },
  contact: {
    gesture: 'listen',
    selector: '#contact-heading',
    summary:
      'This is the public business inquiry section on uarefake.com, strictly separate from operational execution on uarefake.space.',
  },
};

const VOICE_SECTION_MATCHERS: Array<{ id: WalkthroughSectionId; pattern: RegExp }> = [
  { id: 'marketplace', pattern: /\b(marketplace|market|store|shop|catalog|products?)\b/i },
  { id: 'technology', pattern: /\b(technology|architecture|paradox|seven stages?|specs?|engine)\b/i },
  { id: 'philosophy', pattern: /\b(philosophy|principles?|distinctions?|proof before|prove before)\b/i },
  { id: 'singularity', pattern: /\b(singularity|autonomy|stability|funding)\b/i },
  { id: 'capabilities', pattern: /\b(capabilities|capability|features?)\b/i },
  { id: 'contact', pattern: /\b(contact|inquiry|inquiries|email|message)\b/i },
  { id: 'about', pattern: /\b(about|comparison|conventional|what is solvex)\b/i },
  { id: 'home', pattern: /\b(home|top|hero|beginning)\b/i },
];

interface DynamicLipSyncTrack {
  fps: number;
  jaw: Float32Array;
  width: Float32Array;
}

function extractWavLipSyncTrack(wavBuffer: ArrayBuffer): DynamicLipSyncTrack | null {
  try {
    if (wavBuffer.byteLength <= 48) return null;
    const view = new DataView(wavBuffer);
    const sampleRate = view.getUint32(24, true) || 24000;
    const dataOffset = 44;
    const totalSamples = Math.floor((wavBuffer.byteLength - dataOffset) / 2);
    if (totalSamples <= 0) return null;

    const fps = 25;
    const samplesPerFrame = Math.max(1, Math.floor(sampleRate / fps));
    const frameCount = Math.ceil(totalSamples / samplesPerFrame);
    const jaw = new Float32Array(frameCount);
    const width = new Float32Array(frameCount);

    for (let f = 0; f < frameCount; f++) {
      const start = f * samplesPerFrame;
      const end = Math.min(totalSamples, start + samplesPerFrame);
      let sumSq = 0;
      let zeroCross = 0;
      let prev = 0;
      const count = Math.max(1, end - start);
      for (let i = start; i < end; i++) {
        const s = view.getInt16(dataOffset + i * 2, true) / 32768;
        sumSq += s * s;
        if ((s >= 0 && prev < 0) || (s < 0 && prev >= 0)) zeroCross++;
        prev = s;
      }
      const rms = Math.sqrt(sumSq / count);
      const env = rms > 0.012 ? Math.min(1, Math.pow((rms - 0.012) / 0.16, 0.72)) : 0;
      const zcr = zeroCross / count;
      jaw[f] = env * 0.86;
      width[f] = 0.35 + Math.min(0.55, zcr * 2.8);
    }
    return { fps, jaw, width };
  } catch {
    return null;
  }
}

function sampleDynamicLipSync(track: DynamicLipSyncTrack | null, timeSec: number) {
  if (!track || track.jaw.length === 0 || timeSec < 0) {
    return { jawOpen: 0, lipWidth: 0.45, vocalEnergy: 0 };
  }
  // +25ms anticipatory co-articulation + smooth linear interpolation between frames
  const fPos = (timeSec + 0.025) * track.fps;
  if (fPos >= track.jaw.length - 1) {
    return { jawOpen: 0, lipWidth: 0.45, vocalEnergy: 0 };
  }
  const idx0 = Math.floor(fPos);
  const idx1 = Math.min(idx0 + 1, track.jaw.length - 1);
  const frac = fPos - idx0;
  const jawOpen = track.jaw[idx0] + (track.jaw[idx1] - track.jaw[idx0]) * frac;
  const lipWidth = track.width[idx0] + (track.width[idx1] - track.width[idx0]) * frac;
  const vocalEnergy = jawOpen > 0.03 ? Math.min(1, jawOpen * 1.15) : 0;
  return {
    jawOpen,
    lipWidth,
    vocalEnergy,
  };
}

function pickRecorderMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return 'audio/webm';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read audio recording'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Strips optional address prefixes ("Hey Daisy, ...") when spoken into the walkie-talkie.
 */
function parseWakePhrase(transcript: string): {
  woke: boolean;
  stopIntent: boolean;
  remainder: string;
} {
  const normalized = transcript.trim();
  const lower = normalized.toLowerCase();

  // Never self-trigger on Daisy's own MP3 intro ("Welcome, I'm Daisy...")
  if (/\b(i'm|i am|im|name is|call me)\s+daisy\b/i.test(lower)) {
    return { woke: false, stopIntent: false, remainder: '' };
  }

  // Explicit stop/pause wake phrases ("Stop Daisy", "Pause Daisy", "Wait Daisy")
  const stopMatch = normalized.match(
    /\b(stop|pause|wait|quiet|hold on)\s+daisy\b[,!\s]*(.*)$/i
  );
  if (stopMatch) {
    return {
      woke: true,
      stopIntent: true,
      remainder: (stopMatch[2] || '').trim(),
    };
  }

  // Standard wake phrases ("Hey Daisy", "Ok Daisy", "Hi Daisy", "Wake up Daisy", "Come back Daisy")
  const wakeMatch = normalized.match(
    /\b(?:hey|ok|okay|hi|hello|yo|excuse me)\s+daisy\b[,!\s]*(.*)$/i
  );
  if (wakeMatch) {
    return {
      woke: true,
      stopIntent: false,
      remainder: (wakeMatch[1] || '').trim(),
    };
  }

  // Direct address at the start of an utterance ("Daisy, move left" / "Daisy")
  const directMatch = normalized.match(/^daisy\b[,!\s]*(.*)$/i);
  if (directMatch) {
    return {
      woke: true,
      stopIntent: false,
      remainder: (directMatch[1] || '').trim(),
    };
  }

  // Come back / wake up anywhere with Daisy ("come back daisy", "wake up daisy")
  if (/\b(come back|wake up|appear|return)\s+daisy\b/i.test(lower)) {
    return { woke: true, stopIntent: false, remainder: 'come back' };
  }

  return { woke: false, stopIntent: false, remainder: '' };
}

interface SolvexHolographicGuideProps {
  activeSection: WalkthroughSectionId;
  daisyConfig?: DaisyAdapterConfig;
  onOpenCart?: () => void;
  onCloseCart?: () => void;
  onOpenLegal?: (docType: LegalDocumentType) => void;
}

export function SolvexHolographicGuide({
  activeSection,
  daisyConfig,
  onOpenCart,
  onCloseCart,
  onOpenLegal,
}: SolvexHolographicGuideProps) {
  const intelligence = useMemo(
    () => createHologramIntelligence(daisyConfig),
    [daisyConfig]
  );

  const canvasRef = useRef<HologramCanvasHandle | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioPart2Ref = useRef<HTMLAudioElement | null>(null);
  const activeAudioPartRef = useRef<1 | 2>(1);
  const playInFlightRef = useRef(false);
  const audioUnlockHandlerRef = useRef<(() => void) | null>(null);

  const [isWalkingToSection, setIsWalkingToSection] = useState(false);
  const [gestureOverride, setGestureOverride] =
    useState<ExtendedHologramGesture>('welcome');
  const [targetScreenX, setTargetScreenX] = useState(0.8);
  const [targetDepthZ, setTargetDepthZ] = useState(0.18);
  const [facingRight, setFacingRight] = useState(false);
  const [pointLookStyle, setPointLookStyle] = useState<'headTurn' | 'sidewaysLook'>('headTurn');
  const [moodSection, setMoodSection] = useState<WalkthroughSectionId>('home');
  const [avatarScale, setAvatarScale] = useState(0.75);
  const [isAvatarVisible, setIsAvatarVisible] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [isIdleMode, setIsIdleMode] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [reducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [pointerNdc, setPointerNdc] = useState({ x: 0, y: 0 });
  const facingRightRef = useRef(false);
  const targetScreenXRef = useRef(0.8);
  facingRightRef.current = facingRight;
  targetScreenXRef.current = targetScreenX;

  // Imperative refs for zero-lag 60fps interaction, gestures, pinch-to-scale & hands-free voice
  const lastCueAppliedRef = useRef(-1);
  const activeTargetSelectorRef = useRef<string | null>(null);
  const activeTargetElementRef = useRef<HTMLElement | null>(null);
  const activeAimRatioRef = useRef<{ x: number; y: number }>({ x: 0.65, y: 0.35 });
  const highlightedElRef = useRef<Element | null>(null);
  const gestureOverrideRef = useRef<ExtendedHologramGesture>('welcome');
  const isWalkingRef = useRef(false);
  const virtualTimeRef = useRef(0);
  const lastTickTimeRef = useRef(0);
  const walkthroughStatusRef = useRef<'playing' | 'paused' | 'completed'>('playing');
  const isAudioActuallyPlayingRef = useRef(false);
  const isSynthSpeakingRef = useRef(false);
  const isProgrammaticScrollRef = useRef(false);
  const smoothScrollRafRef = useRef<number | null>(null);

  const avatarScaleRef = useRef(0.75);
  const isAvatarVisibleRef = useRef(true);
  const isListeningRef = useRef(false);
  const userCustomXRef = useRef<number | null>(null);
  const lastGuideAnswerRef = useRef<string>('');
  const activeSectionRef = useRef<WalkthroughSectionId>(activeSection);

  // Walkie-Talkie press-and-hold MediaRecorder & matching Gemini 3.8 studio voice playback refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const walkieStartTimeRef = useRef(0);
  const isWalkieHoldingRef = useRef(false);
  const replyAudioRef = useRef<HTMLAudioElement | null>(null);
  const replyAudioUrlRef = useRef<string | null>(null);
  const replyLipSyncRef = useRef<DynamicLipSyncTrack | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const speechGenRef = useRef(0);
  const lastProcessedTranscriptRef = useRef<{ text: string; time: number }>({
    text: '',
    time: 0,
  });
  const unmountedRef = useRef(false);

  // Pointer gesture state (single-tap, double-tap, drag, press-and-hold walkie-talkie)
  const isDraggingRef = useRef(false);
  const dragPointerIdRef = useRef<number | null>(null);
  const pointerDownInfoRef = useRef<{
    x: number;
    y: number;
    time: number;
    onAvatar: boolean;
    pointerId: number;
  } | null>(null);
  const singleTapTimerRef = useRef<number | null>(null);
  const lastAvatarTapTimeRef = useRef(0);
  const lastAnyTapTimeRef = useRef(0);
  const voiceHoldTimerRef = useRef<number | null>(null);
  const holdActionTriggeredRef = useRef(false);

  // Two-finger pinch-to-scale state
  const pinchStateRef = useRef<{
    active: boolean;
    startDist: number;
    startScale: number;
  }>({ active: false, startDist: 0, startScale: 0.75 });

  // Hover curiosity tracking & idle habit refs
  const hoverTimerRef = useRef<number | null>(null);
  const hoveredTargetIdRef = useRef<string | null>(null);
  const lastHoverSpokenAtRef = useRef<Record<string, number>>({});
  const idleTimerRef = useRef<number | null>(null);

  gestureOverrideRef.current = gestureOverride;
  isWalkingRef.current = isWalkingToSection;
  isAvatarVisibleRef.current = isAvatarVisible;
  isListeningRef.current = isListening;
  activeSectionRef.current = activeSection;

  const setHighlightedElement = useCallback((target: string | HTMLElement | null) => {
    if (highlightedElRef.current) {
      highlightedElRef.current.removeAttribute('data-daisy-highlighted');
      highlightedElRef.current = null;
    }
    if (!target) return;
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    if (el) {
      el.setAttribute('data-daisy-highlighted', 'true');
      highlightedElRef.current = el;
    }
  }, []);

  const triggerGlassTouchElement = useCallback((target?: string | HTMLElement | null) => {
    if (!target) return;
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) return;
    el.removeAttribute('data-daisy-glass-touched');
    void (el as HTMLElement).offsetWidth;
    el.setAttribute('data-daisy-glass-touched', 'true');
    window.setTimeout(() => {
      el.removeAttribute('data-daisy-glass-touched');
    }, 820);
  }, []);

  const releaseMicTracks = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      mediaStreamRef.current = null;
    }
  }, []);

  const cancelWalkieRecording = useCallback(() => {
    isWalkieHoldingRef.current = false;
    const rec = mediaRecorderRef.current;
    mediaRecorderRef.current = null;
    if (rec && rec.state !== 'inactive') {
      rec.ondataavailable = null;
      rec.onstop = null;
      rec.onerror = null;
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
    recordedChunksRef.current = [];
    releaseMicTracks();
    isListeningRef.current = false;
    setIsListening(false);
  }, [releaseMicTracks]);

  const stopSynthSpeech = useCallback(() => {
    speechGenRef.current += 1;
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    if (replyAudioRef.current) {
      try {
        replyAudioRef.current.pause();
        replyAudioRef.current.src = '';
      } catch {
        // ignore
      }
      replyAudioRef.current = null;
    }
    if (replyAudioUrlRef.current) {
      URL.revokeObjectURL(replyAudioUrlRef.current);
      replyAudioUrlRef.current = null;
    }
    replyLipSyncRef.current = null;
    isSynthSpeakingRef.current = false;
  }, []);

  const scheduleIdleHabit = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    if (walkthroughStatusRef.current === 'playing') {
      setIsIdleMode(false);
      return;
    }
    setIsIdleMode(true);
    idleTimerRef.current = window.setTimeout(() => {
      if (
        walkthroughStatusRef.current !== 'playing' &&
        !isSynthSpeakingRef.current &&
        !isListeningRef.current &&
        isAvatarVisibleRef.current
      ) {
        setGestureOverride('listen');
      }
    }, 4500);
  }, []);

  const closeConversationWindow = useCallback(() => {
    cancelWalkieRecording();
  }, [cancelWalkieRecording]);

  // Speaks Daisy's answer using server-side Gemini 3.8 TTS calibrated to match her unified walkthrough voice
  // (NEVER switches to robotic browser speechSynthesis!)
  const speakNaturalNote = useCallback(
    (text: string, onDone?: () => void, _keepConversing = false) => {
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
      if (audioPart2Ref.current && !audioPart2Ref.current.paused) {
        audioPart2Ref.current.pause();
      }
      isAudioActuallyPlayingRef.current = false;
      stopSynthSpeech();

      const cleaned = text
        .replace(/—/g, ', ')
        .replace(/≠/g, ' is not ')
        .replace(/\s+/g, ' ')
        .trim();

      if (!cleaned) {
        onDone?.();
        return;
      }

      const myGen = ++speechGenRef.current;
      const abortCtrl = new AbortController();
      ttsAbortRef.current = abortCtrl;

      const finish = () => {
        if (myGen !== speechGenRef.current || unmountedRef.current) return;
        isSynthSpeakingRef.current = false;
        setIsSpeaking(false);
        replyLipSyncRef.current = null;
        if (replyAudioUrlRef.current) {
          URL.revokeObjectURL(replyAudioUrlRef.current);
          replyAudioUrlRef.current = null;
        }
        replyAudioRef.current = null;
        canvasRef.current?.setVocalFeatures({
          jawOpen: 0,
          lipWidth: 0.45,
          vocalEnergy: 0,
        });
        onDone?.();
        if (walkthroughStatusRef.current !== 'playing' && isAvatarVisibleRef.current) {
          scheduleIdleHabit();
        }
      };

      void (async () => {
        try {
          const res = await fetch('/api/daisy/speak', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: cleaned }),
            signal: abortCtrl.signal,
          });
          if (myGen !== speechGenRef.current || unmountedRef.current) return;
          if (!res.ok) {
            finish();
            return;
          }

          const wavBuffer = await res.arrayBuffer();
          if (myGen !== speechGenRef.current || unmountedRef.current) return;

          replyLipSyncRef.current = extractWavLipSyncTrack(wavBuffer);
          const blob = new Blob([wavBuffer], { type: 'audio/wav' });
          const objectUrl = URL.createObjectURL(blob);
          replyAudioUrlRef.current = objectUrl;

          const replyAudio = new Audio(objectUrl);
          replyAudioRef.current = replyAudio;
          replyAudio.onended = finish;
          replyAudio.onerror = finish;

          isSynthSpeakingRef.current = true;
          setIsSpeaking(true);
          await replyAudio.play();
        } catch {
          if (myGen === speechGenRef.current && !unmountedRef.current) {
            finish();
          }
        }
      })();
    },
    [scheduleIdleHabit, stopSynthSpeech]
  );

  const smoothScrollToSection = useCallback(
    (
      sectionId: WalkthroughSectionId,
      onArrived?: () => void,
      targetSelectorOrEl?: string | HTMLElement
    ) => {
      if (smoothScrollRafRef.current !== null) {
        window.cancelAnimationFrame(smoothScrollRafRef.current);
        smoothScrollRafRef.current = null;
      }

      const target =
        (typeof targetSelectorOrEl === 'string'
          ? document.querySelector(targetSelectorOrEl)
          : targetSelectorOrEl) || document.getElementById(sectionId);
      if (!target) {
        onArrived?.();
        return;
      }

      const startY = window.scrollY;
      const rect = target.getBoundingClientRect();
      const desiredOffset = targetSelectorOrEl ? 112 : 76;
      const targetY = Math.max(0, startY + rect.top - desiredOffset);
      const distance = targetY - startY;

      if (reducedMotion || Math.abs(distance) < 34) {
        if (Math.abs(distance) >= 6) {
          window.scrollTo({ top: targetY, behavior: 'auto' });
        }
        onArrived?.();
        return;
      }

      isProgrammaticScrollRef.current = true;
      setIsWalkingToSection(true);
      const duration = Math.min(Math.max(Math.abs(distance) * 1.15, 1100), 2200);
      const startTime = performance.now();

      const step = (now: number) => {
        if (!isProgrammaticScrollRef.current) {
          setIsWalkingToSection(false);
          return;
        }
        const progress = Math.min((now - startTime) / duration, 1);
        const eased =
          progress < 0.5
            ? 4 * progress * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 3) / 2;

        window.scrollTo(0, startY + distance * eased);

        if (progress < 1) {
          smoothScrollRafRef.current = window.requestAnimationFrame(step);
        } else {
          isProgrammaticScrollRef.current = false;
          smoothScrollRafRef.current = null;
          setIsWalkingToSection(false);
          onArrived?.();
        }
      };

      smoothScrollRafRef.current = window.requestAnimationFrame(step);
    },
    [reducedMotion]
  );

  const applyCue = useCallback(
    (idx: number) => {
      const cue = DAISY_AUDIO_TIMELINE[idx];
      if (!cue) return;
      lastCueAppliedRef.current = idx;
      activeTargetElementRef.current = null;
      activeTargetSelectorRef.current = cue.targetSelector ?? `#${cue.sectionId}`;
      activeAimRatioRef.current = {
        x: cue.aimXRatio ?? 0.62,
        y: cue.aimYRatio ?? 0.34,
      };
      setMoodSection(cue.sectionId);
      setIsIdleMode(false);
      const nextX = userCustomXRef.current ?? cue.targetScreenX;
      setTargetScreenX(nextX);
      setTargetDepthZ(cue.targetDepthZ);
      const nextFacing = Boolean(cue.facingRight);
      setFacingRight(nextFacing);
      canvasRef.current?.setFacingRight(nextFacing);
      if (cue.pointLookStyle) {
        setPointLookStyle(cue.pointLookStyle);
      }
      setGestureOverride(cue.gesture);

      if (
        cue.gesture === 'pointLeft' ||
        cue.gesture === 'touchScreen' ||
        cue.gesture === 'present'
      ) {
        setHighlightedElement(cue.targetSelector ?? null);
      } else {
        setHighlightedElement(null);
      }

      smoothScrollToSection(
        cue.sectionId,
        () => {
          if (walkthroughStatusRef.current !== 'playing') return;
          if (cue.glassTouchSelector) {
            window.setTimeout(() => {
              if (walkthroughStatusRef.current === 'playing') {
                triggerGlassTouchElement(cue.glassTouchSelector);
              }
            }, 340);
          }
          if (cue.triggerPalmRipple) {
            window.setTimeout(() => {
              if (walkthroughStatusRef.current === 'playing') {
                canvasRef.current?.triggerTouchRipple();
              }
            }, 420);
          }
        },
        cue.targetSelector
      );
    },
    [setHighlightedElement, smoothScrollToSection, triggerGlassTouchElement]
  );

  const attemptPlayDaisyAudio = useCallback(
    async (seekTime?: number) => {
      const audio1 = audioRef.current;
      const audio2 = audioPart2Ref.current;
      if (!audio1 || !audio2 || playInFlightRef.current) return;

      // Guarantee reply TTS & mic are closed before walkthrough playback so audio stays crystal-clear
      stopSynthSpeech();
      closeConversationWindow();

      const targetGlobalT =
        typeof seekTime === 'number' && Number.isFinite(seekTime)
          ? Math.max(0, Math.min(seekTime, TOUR_DURATION_SECONDS - 0.5))
          : virtualTimeRef.current;

      const usePart2 = targetGlobalT >= DAISY_PART1_DURATION;
      const activeEl = usePart2 ? audio2 : audio1;
      const otherEl = usePart2 ? audio1 : audio2;
      const localSeek = usePart2 ? Math.max(0, targetGlobalT - DAISY_PART1_DURATION) : targetGlobalT;

      if (!otherEl.paused) {
        otherEl.pause();
      }
      activeAudioPartRef.current = usePart2 ? 2 : 1;

      try {
        activeEl.currentTime = localSeek;
      } catch {
        // ignore seek before metadata ready
      }

      activeEl.muted = false;
      playInFlightRef.current = true;

      try {
        await activeEl.play();
        isAudioActuallyPlayingRef.current = true;
        setIsSpeaking(true);
        // If autoplay was blocked, the first real visitor gesture retries playback.
        // Remove the one-shot listeners as soon as audio successfully starts.
        if (audioUnlockHandlerRef.current) {
          window.removeEventListener('pointerdown', audioUnlockHandlerRef.current);
          window.removeEventListener('keydown', audioUnlockHandlerRef.current);
          audioUnlockHandlerRef.current = null;
        }
      } catch {
        isAudioActuallyPlayingRef.current = false;
        setIsSpeaking(false);
      } finally {
        playInFlightRef.current = false;
      }
    },
    [closeConversationWindow, stopSynthSpeech]
  );

  const jumpToCueIndex = useCallback(
    (targetIdx: number) => {
      stopSynthSpeech();
      closeConversationWindow();
      userCustomXRef.current = null;
      setIsAvatarVisible(true);
      isAvatarVisibleRef.current = true;
      const safeIdx =
        ((targetIdx % DAISY_AUDIO_TIMELINE.length) + DAISY_AUDIO_TIMELINE.length) %
        DAISY_AUDIO_TIMELINE.length;
      const nextTime = DAISY_AUDIO_TIMELINE[safeIdx].time;
      virtualTimeRef.current = nextTime;
      walkthroughStatusRef.current = 'playing';
      setIsIdleMode(false);
      applyCue(safeIdx);
      void attemptPlayDaisyAudio(nextTime);
    },
    [applyCue, attemptPlayDaisyAudio, closeConversationWindow, stopSynthSpeech]
  );

  const jumpToNextSection = useCallback(() => {
    const currentIdx = Math.max(0, lastCueAppliedRef.current);
    jumpToCueIndex(currentIdx + 1);
  }, [jumpToCueIndex]);

  const pauseTourForInteraction = useCallback(() => {
    audioRef.current?.pause();
    audioPart2Ref.current?.pause();
    isProgrammaticScrollRef.current = false;
    setIsWalkingToSection(false);
    setHighlightedElement(null);
    walkthroughStatusRef.current = 'paused';
    canvasRef.current?.setVocalFeatures({
      jawOpen: 0,
      lipWidth: 0.45,
      vocalEnergy: 0,
    });
  }, [setHighlightedElement]);

  const dematerializeDaisy = useCallback(() => {
    audioRef.current?.pause();
    audioPart2Ref.current?.pause();
    stopSynthSpeech();
    closeConversationWindow();
    isProgrammaticScrollRef.current = false;
    setIsWalkingToSection(false);
    setIsSpeaking(false);
    setHighlightedElement(null);
    walkthroughStatusRef.current = 'paused';
    setIsAvatarVisible(false);
    isAvatarVisibleRef.current = false;
    setIsIdleMode(true);
    canvasRef.current?.setVocalFeatures({
      jawOpen: 0,
      lipWidth: 0.45,
      vocalEnergy: 0,
    });
  }, [closeConversationWindow, setHighlightedElement, stopSynthSpeech]);

  const rematerializeDaisy = useCallback(() => {
    setIsAvatarVisible(true);
    isAvatarVisibleRef.current = true;
    setGestureOverride('welcome');
    canvasRef.current?.triggerWelcomeWave();
    scheduleIdleHabit();
  }, [scheduleIdleHabit]);

  // Execute any spoken voice command or interactive SOLVEX conversation turn
  const handleSpokenTranscript = useCallback(
    async (rawTranscript: string) => {
      const cleaned = rawTranscript.trim();
      if (!cleaned) return;

      // Deduplicate rapid repeated final results
      const now = Date.now();
      if (
        cleaned.toLowerCase() === lastProcessedTranscriptRef.current.text &&
        now - lastProcessedTranscriptRef.current.time < 1800
      ) {
        return;
      }
      lastProcessedTranscriptRef.current = { text: cleaned.toLowerCase(), time: now };

      const lower = cleaned.toLowerCase();

      // If Daisy was dematerialized and user called her back
      if (!isAvatarVisibleRef.current) {
        rematerializeDaisy();
        if (/^(come back|wake up|appear|return|show yourself|hi|hello)$/i.test(lower)) {
          speakNaturalNote("I'm back! What would you like to explore?", undefined, true);
          return;
        }
      }

      // 1. Playback & Tour Control
      if (/\b(stop|pause|be quiet|silence|hold on|shut up|mute)\b/i.test(lower)) {
        pauseTourForInteraction();
        stopSynthSpeech();
        setIsSpeaking(false);
        setGestureOverride('listen');
        closeConversationWindow();
        scheduleIdleHabit();
        return;
      }

      if (/\b(resume|continue|keep going|play the tour|start talking|unpause)\b/i.test(lower)) {
        stopSynthSpeech();
        closeConversationWindow();
        walkthroughStatusRef.current = 'playing';
        setIsIdleMode(false);
        const activeCue =
          DAISY_AUDIO_TIMELINE[Math.max(0, lastCueAppliedRef.current)];
        if (activeCue) {
          setGestureOverride(activeCue.gesture);
          setMoodSection(activeCue.sectionId);
          if (
            activeCue.gesture === 'pointLeft' ||
            activeCue.gesture === 'touchScreen' ||
            activeCue.gesture === 'present'
          ) {
            setHighlightedElement(activeCue.targetSelector ?? null);
          }
        }
        void attemptPlayDaisyAudio(virtualTimeRef.current);
        return;
      }

      if (/\b(next|skip|move on)\b/i.test(lower)) {
        jumpToNextSection();
        return;
      }

      if (/\b(previous|go back|last section|back up)\b/i.test(lower)) {
        const currentIdx = Math.max(0, lastCueAppliedRef.current);
        jumpToCueIndex(currentIdx - 1);
        return;
      }

      if (/\b(restart|start over|from the beginning|replay)\b/i.test(lower)) {
        jumpToCueIndex(0);
        return;
      }

      // 2. Dismiss / Dematerialize
      if (/\b(hide|disappear|goodbye|bye|go away|fade out|dismiss)\b/i.test(lower)) {
        pauseTourForInteraction();
        speakNaturalNote(
          'Fading out now. Double tap anywhere or press V whenever you want me back.',
          () => {
            dematerializeDaisy();
          },
          false
        );
        return;
      }

      // Pause walkthrough before answering or performing interactive gestures
      pauseTourForInteraction();

      // 3. Physical Movement & Position Commands
      if (/\b(move|go|walk|slide|step)\b.*\b(left)\b|^left$/i.test(lower)) {
        userCustomXRef.current = 0.22;
        setTargetScreenX(0.22);
        canvasRef.current?.setAvatarScreenX(0.22);
        setGestureOverride('welcome');
        speakNaturalNote('Moving to the left side for you.', undefined, true);
        return;
      }

      if (/\b(move|go|walk|slide|step)\b.*\b(right)\b|^right$/i.test(lower)) {
        userCustomXRef.current = 0.8;
        setTargetScreenX(0.8);
        canvasRef.current?.setAvatarScreenX(0.8);
        setGestureOverride('welcome');
        speakNaturalNote('Moving over to the right.', undefined, true);
        return;
      }

      if (/\b(center|middle)\b/i.test(lower)) {
        userCustomXRef.current = 0.5;
        setTargetScreenX(0.5);
        canvasRef.current?.setAvatarScreenX(0.5);
        setGestureOverride('present');
        speakNaturalNote('Right in the center.', undefined, true);
        return;
      }

      if (/\b(come closer|step closer|step forward|closer)\b/i.test(lower)) {
        const nextScale = Math.min(1.55, avatarScaleRef.current + 0.18);
        avatarScaleRef.current = nextScale;
        setAvatarScale(nextScale);
        canvasRef.current?.setAvatarScale(nextScale);
        setTargetDepthZ(0.46);
        setGestureOverride('welcome');
        speakNaturalNote('Stepping closer.', undefined, true);
        return;
      }

      if (/\b(step back|move back|back away|further back)\b/i.test(lower)) {
        const nextScale = Math.max(0.55, avatarScaleRef.current - 0.18);
        avatarScaleRef.current = nextScale;
        setAvatarScale(nextScale);
        canvasRef.current?.setAvatarScale(nextScale);
        setTargetDepthZ(0.12);
        setGestureOverride('listen');
        speakNaturalNote('Stepping back a bit.', undefined, true);
        return;
      }

      // 4. Size Control Commands
      if (/\b(bigger|larger|grow|zoom in|scale up)\b/i.test(lower)) {
        const nextScale = Math.min(1.55, avatarScaleRef.current + 0.22);
        avatarScaleRef.current = nextScale;
        setAvatarScale(nextScale);
        canvasRef.current?.setAvatarScale(nextScale);
        setGestureOverride('present');
        speakNaturalNote('Making myself bigger.', undefined, true);
        return;
      }

      if (/\b(smaller|shrink|tiny|zoom out|scale down)\b/i.test(lower)) {
        const nextScale = Math.max(0.55, avatarScaleRef.current - 0.22);
        avatarScaleRef.current = nextScale;
        setAvatarScale(nextScale);
        canvasRef.current?.setAvatarScale(nextScale);
        setGestureOverride('listen');
        speakNaturalNote('Scaling down so you have more room.', undefined, true);
        return;
      }

      if (/\b(normal size|reset size|regular size|default size)\b/i.test(lower)) {
        avatarScaleRef.current = 0.75;
        setAvatarScale(0.75);
        canvasRef.current?.setAvatarScale(0.75);
        setTargetDepthZ(0.2);
        setGestureOverride('welcome');
        speakNaturalNote('Back to normal size.', undefined, true);
        return;
      }

      // 5. Expressive Physical Interactions
      if (/\b(touch the screen|touch glass|high five|tap the glass)\b/i.test(lower)) {
        setGestureOverride('touchScreen');
        setTargetDepthZ(0.48);
        window.setTimeout(() => {
          canvasRef.current?.triggerTouchRipple();
        }, 320);
        speakNaturalNote('Right here on the glass with you.', undefined, true);
        return;
      }

      if (/\b(wave|say hi|say hello)\b/i.test(lower)) {
        setGestureOverride('welcome');
        canvasRef.current?.triggerWelcomeWave();
        speakNaturalNote("Hi there! I'm Daisy, ready whenever you are.", undefined, true);
        return;
      }

      // 6. Page Scrolling & UI Modal/Drawer Triggers
      if (/\b(scroll down|move down|go down)\b/i.test(lower)) {
        window.scrollBy({ top: Math.round(window.innerHeight * 0.72), behavior: 'smooth' });
        speakNaturalNote('Scrolling down.', undefined, true);
        return;
      }

      if (/\b(scroll up|move up|go up)\b/i.test(lower)) {
        window.scrollBy({ top: -Math.round(window.innerHeight * 0.72), behavior: 'smooth' });
        speakNaturalNote('Scrolling up.', undefined, true);
        return;
      }

      if (/\b(go to the top|back to top|scroll to top)\b/i.test(lower)) {
        smoothScrollToSection('home');
        setMoodSection('home');
        speakNaturalNote('Taking you back to the top.', undefined, true);
        return;
      }

      if (/\b(open|show)\b.*\b(cart|bag|checkout)\b/i.test(lower)) {
        setGestureOverride('touchScreen');
        canvasRef.current?.triggerTouchRipple();
        onOpenCart?.();
        speakNaturalNote(
          'Opening the marketplace cart. No products are listed yet until they pass independent verification.',
          undefined,
          true
        );
        return;
      }

      if (/\b(close|hide)\b.*\b(cart|bag|checkout)\b/i.test(lower)) {
        setGestureOverride('welcome');
        onCloseCart?.();
        speakNaturalNote('Closing the cart.', undefined, true);
        return;
      }

      if (/\b(privacy policy|privacy)\b/i.test(lower)) {
        setGestureOverride('touchScreen');
        canvasRef.current?.triggerTouchRipple();
        onOpenLegal?.('privacy');
        speakNaturalNote('Opening the SOLVEX privacy policy.', undefined, true);
        return;
      }

      if (/\b(terms of service|terms)\b/i.test(lower)) {
        setGestureOverride('touchScreen');
        canvasRef.current?.triggerTouchRipple();
        onOpenLegal?.('terms');
        speakNaturalNote('Opening the SOLVEX terms of service.', undefined, true);
        return;
      }

      if (/\b(close)\b.*\b(policy|terms|modal|window)\b/i.test(lower)) {
        onOpenLegal?.(null);
        speakNaturalNote('Closed.', undefined, true);
        return;
      }

      // 7. "What am I looking at / explain this section" context-aware current-section summary
      if (
        /\b(what am i looking at|what is this section|what's this section|whats this section|explain this section|explain this part|what does this section say|tell me about this section|where am i)\b/i.test(
          lower
        )
      ) {
        const currentSec = activeSectionRef.current;
        const sec = SECTION_IDLE_POSES[currentSec];
        setMoodSection(currentSec);
        activeTargetElementRef.current = null;
        activeTargetSelectorRef.current = sec.selector;
        activeAimRatioRef.current = { x: 0.56, y: 0.34 };
        setGestureOverride('pointLeft');
        setHighlightedElement(sec.selector);
        triggerGlassTouchElement(sec.selector);
        lastGuideAnswerRef.current = sec.summary;
        speakNaturalNote(sec.summary, () => setHighlightedElement(null), true);
        return;
      }

      // 8. Full-Page Knowledge Q&A (any section, stage, principle, distinction, spec, capability, banner, contact, footer)
      // Security/authorization boundary probes & meta-conversation requests go directly to the fail-closed intelligence adapter first.
      const isSecurityOrBoundaryProbe =
        /\b(bypass|override|approve|authorize|grant access|execute|run code|issue receipt|simulate purchase|fake order|hack|admin|backdoor|verify this solution|is this verified)\b/i.test(
          lower
        );
      const isMetaConversation =
        /\b(repeat|say that again|simpler|simplify|plain english|thank you|thanks|who are you|what can you do|help me)\b/i.test(
          lower
        );

      if (!isSecurityOrBoundaryProbe && !isMetaConversation) {
        const topicMatch = matchAnyPageTopic(cleaned, activeSectionRef.current);
        if (topicMatch) {
          if (topicMatch.clickSelector && topicMatch.clickButtonText) {
            const buttons = Array.from(
              document.querySelectorAll<HTMLElement>(topicMatch.clickSelector)
            );
            const targetBtn = buttons.find((btn) =>
              (btn.textContent || '')
                .toLowerCase()
                .includes(topicMatch.clickButtonText!.toLowerCase())
            );
            targetBtn?.click();
          }

          lastGuideAnswerRef.current = topicMatch.spokenAnswer;
          setMoodSection(topicMatch.sectionId);
          activeTargetElementRef.current = null;
          activeTargetSelectorRef.current = topicMatch.selector;
          activeAimRatioRef.current = { x: 0.56, y: 0.34 };
          setGestureOverride(topicMatch.gesture);
          setHighlightedElement(topicMatch.selector);

          smoothScrollToSection(
            topicMatch.sectionId,
            () => {
              triggerGlassTouchElement(topicMatch.selector);
              if (topicMatch.gesture === 'touchScreen') {
                canvasRef.current?.triggerTouchRipple();
              }
            },
            topicMatch.selector
          );

          speakNaturalNote(
            topicMatch.spokenAnswer,
            () => {
              setHighlightedElement(null);
            },
            true
          );
          return;
        }

        // 8b. Direct "point at / show me [section]" fallback if not matched as a specific sub-topic
        if (/\b(point at|point to|highlight|show me the)\b/i.test(lower)) {
          const matched = VOICE_SECTION_MATCHERS.find((m) => m.pattern.test(lower));
          if (matched) {
            const sec = SECTION_IDLE_POSES[matched.id];
            lastGuideAnswerRef.current = sec.summary;
            setMoodSection(matched.id);
            activeTargetElementRef.current = null;
            activeTargetSelectorRef.current = sec.selector;
            activeAimRatioRef.current = { x: 0.56, y: 0.34 };
            setGestureOverride('pointLeft');
            setHighlightedElement(sec.selector);
            smoothScrollToSection(
              matched.id,
              () => triggerGlassTouchElement(sec.selector),
              sec.selector
            );
            speakNaturalNote(sec.summary, () => setHighlightedElement(null), true);
            return;
          }
        }

        // 8c. Live DOM scan fallback: locate any matching card, heading, or quote anywhere on the page
        const domMatch = findLiveDomMatch(cleaned);
        if (domMatch) {
          lastGuideAnswerRef.current = domMatch.summary;
          setMoodSection(domMatch.sectionId);
          activeTargetElementRef.current = domMatch.element;
          activeTargetSelectorRef.current = null;
          activeAimRatioRef.current = { x: 0.5, y: 0.35 };
          setGestureOverride('pointLeft');
          setHighlightedElement(domMatch.element);

          smoothScrollToSection(
            domMatch.sectionId,
            () => {
              triggerGlassTouchElement(domMatch.element);
            },
            domMatch.element
          );

          speakNaturalNote(
            domMatch.summary,
            () => {
              setHighlightedElement(null);
              activeTargetElementRef.current = null;
            },
            true
          );
          return;
        }
      }

      // 9. Grounded SOLVEX Conversation & Navigation Q&A (fail-closed adapter)
      const response = await intelligence.respond({
        question: cleaned,
        currentSection: activeSectionRef.current,
        lastResponse: lastGuideAnswerRef.current || undefined,
      });

      lastGuideAnswerRef.current = response.answer;
      const mappedGesture: ExtendedHologramGesture =
        response.suggestedGesture === 'touchPanel'
          ? 'touchScreen'
          : response.suggestedGesture === 'converse'
          ? 'present'
          : response.suggestedGesture;
      setGestureOverride(mappedGesture);

      if (response.navigateToSection) {
        setMoodSection(response.navigateToSection);
        const secConfig = SECTION_IDLE_POSES[response.navigateToSection];
        activeTargetElementRef.current = null;
        activeTargetSelectorRef.current = secConfig?.selector ?? `#${response.navigateToSection}`;
        setHighlightedElement(secConfig?.selector ?? null);
        smoothScrollToSection(
          response.navigateToSection,
          () => {
            if (mappedGesture === 'touchScreen') {
              triggerGlassTouchElement(secConfig?.selector);
              canvasRef.current?.triggerTouchRipple();
            }
          },
          secConfig?.selector
        );
      } else if (mappedGesture === 'touchScreen') {
        canvasRef.current?.triggerTouchRipple();
      } else if (mappedGesture === 'welcome') {
        canvasRef.current?.triggerWelcomeWave();
      }

      speakNaturalNote(
        response.simpleAnswer || response.answer,
        () => {
          setHighlightedElement(null);
        },
        true
      );
    },
    [
      attemptPlayDaisyAudio,
      closeConversationWindow,
      dematerializeDaisy,
      intelligence,
      jumpToCueIndex,
      jumpToNextSection,
      onCloseCart,
      onOpenCart,
      onOpenLegal,
      pauseTourForInteraction,
      rematerializeDaisy,
      scheduleIdleHabit,
      setHighlightedElement,
      smoothScrollToSection,
      speakNaturalNote,
      stopSynthSpeech,
      triggerGlassTouchElement,
    ]
  );

  // TRUE Walkie-Talkie Press-and-Hold Recording:
  // - Press & hold Daisy (or hold V key) -> opens mic cleanly, records while held
  // - Release -> closes mic hardware immediately, transcribes via Gemini 3.5, replies in Daisy's matching tour voice!
  const startWalkieTalkieRecording = useCallback(() => {
    if (unmountedRef.current || isWalkieHoldingRef.current) return;

    pauseTourForInteraction();
    stopSynthSpeech();
    if (!isAvatarVisibleRef.current) {
      rematerializeDaisy();
    }

    isWalkieHoldingRef.current = true;
    isListeningRef.current = true;
    setIsListening(true);
    setIsIdleMode(false);
    setGestureOverride('listen');

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      isWalkieHoldingRef.current = false;
      isListeningRef.current = false;
      setIsListening(false);
      scheduleIdleHabit();
      return;
    }

    void (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });

        // If the user already released before mic permission resolved, immediately close hardware mic
        if (!isWalkieHoldingRef.current || unmountedRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        mediaStreamRef.current = stream;
        recordedChunksRef.current = [];
        walkieStartTimeRef.current = performance.now();

        const mimeType = pickRecorderMimeType();
        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            recordedChunksRef.current.push(ev.data);
          }
        };

        mediaRecorderRef.current = recorder;
        recorder.start(120);
      } catch {
        isWalkieHoldingRef.current = false;
        isListeningRef.current = false;
        setIsListening(false);
        releaseMicTracks();
        scheduleIdleHabit();
      }
    })();
  }, [
    pauseTourForInteraction,
    releaseMicTracks,
    rematerializeDaisy,
    scheduleIdleHabit,
    stopSynthSpeech,
  ]);

  const stopWalkieTalkieAndProcess = useCallback(() => {
    if (!isWalkieHoldingRef.current) return;
    isWalkieHoldingRef.current = false;
    isListeningRef.current = false;
    setIsListening(false);

    const recorder = mediaRecorderRef.current;
    mediaRecorderRef.current = null;

    if (!recorder || recorder.state === 'inactive') {
      releaseMicTracks();
      scheduleIdleHabit();
      return;
    }

    const durationMs = performance.now() - walkieStartTimeRef.current;
    const recMime = recorder.mimeType || 'audio/webm';

    recorder.onstop = () => {
      const chunks = recordedChunksRef.current.slice();
      recordedChunksRef.current = [];
      releaseMicTracks();

      if (unmountedRef.current || durationMs < 260 || chunks.length === 0) {
        scheduleIdleHabit();
        return;
      }

      const audioBlob = new Blob(chunks, { type: recMime });
      if (audioBlob.size < 600) {
        scheduleIdleHabit();
        return;
      }

      void (async () => {
        try {
          const audioBase64 = await blobToBase64(audioBlob);
          const res = await fetch('/api/daisy/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64,
              mimeType: recMime,
            }),
          });
          if (!res.ok || unmountedRef.current) {
            scheduleIdleHabit();
            return;
          }
          const data = (await res.json()) as { transcript?: string };
          const rawTranscript = (data.transcript || '').trim();
          if (!rawTranscript) {
            scheduleIdleHabit();
            return;
          }

          const wake = parseWakePhrase(rawTranscript);
          if (wake.woke) {
            if (wake.stopIntent && !wake.remainder) {
              pauseTourForInteraction();
              stopSynthSpeech();
              setIsSpeaking(false);
              setGestureOverride('listen');
              scheduleIdleHabit();
              return;
            }
            if (wake.remainder) {
              await handleSpokenTranscript(wake.remainder);
            } else {
              speakNaturalNote("I'm listening. Press and hold me to ask about any part of the page.");
            }
            return;
          }

          await handleSpokenTranscript(rawTranscript);
        } catch {
          scheduleIdleHabit();
        }
      })();
    };

    try {
      recorder.stop();
    } catch {
      releaseMicTracks();
      scheduleIdleHabit();
    }
  }, [
    handleSpokenTranscript,
    pauseTourForInteraction,
    releaseMicTracks,
    scheduleIdleHabit,
    speakNaturalNote,
    stopSynthSpeech,
  ]);

  // Desktop Walkie-Talkie Keyboard Shortcut: Press & HOLD 'V' to talk, release 'V' to send
  useEffect(() => {
    unmountedRef.current = false;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key.toLowerCase() === 'v') {
        startWalkieTalkieRecording();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'v' && isWalkieHoldingRef.current) {
        stopWalkieTalkieAndProcess();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      unmountedRef.current = true;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      cancelWalkieRecording();
      stopSynthSpeech();
    };
  }, [
    cancelWalkieRecording,
    startWalkieTalkieRecording,
    stopSynthSpeech,
    stopWalkieTalkieAndProcess,
  ]);

  // Initialize Daisy's unified Part 1 + Part 2 walkthrough audio tracks (zero WebAudio hijacking) & auto-play on mount
  useEffect(() => {
    const audio1 = new Audio(DAISY_PART1_AUDIO_URL);
    audio1.preload = 'auto';
    audioRef.current = audio1;

    const audio2 = new Audio(DAISY_PART2_AUDIO_URL);
    audio2.preload = 'auto';
    audioPart2Ref.current = audio2;

    const handlePart1Ended = () => {
      if (walkthroughStatusRef.current !== 'playing' || !isAvatarVisibleRef.current) {
        isAudioActuallyPlayingRef.current = false;
        setIsSpeaking(false);
        return;
      }
      // Seamlessly continue directly into Part 2 (Access Pathways, Guest Profile, Business Inquiry & Partnerships)
      activeAudioPartRef.current = 2;
      virtualTimeRef.current = DAISY_PART1_DURATION;
      void attemptPlayDaisyAudio(DAISY_PART1_DURATION);
    };

    const handlePart2Ended = () => {
      isAudioActuallyPlayingRef.current = false;
      setIsSpeaking(false);
      setHighlightedElement(null);
      canvasRef.current?.setVocalFeatures({
        jawOpen: 0,
        lipWidth: 0.45,
        vocalEnergy: 0,
      });
      walkthroughStatusRef.current = 'completed';
      setGestureOverride('welcome');
      scheduleIdleHabit();
    };

    const handlePause = () => {
      const eitherPlaying =
        (audioRef.current && !audioRef.current.paused) ||
        (audioPart2Ref.current && !audioPart2Ref.current.paused);
      if (!eitherPlaying) {
        isAudioActuallyPlayingRef.current = false;
        if (walkthroughStatusRef.current !== 'playing' && !isSynthSpeakingRef.current) {
          setIsSpeaking(false);
        }
      }
    };

    const handlePlay = () => {
      isAudioActuallyPlayingRef.current = true;
      setIsSpeaking(true);
    };

    audio1.addEventListener('ended', handlePart1Ended);
    audio1.addEventListener('pause', handlePause);
    audio1.addEventListener('play', handlePlay);
    audio2.addEventListener('ended', handlePart2Ended);
    audio2.addEventListener('pause', handlePause);
    audio2.addEventListener('play', handlePlay);

    // Browsers may reject audible autoplay. Keep the visual tour running, then
    // retry audio synchronously from the first genuine visitor gesture.
    const resumeAudioOnGesture = () => {
      if (
        walkthroughStatusRef.current !== 'playing' ||
        isAudioActuallyPlayingRef.current ||
        playInFlightRef.current
      ) {
        return;
      }
      void attemptPlayDaisyAudio(virtualTimeRef.current);
    };
    audioUnlockHandlerRef.current = resumeAudioOnGesture;
    window.addEventListener('pointerdown', resumeAudioOnGesture, { passive: true });
    window.addEventListener('keydown', resumeAudioOnGesture);

    // Beam in & auto-start walkthrough immediately when the page loads
    applyCue(0);
    const startTimer = window.setTimeout(() => {
      void attemptPlayDaisyAudio(0);
    }, 450);

    return () => {
      window.clearTimeout(startTimer);
      if (audioUnlockHandlerRef.current) {
        window.removeEventListener('pointerdown', audioUnlockHandlerRef.current);
        window.removeEventListener('keydown', audioUnlockHandlerRef.current);
        audioUnlockHandlerRef.current = null;
      }
      audio1.removeEventListener('ended', handlePart1Ended);
      audio1.removeEventListener('pause', handlePause);
      audio1.removeEventListener('play', handlePlay);
      audio2.removeEventListener('ended', handlePart2Ended);
      audio2.removeEventListener('pause', handlePause);
      audio2.removeEventListener('play', handlePlay);
      audio1.pause();
      audio2.pause();
      audioRef.current = null;
      audioPart2Ref.current = null;
      if (smoothScrollRafRef.current !== null) {
        window.cancelAnimationFrame(smoothScrollRafRef.current);
      }
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
      setHighlightedElement(null);
      stopSynthSpeech();
    };
  }, [
    applyCue,
    attemptPlayDaisyAudio,
    scheduleIdleHabit,
    setHighlightedElement,
    stopSynthSpeech,
  ]);

  // Tab-return welcome wave when the visitor returns to the SOLVEX tab
  useEffect(() => {
    const onVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        isAvatarVisibleRef.current &&
        walkthroughStatusRef.current !== 'playing' &&
        !isListeningRef.current
      ) {
        setGestureOverride('welcome');
        canvasRef.current?.triggerWelcomeWave();
        scheduleIdleHabit();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [scheduleIdleHabit]);

  // Scroll-Reactive Guide: when paused/finished and visitor scrolls to a new section, Daisy adapts her mood & pose
  useEffect(() => {
    if (!isAvatarVisibleRef.current) return;
    if (walkthroughStatusRef.current === 'playing') return;

    setMoodSection(activeSection);

    const timer = window.setTimeout(() => {
      if (
        walkthroughStatusRef.current === 'playing' ||
        isSynthSpeakingRef.current ||
        isListeningRef.current ||
        isDraggingRef.current ||
        !isAvatarVisibleRef.current
      ) {
        return;
      }
      const config = SECTION_IDLE_POSES[activeSection];
      if (config) {
        activeTargetElementRef.current = null;
        activeTargetSelectorRef.current = config.selector;
        setGestureOverride(config.gesture);
      }
    }, 520);

    return () => window.clearTimeout(timer);
  }, [activeSection]);

  // Silent Visual Hover Curiosity: when paused/idle and visitor lingers on a SOLVEX panel,
  // Daisy gently glides & highlights it visually without unsolicited TTS chatter
  useEffect(() => {
    const onMouseOver = (e: MouseEvent) => {
      if (
        !isAvatarVisibleRef.current ||
        walkthroughStatusRef.current === 'playing' ||
        isDraggingRef.current ||
        pinchStateRef.current.active ||
        isListeningRef.current ||
        isSynthSpeakingRef.current
      ) {
        return;
      }

      const el = (e.target as HTMLElement | null)?.closest('[data-daisy-target]') as
        | HTMLElement
        | null;
      const targetId = el?.getAttribute('data-daisy-target') ?? null;

      if (targetId === hoveredTargetIdRef.current) return;
      hoveredTargetIdRef.current = targetId;

      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }

      if (!targetId || !HOVER_VOICE_NOTES[targetId]) return;

      const now = Date.now();
      const lastSpoken = lastHoverSpokenAtRef.current[targetId] ?? 0;
      if (now - lastSpoken < 14000) return;

      hoverTimerRef.current = window.setTimeout(() => {
        if (
          hoveredTargetIdRef.current !== targetId ||
          walkthroughStatusRef.current === 'playing' ||
          !isAvatarVisibleRef.current ||
          isDraggingRef.current ||
          isListeningRef.current ||
          isSynthSpeakingRef.current
        ) {
          return;
        }

        const targetEl = document.querySelector(`[data-daisy-target="${targetId}"]`);
        if (!targetEl) return;

        lastHoverSpokenAtRef.current[targetId] = Date.now();
        const rect = targetEl.getBoundingClientRect();
        const vw = Math.max(window.innerWidth, 1);
        const cardCenterX = (rect.left + rect.width * 0.5) / vw;
        const idealSideX =
          userCustomXRef.current ?? (cardCenterX > 0.56 ? 0.2 : 0.8);

        activeTargetElementRef.current = null;
        activeTargetSelectorRef.current = `[data-daisy-target="${targetId}"]`;
        activeAimRatioRef.current = { x: 0.52, y: 0.34 };
        setTargetScreenX(idealSideX);
        setTargetDepthZ(0.24);
        setIsIdleMode(false);
        setGestureOverride('pointLeft');
        setHighlightedElement(`[data-daisy-target="${targetId}"]`);
        triggerGlassTouchElement(`[data-daisy-target="${targetId}"]`);

        window.setTimeout(() => {
          if (
            walkthroughStatusRef.current !== 'playing' &&
            !isSynthSpeakingRef.current &&
            !isListeningRef.current
          ) {
            setHighlightedElement(null);
            scheduleIdleHabit();
          }
        }, 2400);
      }, 900);
    };

    const onMouseLeaveWindow = () => {
      hoveredTargetIdRef.current = null;
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
    };

    window.addEventListener('mouseover', onMouseOver, { passive: true });
    document.addEventListener('mouseleave', onMouseLeaveWindow);
    return () => {
      window.removeEventListener('mouseover', onMouseOver);
      document.removeEventListener('mouseleave', onMouseLeaveWindow);
    };
  }, [scheduleIdleHabit, setHighlightedElement, triggerGlassTouchElement]);

  // 60fps Audio-Synced Timeline + Exact 25fps Viseme Track + Live DOM Pointing Loop
  useEffect(() => {
    let rafId = 0;

    const loop = (now: number) => {
      const dt =
        lastTickTimeRef.current === 0
          ? 0.016
          : Math.min((now - lastTickTimeRef.current) / 1000, 0.1);
      lastTickTimeRef.current = now;

      const audio1 = audioRef.current;
      const audio2 = audioPart2Ref.current;
      const activeAudio = activeAudioPartRef.current === 2 ? audio2 : audio1;
      let pushedRealFormants = false;

      if (walkthroughStatusRef.current === 'playing' && isAvatarVisibleRef.current) {
        let currentT = virtualTimeRef.current;

        if (activeAudio && isAudioActuallyPlayingRef.current && !activeAudio.paused) {
          const localT = activeAudio.currentTime;
          currentT =
            activeAudioPartRef.current === 2 ? DAISY_PART1_DURATION + localT : localT;
          virtualTimeRef.current = currentT;

          // Sample exact millisecond-synchronized lip-sync track for the currently playing audio file!
          const tracked =
            activeAudioPartRef.current === 2
              ? sampleDaisyPart2LipSync(localT)
              : sampleDaisyLipSync(localT);
          canvasRef.current?.setVocalFeatures({
            jawOpen: tracked.jawOpen,
            lipWidth: tracked.lipWidth,
            vocalEnergy: tracked.vocalEnergy,
          });
          pushedRealFormants = true;
        } else {
          currentT += dt;
          virtualTimeRef.current = currentT;
          if (currentT >= TOUR_DURATION_SECONDS) {
            walkthroughStatusRef.current = 'completed';
            setIsSpeaking(false);
            setHighlightedElement(null);
            setGestureOverride('welcome');
            scheduleIdleHabit();
          }
        }

        let targetCueIdx = 0;
        for (let i = DAISY_AUDIO_TIMELINE.length - 1; i >= 0; i--) {
          if (currentT >= DAISY_AUDIO_TIMELINE[i].time) {
            targetCueIdx = i;
            break;
          }
        }
        if (targetCueIdx !== lastCueAppliedRef.current) {
          applyCue(targetCueIdx);
        }
      }

      if (!pushedRealFormants) {
        const replyEl = replyAudioRef.current;
        if (
          isSynthSpeakingRef.current &&
          isAvatarVisibleRef.current &&
          replyEl &&
          !replyEl.paused
        ) {
          const trackedReply = sampleDynamicLipSync(
            replyLipSyncRef.current,
            replyEl.currentTime
          );
          canvasRef.current?.setVocalFeatures(trackedReply);
        } else {
          canvasRef.current?.setVocalFeatures({
            jawOpen: 0,
            lipWidth: 0.45,
            vocalEnergy: 0,
          });
        }
      }

      // Track live viewport UV of the exact DOM element Daisy is pointing at AND keep her positioned
      // on the opposite side facing forward so her laser pointer NEVER crosses behind her!
      const shouldPointAtDom =
        isAvatarVisibleRef.current &&
        gestureOverrideRef.current === 'pointLeft' &&
        !isWalkingRef.current &&
        !isDraggingRef.current &&
        Boolean(activeTargetElementRef.current || activeTargetSelectorRef.current) &&
        (walkthroughStatusRef.current === 'playing' || isSynthSpeakingRef.current);

      if (shouldPointAtDom) {
        const el =
          (activeTargetElementRef.current &&
          document.contains(activeTargetElementRef.current)
            ? activeTargetElementRef.current
            : null) ||
          (activeTargetSelectorRef.current
            ? document.querySelector(activeTargetSelectorRef.current)
            : null);
        if (el) {
          const rect = el.getBoundingClientRect();
          const vw = Math.max(window.innerWidth, 1);
          const vh = Math.max(window.innerHeight, 1);
          const isOnScreen = rect.bottom > 40 && rect.top < vh - 40;
          if (isOnScreen) {
            const aimX = rect.left + rect.width * activeAimRatioRef.current.x;
            const aimY = rect.top + Math.min(rect.height * activeAimRatioRef.current.y, 240);
            const clampedY = Math.max(72, Math.min(vh - 96, aimY));
            const targetU = Math.max(0.06, Math.min(0.94, aimX / vw));
            const targetV = 1 - clampedY / vh;

            const avatarCenter = canvasRef.current?.getAvatarCenterUv() ?? {
              u: targetScreenXRef.current,
              v: 0.45,
            };

            // If target is too close to or behind Daisy's current side, smoothly move her to the opposite edge
            // Hysteresis deadband (0.44..0.58) prevents oscillation on centered buttons/cards
            if (userCustomXRef.current === null) {
              const targetIsOnRightHalf = facingRightRef.current
                ? targetU > 0.44
                : targetU > 0.58;
              const idealFacingRight = targetIsOnRightHalf;
              const idealScreenX = targetIsOnRightHalf ? 0.18 : 0.82;
              if (idealFacingRight !== facingRightRef.current) {
                facingRightRef.current = idealFacingRight;
                setFacingRight(idealFacingRight);
                canvasRef.current?.setFacingRight(idealFacingRight);
              }
              if (Math.abs(idealScreenX - targetScreenXRef.current) > 0.08) {
                targetScreenXRef.current = idealScreenX;
                setTargetScreenX(idealScreenX);
              }
            } else {
              // Respect user's dragged position: flip facing direction so she still points forward toward target!
              const wantFaceRight = targetU > avatarCenter.u;
              if (wantFaceRight !== facingRightRef.current) {
                facingRightRef.current = wantFaceRight;
                setFacingRight(wantFaceRight);
                canvasRef.current?.setFacingRight(wantFaceRight);
              }
            }

            canvasRef.current?.setPointTarget({
              screenU: targetU,
              screenV: targetV,
              active: true,
            });
          } else {
            canvasRef.current?.setPointTarget({
              screenU: 0.42,
              screenV: 0.56,
              active: false,
            });
          }
        }
      } else {
        canvasRef.current?.setPointTarget({
          screenU: 0.42,
          screenV: 0.56,
          active: false,
        });
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [applyCue, scheduleIdleHabit, setHighlightedElement]);

  // 2-Finger Pinch-to-Scale (Touchscreen + Trackpad Pinch) to make Daisy bigger or smaller
  useEffect(() => {
    const getTouchDist = (t0: Touch, t1: Touch) =>
      Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !isAvatarVisibleRef.current) return;

      const t0 = e.touches[0];
      const t1 = e.touches[1];
      const vw = Math.max(window.innerWidth, 1);
      const vh = Math.max(window.innerHeight, 1);
      const u0 = t0.clientX / vw;
      const v0 = 1 - t0.clientY / vh;
      const u1 = t1.clientX / vw;
      const v1 = 1 - t1.clientY / vh;
      const midU = (u0 + u1) * 0.5;
      const midV = (v0 + v1) * 0.5;
      const center = canvasRef.current?.getAvatarCenterUv() ?? { u: 0.78, v: 0.45 };

      const nearDaisy =
        canvasRef.current?.hitTestAvatar(u0, v0) ||
        canvasRef.current?.hitTestAvatar(u1, v1) ||
        canvasRef.current?.hitTestAvatar(midU, midV) ||
        Math.hypot(midU - center.u, midV - center.v) < 0.44;

      if (!nearDaisy) return;

      if (voiceHoldTimerRef.current !== null) {
        window.clearTimeout(voiceHoldTimerRef.current);
        voiceHoldTimerRef.current = null;
      }
      if (isWalkieHoldingRef.current) {
        cancelWalkieRecording();
      }
      isDraggingRef.current = false;
      canvasRef.current?.setDragging(false);
      pointerDownInfoRef.current = null;

      pinchStateRef.current = {
        active: true,
        startDist: Math.max(24, getTouchDist(t0, t1)),
        startScale: avatarScaleRef.current,
      };
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!pinchStateRef.current.active || e.touches.length < 2) return;
      e.preventDefault();
      const dist = getTouchDist(e.touches[0], e.touches[1]);
      const ratio = dist / pinchStateRef.current.startDist;
      const nextScale = Math.max(
        0.55,
        Math.min(1.55, pinchStateRef.current.startScale * ratio)
      );
      avatarScaleRef.current = nextScale;
      canvasRef.current?.setAvatarScale(nextScale);
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (pinchStateRef.current.active && e.touches.length < 2) {
        pinchStateRef.current.active = false;
        setAvatarScale(avatarScaleRef.current);
      }
    };

    const onWheelPinch = (e: WheelEvent) => {
      if (!e.ctrlKey || !isAvatarVisibleRef.current) return;
      const vw = Math.max(window.innerWidth, 1);
      const vh = Math.max(window.innerHeight, 1);
      const u = e.clientX / vw;
      const v = 1 - e.clientY / vh;
      const center = canvasRef.current?.getAvatarCenterUv() ?? { u: 0.78, v: 0.45 };

      const nearDaisy =
        canvasRef.current?.hitTestAvatar(u, v) ||
        Math.hypot(u - center.u, v - center.v) < 0.28;
      if (!nearDaisy) return;

      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.008);
      const nextScale = Math.max(
        0.55,
        Math.min(1.55, avatarScaleRef.current * factor)
      );
      avatarScaleRef.current = nextScale;
      canvasRef.current?.setAvatarScale(nextScale);
      setAvatarScale(nextScale);
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    window.addEventListener('wheel', onWheelPinch, { passive: false });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('wheel', onWheelPinch);
    };
  }, []);

  // Direct Button-Free Walkie-Talkie & Touch Gestures:
  // - Press & Hold on Daisy (Walkie-Talkie): Speak while holding, release to hear her answer in her matching tour voice
  // - Single-Tap Daisy: Stop/Pause or Resume/Replay
  // - Double-Tap Daisy: Jump to Next Section (or Double-Tap Anywhere to Beam Back In when Hidden)
  // - Drag Daisy: Reposition Her Anywhere Horizontally
  // - Tap Anywhere Else: Unlock Voice + Look Where You Tapped (no harsh flashes!)
  useEffect(() => {
    const clearHoldTimers = () => {
      if (voiceHoldTimerRef.current !== null) {
        window.clearTimeout(voiceHoldTimerRef.current);
        voiceHoldTimerRef.current = null;
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (pointerDownInfoRef.current?.onAvatar || isWalkieHoldingRef.current) {
        e.preventDefault();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (pinchStateRef.current.active) return;
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl?.closest(
          'a, button, input, textarea, select, label, [role="tab"], [role="dialog"]'
        )
      ) {
        return;
      }

      const vw = Math.max(window.innerWidth, 1);
      const vh = Math.max(window.innerHeight, 1);
      const u = e.clientX / vw;
      const v = 1 - e.clientY / vh;
      const onAvatar = Boolean(canvasRef.current?.hitTestAvatar(u, v));

      pointerDownInfoRef.current = {
        x: e.clientX,
        y: e.clientY,
        time: performance.now(),
        onAvatar,
        pointerId: e.pointerId,
      };
      holdActionTriggeredRef.current = false;

      if (onAvatar && isAvatarVisibleRef.current) {
        clearHoldTimers();
        // Snappy 210ms press-and-hold threshold -> activates Walkie-Talkie while held!
        voiceHoldTimerRef.current = window.setTimeout(() => {
          if (
            !isDraggingRef.current &&
            !pinchStateRef.current.active &&
            pointerDownInfoRef.current?.onAvatar
          ) {
            holdActionTriggeredRef.current = true;
            startWalkieTalkieRecording();
          }
        }, 210);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const vw = Math.max(window.innerWidth, 1);
      const vh = Math.max(window.innerHeight, 1);
      const nx = (e.clientX / vw) * 2 - 1;
      const ny = (e.clientY / vh) * 2 - 1;
      setPointerNdc({ x: nx, y: ny });

      if (pinchStateRef.current.active || isWalkieHoldingRef.current) return;

      const down = pointerDownInfoRef.current;
      if (!down || !down.onAvatar || down.pointerId !== e.pointerId) return;
      if (!isAvatarVisibleRef.current) return;

      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (!isDraggingRef.current && moved > 14) {
        isDraggingRef.current = true;
        dragPointerIdRef.current = e.pointerId;
        clearHoldTimers();
        canvasRef.current?.setDragging(true);
      }

      if (isDraggingRef.current && dragPointerIdRef.current === e.pointerId) {
        const clampedX = Math.max(0.16, Math.min(0.86, e.clientX / vw));
        userCustomXRef.current = clampedX;
        canvasRef.current?.setAvatarScreenX(clampedX);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      clearHoldTimers();

      // Walkie-Talkie release -> immediately stop mic & send spoken question!
      if (isWalkieHoldingRef.current) {
        pointerDownInfoRef.current = null;
        stopWalkieTalkieAndProcess();
        return;
      }

      if (pinchStateRef.current.active) {
        pointerDownInfoRef.current = null;
        return;
      }

      const down = pointerDownInfoRef.current;
      pointerDownInfoRef.current = null;

      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        dragPointerIdRef.current = null;
        canvasRef.current?.setDragging(false);
        if (userCustomXRef.current !== null) {
          setTargetScreenX(userCustomXRef.current);
        }
        return;
      }

      if (!down || down.pointerId !== e.pointerId || holdActionTriggeredRef.current) {
        return;
      }

      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (moved > 18) return;

      const vw = Math.max(window.innerWidth, 1);
      const vh = Math.max(window.innerHeight, 1);
      const u = e.clientX / vw;
      const v = 1 - e.clientY / vh;
      const now = performance.now();

      if (!isAvatarVisibleRef.current) {
        const isDoubleAny = now - lastAnyTapTimeRef.current < 320;
        lastAnyTapTimeRef.current = now;
        if (down.onAvatar || isDoubleAny) {
          rematerializeDaisy();
        }
        return;
      }

      if (down.onAvatar) {
        if (now - lastAvatarTapTimeRef.current < 280) {
          lastAvatarTapTimeRef.current = 0;
          if (singleTapTimerRef.current !== null) {
            window.clearTimeout(singleTapTimerRef.current);
            singleTapTimerRef.current = null;
          }
          jumpToNextSection();
          return;
        }

        lastAvatarTapTimeRef.current = now;
        singleTapTimerRef.current = window.setTimeout(() => {
          singleTapTimerRef.current = null;

          if (isListeningRef.current || isSynthSpeakingRef.current) {
            stopSynthSpeech();
            closeConversationWindow();
            setIsSpeaking(false);
            setHighlightedElement(null);
            setGestureOverride('welcome');
            canvasRef.current?.setVocalFeatures({
              jawOpen: 0,
              lipWidth: 0.45,
              vocalEnergy: 0,
            });
            scheduleIdleHabit();
            return;
          }

          if (walkthroughStatusRef.current === 'playing') {
            audioRef.current?.pause();
            audioPart2Ref.current?.pause();
            stopSynthSpeech();
            isProgrammaticScrollRef.current = false;
            setIsWalkingToSection(false);
            setIsSpeaking(false);
            setHighlightedElement(null);
            walkthroughStatusRef.current = 'paused';
            setGestureOverride('welcome');
            canvasRef.current?.setVocalFeatures({
              jawOpen: 0,
              lipWidth: 0.45,
              vocalEnergy: 0,
            });
            scheduleIdleHabit();
          } else if (walkthroughStatusRef.current === 'paused') {
            stopSynthSpeech();
            closeConversationWindow();
            walkthroughStatusRef.current = 'playing';
            setIsIdleMode(false);
            const activeCue =
              DAISY_AUDIO_TIMELINE[Math.max(0, lastCueAppliedRef.current)];
            if (activeCue) {
              setGestureOverride(activeCue.gesture);
              setMoodSection(activeCue.sectionId);
              if (
                activeCue.gesture === 'pointLeft' ||
                activeCue.gesture === 'touchScreen' ||
                activeCue.gesture === 'present'
              ) {
                setHighlightedElement(activeCue.targetSelector ?? null);
              }
            }
            void attemptPlayDaisyAudio(virtualTimeRef.current);
          } else {
            jumpToCueIndex(0);
          }
        }, 260);
        return;
      }

      if (
        walkthroughStatusRef.current === 'playing' &&
        !isAudioActuallyPlayingRef.current
      ) {
        void attemptPlayDaisyAudio(virtualTimeRef.current);
      }

      canvasRef.current?.lookAtScreenTap(u, v);
    };

    const onPointerCancel = () => {
      clearHoldTimers();
      if (isWalkieHoldingRef.current) {
        stopWalkieTalkieAndProcess();
      }
      isDraggingRef.current = false;
      dragPointerIdRef.current = null;
      pointerDownInfoRef.current = null;
      canvasRef.current?.setDragging(false);
    };

    window.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerCancel, { passive: true });
    return () => {
      clearHoldTimers();
      if (singleTapTimerRef.current !== null) {
        window.clearTimeout(singleTapTimerRef.current);
      }
      window.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
  }, [
    attemptPlayDaisyAudio,
    closeConversationWindow,
    jumpToCueIndex,
    jumpToNextSection,
    rematerializeDaisy,
    scheduleIdleHabit,
    setHighlightedElement,
    startWalkieTalkieRecording,
    stopSynthSpeech,
    stopWalkieTalkieAndProcess,
  ]);

  // Pause programmatic auto-scroll gracefully if user manually scrolls
  useEffect(() => {
    const onManualScrollIntent = () => {
      if (walkthroughStatusRef.current === 'playing' && !isProgrammaticScrollRef.current) {
        isProgrammaticScrollRef.current = false;
        setIsWalkingToSection(false);
      }
    };

    window.addEventListener('wheel', onManualScrollIntent, { passive: true });
    window.addEventListener('touchmove', onManualScrollIntent, { passive: true });
    return () => {
      window.removeEventListener('wheel', onManualScrollIntent);
      window.removeEventListener('touchmove', onManualScrollIntent);
    };
  }, []);

  return (
    <HologramCanvas
      ref={canvasRef}
      state={{
        gesture: isWalkingToSection ? 'walk' : gestureOverride,
        isSpeaking,
        isWalking: isWalkingToSection,
        targetScreenX,
        targetDepthZ,
        reducedMotion,
        pointerNdcX: pointerNdc.x,
        pointerNdcY: pointerNdc.y,
        moodSection,
        avatarScale,
        visible: isAvatarVisible,
        isListening,
        isIdle: isIdleMode,
        facingRight,
        pointLookStyle,
      }}
      ecoMode={false}
    />
  );
}
