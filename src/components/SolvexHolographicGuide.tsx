import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HologramCanvas, HologramCanvasHandle } from './HologramCanvas';
import type { ExtendedHologramGesture } from '../hologram/HologramHuman3D';
import { sampleDaisyLipSync } from '../hologram/daisyLipSyncTrack';
import type { LegalDocumentType } from './LegalModal';
import {
  createHologramIntelligence,
  DaisyAdapterConfig,
  WalkthroughSectionId,
} from '../hologram/daisyAdapter';
import { findLiveDomMatch, matchAnyPageTopic } from '../hologram/pageKnowledge';

const DAISY_VOICE_MP3_URL =
  '/assets/aistudio/welcome-i-m-daisy-and-i-d-like-to-show-ttsmaker.app_3d53cdb9.mp3';

interface DaisyTimelineCue {
  time: number;
  sectionId: WalkthroughSectionId;
  targetSelector?: string;
  aimXRatio?: number;
  aimYRatio?: number;
  gesture: ExtendedHologramGesture;
  targetScreenX: number;
  targetDepthZ: number;
  triggerPalmRipple?: boolean;
  glassTouchSelector?: string;
}

/**
 * Choreographed to the exact sentence timestamps & pauses of Daisy's uploaded voiceover MP3
 * (~2m18s). Uses all 6 poses (welcome, point, touch, walk, present, listen), live DOM-locked
 * pointing, tactile glass-touch element pulses, and section-adaptive mood lighting.
 */
const DAISY_AUDIO_TIMELINE: readonly DaisyTimelineCue[] = [
  {
    time: 0,
    sectionId: 'home',
    targetSelector: '[data-daisy-target="hero-panel"]',
    aimXRatio: 0.72,
    aimYRatio: 0.28,
    gesture: 'welcome',
    targetScreenX: 0.78,
    targetDepthZ: 0.18,
  },
  {
    time: 6.8,
    sectionId: 'home',
    targetSelector: '[data-daisy-target="hero-panel"]',
    aimXRatio: 0.78,
    aimYRatio: 0.34,
    gesture: 'pointLeft',
    targetScreenX: 0.8,
    targetDepthZ: 0.22,
  },
  {
    time: 15.5,
    sectionId: 'singularity',
    targetSelector: '[data-daisy-target="singularity-stages"]',
    aimXRatio: 0.44,
    aimYRatio: 0.38,
    gesture: 'pointLeft',
    targetScreenX: 0.81,
    targetDepthZ: 0.22,
  },
  {
    time: 28.0,
    sectionId: 'about',
    targetSelector: '[data-daisy-target="about-intro"]',
    aimXRatio: 0.82,
    aimYRatio: 0.32,
    gesture: 'pointLeft',
    targetScreenX: 0.8,
    targetDepthZ: 0.24,
  },
  {
    time: 42.2,
    sectionId: 'about',
    targetSelector: '[data-daisy-target="about-solvex-card"]',
    aimXRatio: 0.55,
    aimYRatio: 0.35,
    gesture: 'touchScreen',
    targetScreenX: 0.78,
    targetDepthZ: 0.44,
    triggerPalmRipple: true,
    glassTouchSelector: '[data-daisy-target="about-solvex-card"]',
  },
  {
    time: 50.0,
    sectionId: 'technology',
    targetSelector: '[data-daisy-target="technology-steps"]',
    aimXRatio: 0.78,
    aimYRatio: 0.26,
    gesture: 'pointLeft',
    targetScreenX: 0.81,
    targetDepthZ: 0.22,
  },
  {
    time: 69.5,
    sectionId: 'philosophy',
    targetSelector: '[data-daisy-target="philosophy-principles"]',
    aimXRatio: 0.48,
    aimYRatio: 0.34,
    gesture: 'present',
    targetScreenX: 0.8,
    targetDepthZ: 0.24,
  },
  {
    time: 88.8,
    sectionId: 'philosophy',
    targetSelector: '[data-daisy-target="philosophy-distinctions"]',
    aimXRatio: 0.46,
    aimYRatio: 0.32,
    gesture: 'pointLeft',
    targetScreenX: 0.81,
    targetDepthZ: 0.26,
  },
  {
    time: 100.5,
    sectionId: 'marketplace',
    targetSelector: '[data-daisy-target="marketplace-catalog"]',
    aimXRatio: 0.48,
    aimYRatio: 0.34,
    gesture: 'pointLeft',
    targetScreenX: 0.81,
    targetDepthZ: 0.22,
    glassTouchSelector: '[data-daisy-target="marketplace-catalog"]',
  },
  {
    time: 126.5,
    sectionId: 'contact',
    targetSelector: '#contact-heading',
    aimXRatio: 0.65,
    aimYRatio: 0.5,
    gesture: 'touchScreen',
    targetScreenX: 0.76,
    targetDepthZ: 0.46,
    triggerPalmRipple: true,
    glassTouchSelector: '#contact-heading',
  },
];

const TOUR_DURATION_SECONDS = 138.65;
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
    'The SOLVEX marketplace is intentionally empty until offerings pass independent verification, separate testing, and formal release approval.',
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

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: { transcript: string };
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function selectBestNaturalVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -999;

  for (const voice of voices) {
    const name = voice.name || '';
    const lang = (voice.lang || '').toLowerCase();
    if (!lang.startsWith('en')) continue;
    let score = lang.startsWith('en-gb') ? 45 : lang.startsWith('en-us') ? 42 : 24;
    if (/natural|neural|online|wavenet|neural2/i.test(name)) score += 95;
    if (
      /(sonia|libby|aria|ava|jenny|emma|samantha|serena|victoria|google uk english female|google us english)/i.test(
        name
      )
    ) {
      score += 78;
    }
    if (/espeak|fred|compact|david|mark|zira/i.test(name)) score -= 70;
    if (!voice.localService) score += 14;
    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }
  return best;
}

/**
 * Extracts a hands-free wake phrase ("Hey Daisy", "Ok Daisy", "Stop Daisy", "Daisy, ...")
 * while explicitly ignoring Daisy's own recorded intro ("I'm Daisy" / "Welcome I'm Daisy").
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
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const timeDataRef = useRef<Float32Array<ArrayBuffer> | null>(null);

  const [isWalkingToSection, setIsWalkingToSection] = useState(false);
  const [gestureOverride, setGestureOverride] =
    useState<ExtendedHologramGesture>('welcome');
  const [targetScreenX, setTargetScreenX] = useState(0.78);
  const [targetDepthZ, setTargetDepthZ] = useState(0.18);
  const [moodSection, setMoodSection] = useState<WalkthroughSectionId>('home');
  const [avatarScale, setAvatarScale] = useState(1.0);
  const [isAvatarVisible, setIsAvatarVisible] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [isIdleMode, setIsIdleMode] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [reducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [pointerNdc, setPointerNdc] = useState({ x: 0, y: 0 });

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

  const avatarScaleRef = useRef(1.0);
  const isAvatarVisibleRef = useRef(true);
  const isListeningRef = useRef(false);
  const userCustomXRef = useRef<number | null>(null);
  const lastGuideAnswerRef = useRef<string>('');
  const activeSectionRef = useRef<WalkthroughSectionId>(activeSection);

  // Hands-free continuous wake-word & active back-and-forth conversation refs
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const isRecognitionRunningRef = useRef(false);
  const voiceArmedRef = useRef(false);
  const micBlockedRef = useRef(false);
  const conversationUntilRef = useRef(0);
  const conversationExpiryTimerRef = useRef<number | null>(null);
  const restartRecognitionTimerRef = useRef<number | null>(null);
  const lastProcessedTranscriptRef = useRef<{ text: string; time: number }>({
    text: '',
    time: 0,
  });
  const unmountedRef = useRef(false);

  // Pointer gesture state (single-tap, double-tap, drag, hold-for-voice, long-hold-to-dematerialize)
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
  const dismissHoldTimerRef = useRef<number | null>(null);
  const holdActionTriggeredRef = useRef(false);

  // Two-finger pinch-to-scale state
  const pinchStateRef = useRef<{
    active: boolean;
    startDist: number;
    startScale: number;
  }>({ active: false, startDist: 0, startScale: 1.0 });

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

  const pauseRecognitionTemporarily = useCallback(() => {
    if (restartRecognitionTimerRef.current !== null) {
      window.clearTimeout(restartRecognitionTimerRef.current);
      restartRecognitionTimerRef.current = null;
    }
    if (recognitionRef.current && isRecognitionRunningRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      isRecognitionRunningRef.current = false;
    }
  }, []);

  const stopSynthSpeech = useCallback(() => {
    isSynthSpeakingRef.current = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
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

  const openConversationWindow = useCallback(
    (durationMs = CONVERSATION_WINDOW_MS) => {
      conversationUntilRef.current = Date.now() + durationMs;
      isListeningRef.current = true;
      setIsListening(true);
      setIsIdleMode(false);

      if (conversationExpiryTimerRef.current !== null) {
        window.clearTimeout(conversationExpiryTimerRef.current);
      }
      conversationExpiryTimerRef.current = window.setTimeout(() => {
        if (Date.now() >= conversationUntilRef.current - 50) {
          isListeningRef.current = false;
          setIsListening(false);
          if (walkthroughStatusRef.current !== 'playing' && !isSynthSpeakingRef.current) {
            scheduleIdleHabit();
          }
        }
      }, durationMs + 100);
    },
    [scheduleIdleHabit]
  );

  const closeConversationWindow = useCallback(() => {
    conversationUntilRef.current = 0;
    if (conversationExpiryTimerRef.current !== null) {
      window.clearTimeout(conversationExpiryTimerRef.current);
      conversationExpiryTimerRef.current = null;
    }
    isListeningRef.current = false;
    setIsListening(false);
  }, []);

  // Forward ref to start/resume continuous recognition so speakNaturalNote can re-arm after TTS finishes
  const startContinuousVoiceRef = useRef<(forceRetry?: boolean) => void>(() => {});

  const speakNaturalNote = useCallback(
    (text: string, onDone?: () => void, keepConversing = false) => {
      stopSynthSpeech();
      // Pause mic recognition strictly while Daisy speaks TTS so she never echoes herself
      pauseRecognitionTemporarily();

      const finish = () => {
        isSynthSpeakingRef.current = false;
        setIsSpeaking(false);
        if (keepConversing && isAvatarVisibleRef.current) {
          openConversationWindow();
        }
        if (voiceArmedRef.current && !micBlockedRef.current && !unmountedRef.current) {
          restartRecognitionTimerRef.current = window.setTimeout(() => {
            startContinuousVoiceRef.current(false);
          }, 280);
        }
        onDone?.();
      };

      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        finish();
        return;
      }
      try {
        const cleaned = text.replace(/—/g, ', ').replace(/≠/g, ' is not ');
        const utterance = new SpeechSynthesisUtterance(cleaned);
        const bestVoice = selectBestNaturalVoice();
        if (bestVoice) utterance.voice = bestVoice;
        utterance.rate = 0.97;
        utterance.pitch = 1.03;
        utterance.onstart = () => {
          isSynthSpeakingRef.current = true;
          setIsSpeaking(true);
        };
        utterance.onend = finish;
        utterance.onerror = finish;
        window.speechSynthesis.speak(utterance);
      } catch {
        finish();
      }
    },
    [openConversationWindow, pauseRecognitionTemporarily, stopSynthSpeech]
  );

  const ensureAudioAnalyser = useCallback((audioEl: HTMLAudioElement) => {
    if (audioCtxRef.current && analyserRef.current) {
      if (audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(audioEl);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.32;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      timeDataRef.current = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
    } catch {
      // Fallback gracefully — audio still plays cleanly even if Web Audio analyser isn't allowed
    }
  }, []);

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
      setTargetScreenX(userCustomXRef.current ?? cue.targetScreenX);
      setTargetDepthZ(cue.targetDepthZ);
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
      const audio = audioRef.current;
      if (!audio) return;

      if (typeof seekTime === 'number' && Number.isFinite(seekTime)) {
        try {
          audio.currentTime = Math.max(0, Math.min(seekTime, TOUR_DURATION_SECONDS - 1));
        } catch {
          // ignore seek before metadata ready
        }
      }

      audio.muted = false;
      ensureAudioAnalyser(audio);

      try {
        await audio.play();
        isAudioActuallyPlayingRef.current = true;
        setIsSpeaking(true);
      } catch {
        isAudioActuallyPlayingRef.current = false;
        setIsSpeaking(true);
      }
    },
    [ensureAudioAnalyser]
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
          'Fading out now. Just say Hey Daisy come back whenever you want me.',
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
        avatarScaleRef.current = 1.0;
        setAvatarScale(1.0);
        canvasRef.current?.setAvatarScale(1.0);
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

  // Hands-Free Always-Ready Continuous Speech Recognition ("Hey Daisy" + Active Back-and-Forth Conversation)
  const startContinuousVoice = useCallback(
    (forceRetry = false) => {
      if (unmountedRef.current) return;
      if (micBlockedRef.current && !forceRetry) return;
      if (isRecognitionRunningRef.current || isSynthSpeakingRef.current) return;

      const SpeechCtor = getSpeechRecognitionCtor();
      if (!SpeechCtor) return;

      try {
        if (forceRetry) {
          micBlockedRef.current = false;
        }
        voiceArmedRef.current = true;

        const recognition = new SpeechCtor();
        recognition.lang = 'en-US';
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        recognition.onresult = (event) => {
          if (isSynthSpeakingRef.current) return;

          let interimText = '';
          let finalText = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            const transcript = res?.[0]?.transcript?.trim() || '';
            if (!transcript) continue;
            if (res.isFinal) {
              finalText = `${finalText} ${transcript}`.trim();
            } else {
              interimText = `${interimText} ${transcript}`.trim();
            }
          }

          const inActiveConversation = Date.now() < conversationUntilRef.current;

          // Instant snappy wake-word reaction on interim speech ("Hey Daisy!" / "Stop Daisy!")
          if (interimText && !inActiveConversation) {
            const interimWake = parseWakePhrase(interimText);
            if (interimWake.woke) {
              pauseTourForInteraction();
              if (!isAvatarVisibleRef.current) {
                rematerializeDaisy();
              }
              setGestureOverride('listen');
              openConversationWindow();
              const center = canvasRef.current?.getAvatarCenterUv();
              if (center) {
                canvasRef.current?.triggerTouchRipple(center);
              }
            }
          }

          if (!finalText) return;

          const wake = parseWakePhrase(finalText);

          if (wake.woke) {
            if (!isAvatarVisibleRef.current) {
              rematerializeDaisy();
            }
            if (wake.stopIntent && !wake.remainder) {
              pauseTourForInteraction();
              stopSynthSpeech();
              setIsSpeaking(false);
              closeConversationWindow();
              setGestureOverride('listen');
              scheduleIdleHabit();
              return;
            }
            if (wake.remainder) {
              openConversationWindow();
              void handleSpokenTranscript(wake.remainder);
            } else {
              // User said just "Hey Daisy" -> acknowledge warmly & stay actively listening!
              pauseTourForInteraction();
              setGestureOverride('welcome');
              canvasRef.current?.triggerWelcomeWave();
              openConversationWindow();
              speakNaturalNote("Yes? I'm listening.", undefined, true);
            }
            return;
          }

          // Already inside active conversation window (no need to repeat "Hey Daisy" every turn!)
          if (inActiveConversation) {
            openConversationWindow();
            void handleSpokenTranscript(finalText);
          }
        };

        recognition.onerror = (event) => {
          const err = event?.error || '';
          isRecognitionRunningRef.current = false;
          if (err === 'not-allowed' || err === 'service-not-allowed') {
            micBlockedRef.current = true;
            closeConversationWindow();
          }
        };

        recognition.onend = () => {
          isRecognitionRunningRef.current = false;
          if (
            !unmountedRef.current &&
            voiceArmedRef.current &&
            !micBlockedRef.current &&
            !isSynthSpeakingRef.current
          ) {
            restartRecognitionTimerRef.current = window.setTimeout(() => {
              startContinuousVoiceRef.current(false);
            }, 350);
          }
        };

        recognitionRef.current = recognition;
        isRecognitionRunningRef.current = true;
        recognition.start();
      } catch {
        isRecognitionRunningRef.current = false;
      }
    },
    [
      closeConversationWindow,
      handleSpokenTranscript,
      openConversationWindow,
      pauseTourForInteraction,
      rematerializeDaisy,
      scheduleIdleHabit,
      speakNaturalNote,
      stopSynthSpeech,
    ]
  );

  startContinuousVoiceRef.current = startContinuousVoice;

  const activatePushToTalk = useCallback(() => {
    pauseTourForInteraction();
    stopSynthSpeech();
    if (!isAvatarVisibleRef.current) {
      rematerializeDaisy();
    }
    setGestureOverride('listen');
    const center = canvasRef.current?.getAvatarCenterUv();
    if (center) {
      canvasRef.current?.triggerTouchRipple(center);
    }

    if (!getSpeechRecognitionCtor()) {
      speakNaturalNote(
        'Voice recognition is not available in this browser, but you can tap me to pause, double tap for the next section, drag me around, or pinch with two fingers to resize me.',
        scheduleIdleHabit,
        false
      );
      return;
    }

    openConversationWindow();
    startContinuousVoice(true);
  }, [
    openConversationWindow,
    pauseTourForInteraction,
    rematerializeDaisy,
    scheduleIdleHabit,
    speakNaturalNote,
    startContinuousVoice,
    stopSynthSpeech,
  ]);

  // Auto-arm hands-free "Hey Daisy" wake-word listening if mic already granted, or on first user gesture
  useEffect(() => {
    unmountedRef.current = false;

    if (
      typeof navigator !== 'undefined' &&
      'permissions' in navigator &&
      getSpeechRecognitionCtor()
    ) {
      void navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((status) => {
          if (status.state === 'granted' && !unmountedRef.current) {
            startContinuousVoice(false);
          }
        })
        .catch(() => {
          // Permissions API query for microphone not supported in all browsers; first gesture will arm it
        });
    }

    const armOnFirstGesture = () => {
      if (!voiceArmedRef.current && !micBlockedRef.current) {
        startContinuousVoice(false);
      }
    };

    window.addEventListener('pointerdown', armOnFirstGesture, { passive: true });
    window.addEventListener('keydown', armOnFirstGesture, { passive: true });
    return () => {
      unmountedRef.current = true;
      window.removeEventListener('pointerdown', armOnFirstGesture);
      window.removeEventListener('keydown', armOnFirstGesture);
      pauseRecognitionTemporarily();
      if (conversationExpiryTimerRef.current !== null) {
        window.clearTimeout(conversationExpiryTimerRef.current);
      }
    };
  }, [pauseRecognitionTemporarily, startContinuousVoice]);

  // Initialize Daisy's real MP3 voice element & auto-play on mount
  useEffect(() => {
    const audio = new Audio(DAISY_VOICE_MP3_URL);
    audio.preload = 'auto';
    audio.crossOrigin = 'anonymous';
    audioRef.current = audio;

    const handleEnded = () => {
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
      isAudioActuallyPlayingRef.current = false;
      if (walkthroughStatusRef.current !== 'playing' && !isSynthSpeakingRef.current) {
        setIsSpeaking(false);
      }
    };

    const handlePlay = () => {
      isAudioActuallyPlayingRef.current = true;
      setIsSpeaking(true);
      if (audioCtxRef.current?.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => {});
      }
    };

    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('play', handlePlay);

    // Beam in & auto-start walkthrough immediately when the page loads
    applyCue(0);
    const startTimer = window.setTimeout(() => {
      void attemptPlayDaisyAudio(0);
    }, 450);

    return () => {
      window.clearTimeout(startTimer);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('play', handlePlay);
      audio.pause();
      audioRef.current = null;
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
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

  // Hover & Curiosity Tracking: when paused/idle and visitor lingers on a SOLVEX panel, Daisy glides over, points & explains it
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
      if (now - lastSpoken < 24000) return;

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

        speakNaturalNote(
          HOVER_VOICE_NOTES[targetId],
          () => {
            if (walkthroughStatusRef.current !== 'playing') {
              setHighlightedElement(null);
              scheduleIdleHabit();
            }
          },
          false
        );
      }, 950);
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
  }, [scheduleIdleHabit, setHighlightedElement, speakNaturalNote, triggerGlassTouchElement]);

  // 60fps Audio-Synced Timeline + Exact 25fps Viseme Track + Live DOM Pointing Loop
  useEffect(() => {
    let rafId = 0;

    const loop = (now: number) => {
      const dt =
        lastTickTimeRef.current === 0
          ? 0.016
          : Math.min((now - lastTickTimeRef.current) / 1000, 0.1);
      lastTickTimeRef.current = now;

      const audio = audioRef.current;
      let pushedRealFormants = false;

      if (walkthroughStatusRef.current === 'playing' && isAvatarVisibleRef.current) {
        let currentT = virtualTimeRef.current;

        if (audio && isAudioActuallyPlayingRef.current && !audio.paused) {
          currentT = audio.currentTime;
          virtualTimeRef.current = currentT;

          const tracked = sampleDaisyLipSync(currentT);
          let jawOpen = tracked.jawOpen;
          const lipWidth = tracked.lipWidth;
          let vocalEnergy = tracked.vocalEnergy;

          const analyser = analyserRef.current;
          const timeData = timeDataRef.current;
          if (analyser && timeData && audioCtxRef.current?.state === 'running') {
            analyser.getFloatTimeDomainData(timeData);
            let sumSq = 0;
            for (let i = 0; i < timeData.length; i++) {
              const s = timeData[i];
              sumSq += s * s;
            }
            const rms = Math.sqrt(sumSq / timeData.length);
            if (rms > 0.004) {
              const liveEnv = Math.min(
                1,
                Math.pow(Math.max(0, (rms - 0.013) / 0.175), 0.78)
              );
              jawOpen = tracked.jawOpen * 0.72 + liveEnv * 0.28;
              vocalEnergy = Math.max(tracked.vocalEnergy, liveEnv);
            }
          }

          canvasRef.current?.setVocalFeatures({
            jawOpen,
            lipWidth,
            vocalEnergy,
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
        if (isSynthSpeakingRef.current && isAvatarVisibleRef.current) {
          const t = now * 0.001;
          const phraseGate = Math.sin(t * 1.45) > -0.22 ? 1 : 0;
          const syllable =
            Math.max(0, Math.sin(t * 11.8) * 0.54 + 0.36) *
            Math.max(0, Math.sin(t * 6.2 + 0.4) * 0.5 + 0.5);
          const jawOpen = Math.min(0.76, syllable * phraseGate * 0.8);
          const lipWidth = 0.36 + Math.max(0, Math.sin(t * 7.8)) * 0.42;
          canvasRef.current?.setVocalFeatures({
            jawOpen,
            lipWidth,
            vocalEnergy: jawOpen,
          });
        } else {
          canvasRef.current?.setVocalFeatures({
            jawOpen: 0,
            lipWidth: 0.45,
            vocalEnergy: 0,
          });
        }
      }

      // Track live viewport UV of the exact DOM element Daisy is pointing at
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
            const clampedX = Math.max(36, Math.min(vw * 0.72, aimX));
            canvasRef.current?.setPointTarget({
              screenU: clampedX / vw,
              screenV: 1 - clampedY / vh,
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
      if (dismissHoldTimerRef.current !== null) {
        window.clearTimeout(dismissHoldTimerRef.current);
        dismissHoldTimerRef.current = null;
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

  // Direct Button-Free Gestures:
  // - Single-Tap Daisy: Stop/Pause or Resume/Replay
  // - Double-Tap Daisy: Jump to Next Section (or Double-Tap Anywhere to Beam Back In when Hidden)
  // - Drag Daisy: Reposition Her Anywhere Horizontally
  // - Hold on Daisy (0.55s): Open Live Voice Conversation Window Immediately
  // - Long-Hold on Daisy (1.65s): Dematerialize into Light Particles
  // - Tap Anywhere Else: Unlock Voice + Look Where You Tapped
  useEffect(() => {
    const clearHoldTimers = () => {
      if (voiceHoldTimerRef.current !== null) {
        window.clearTimeout(voiceHoldTimerRef.current);
        voiceHoldTimerRef.current = null;
      }
      if (dismissHoldTimerRef.current !== null) {
        window.clearTimeout(dismissHoldTimerRef.current);
        dismissHoldTimerRef.current = null;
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
        voiceHoldTimerRef.current = window.setTimeout(() => {
          if (
            !isDraggingRef.current &&
            !pinchStateRef.current.active &&
            pointerDownInfoRef.current?.onAvatar
          ) {
            holdActionTriggeredRef.current = true;
            activatePushToTalk();
          }
        }, 550);

        dismissHoldTimerRef.current = window.setTimeout(() => {
          if (
            !isDraggingRef.current &&
            !pinchStateRef.current.active &&
            pointerDownInfoRef.current?.onAvatar
          ) {
            holdActionTriggeredRef.current = true;
            dematerializeDaisy();
          }
        }, 1650);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const vw = Math.max(window.innerWidth, 1);
      const vh = Math.max(window.innerHeight, 1);
      const nx = (e.clientX / vw) * 2 - 1;
      const ny = (e.clientY / vh) * 2 - 1;
      setPointerNdc({ x: nx, y: ny });

      if (pinchStateRef.current.active) return;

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
          canvasRef.current?.triggerTouchRipple({ u, v });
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
          canvasRef.current?.triggerTouchRipple({ u, v });
          return;
        }

        lastAvatarTapTimeRef.current = now;
        singleTapTimerRef.current = window.setTimeout(() => {
          singleTapTimerRef.current = null;

          if (isListeningRef.current) {
            closeConversationWindow();
            scheduleIdleHabit();
            return;
          }

          const audio = audioRef.current;
          if (walkthroughStatusRef.current === 'playing') {
            audio?.pause();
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
            canvasRef.current?.triggerTouchRipple({ u, v });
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
            canvasRef.current?.triggerTouchRipple({ u, v });
          } else {
            jumpToCueIndex(0);
            canvasRef.current?.triggerTouchRipple({ u, v });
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
      isDraggingRef.current = false;
      dragPointerIdRef.current = null;
      pointerDownInfoRef.current = null;
      canvasRef.current?.setDragging(false);
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerCancel, { passive: true });
    return () => {
      clearHoldTimers();
      if (singleTapTimerRef.current !== null) {
        window.clearTimeout(singleTapTimerRef.current);
      }
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
  }, [
    activatePushToTalk,
    attemptPlayDaisyAudio,
    closeConversationWindow,
    dematerializeDaisy,
    jumpToCueIndex,
    jumpToNextSection,
    rematerializeDaisy,
    scheduleIdleHabit,
    setHighlightedElement,
    stopSynthSpeech,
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
      }}
      ecoMode={false}
    />
  );
}
