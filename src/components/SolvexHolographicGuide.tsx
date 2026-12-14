import { useCallback, useEffect, useRef, useState } from 'react';
import { HologramCanvas, HologramCanvasHandle } from './HologramCanvas';
import type { ExtendedHologramGesture } from '../hologram/HologramHuman3D';
import { sampleDaisyLipSync } from '../hologram/daisyLipSyncTrack';
import type {
  DaisyAdapterConfig,
  WalkthroughSectionId,
} from '../hologram/daisyAdapter';

const DAISY_VOICE_MP3_URL =
  '/assets/aistudio/welcome-i-m-daisy-and-i-d-like-to-show-ttsmaker.app_3d53cdb9.mp3';

interface DaisyTimelineCue {
  time: number;
  sectionId: WalkthroughSectionId;
  targetSelector?: string;
  aimXRatio?: number; // 0..1 horizontal point inside target rect where fingertip beam lands
  aimYRatio?: number; // 0..1 vertical point inside target rect (0=top, 1=bottom)
  title: string;
  gesture: ExtendedHologramGesture;
  targetScreenX: number;
  targetDepthZ: number;
  triggerPalmRipple?: boolean;
  caption: string;
}

/**
 * Choreographed to the exact sentence timestamps & pauses of Daisy's uploaded voiceover MP3
 * (~2m18s). Standing to the right of each explained panel/section, Daisy points directly at
 * the live DOM element she is discussing while auto-scrolling smoothly through SOLVEX.
 */
const DAISY_AUDIO_TIMELINE: readonly DaisyTimelineCue[] = [
  {
    time: 0,
    sectionId: 'home',
    targetSelector: '[data-daisy-target="hero-panel"]',
    aimXRatio: 0.72,
    aimYRatio: 0.28,
    title: 'Welcome — Daisy',
    gesture: 'welcome',
    targetScreenX: 0.78,
    targetDepthZ: 0.18,
    caption:
      "Welcome. I'm Daisy, and I'd like to show you something a little different.",
  },
  {
    time: 6.8,
    sectionId: 'home',
    targetSelector: '[data-daisy-target="hero-panel"]',
    aimXRatio: 0.78,
    aimYRatio: 0.34,
    title: 'SOLVEX Engine',
    gesture: 'pointLeft',
    targetScreenX: 0.8,
    targetDepthZ: 0.22,
    caption:
      "You're standing at the entrance to a new way of thinking about problems. This is SOLVEX — The Infinite Space Solution Engine.",
  },
  {
    time: 15.5,
    sectionId: 'singularity',
    targetSelector: '[data-daisy-target="singularity-stages"]',
    aimXRatio: 0.44,
    aimYRatio: 0.38,
    title: 'Challenging Problems',
    gesture: 'pointLeft',
    targetScreenX: 0.81,
    targetDepthZ: 0.22,
    caption:
      "Here, problems aren't simply analyzed. They are systematically challenged, solutions are generated, and those solutions must prove themselves before they are allowed to move forward.",
  },
  {
    time: 28.0,
    sectionId: 'about',
    targetSelector: '[data-daisy-target="about-intro"]',
    aimXRatio: 0.82,
    aimYRatio: 0.32,
    title: 'Proof Before Purchase',
    gesture: 'pointLeft',
    targetScreenX: 0.8,
    targetDepthZ: 0.24,
    caption:
      "Think about that for a moment. What if software didn't have to be purchased on promises? What if you could actually test a solution against your problem, examine the evidence, and know whether it works before you buy it?",
  },
  {
    time: 42.2,
    sectionId: 'about',
    targetSelector: '[data-daisy-target="about-solvex-card"]',
    aimXRatio: 0.55,
    aimYRatio: 0.35,
    title: 'Prove Before Power',
    gesture: 'touchScreen',
    targetScreenX: 0.78,
    targetDepthZ: 0.44,
    triggerPalmRipple: true,
    caption: 'Proof before purchase. Prove before power.',
  },
  {
    time: 50.0,
    sectionId: 'technology',
    targetSelector: '[data-daisy-target="technology-steps"]',
    aimXRatio: 0.78,
    aimYRatio: 0.26,
    title: 'How SOLVEX Works',
    gesture: 'pointLeft',
    targetScreenX: 0.81,
    targetDepthZ: 0.22,
    caption:
      "Come on. Let me show you how it works. Here's where SOLVEX becomes something truly different — you don't have to take our word for it or purchase software based on a sales presentation, a promise, or a list of features.",
  },
  {
    time: 69.5,
    sectionId: 'philosophy',
    targetSelector: '[data-daisy-target="philosophy-principles"]',
    aimXRatio: 0.48,
    aimYRatio: 0.34,
    title: 'Independent Verification',
    gesture: 'pointLeft',
    targetScreenX: 0.81,
    targetDepthZ: 0.24,
    caption:
      'With SOLVEX, a solution has to earn its place — generated, tested against the problem it was designed to solve, and independently verified.',
  },
  {
    time: 88.8,
    sectionId: 'philosophy',
    targetSelector: '[data-daisy-target="philosophy-distinctions"]',
    aimXRatio: 0.46,
    aimYRatio: 0.32,
    title: 'Evidence Over Claims',
    gesture: 'pointLeft',
    targetScreenX: 0.81,
    targetDepthZ: 0.26,
    caption:
      'Information is not evidence. Evidence is not proof. Capability is not authorization. Prove before power. Proof before purchase.',
  },
  {
    time: 100.5,
    sectionId: 'marketplace',
    targetSelector: '[data-daisy-target="marketplace-catalog"]',
    aimXRatio: 0.48,
    aimYRatio: 0.34,
    title: 'SOLVEX Marketplace',
    gesture: 'pointLeft',
    targetScreenX: 0.81,
    targetDepthZ: 0.22,
    caption:
      "Once a solution meets the required standards, it can qualify to become available through the SOLVEX marketplace. If you don't see a solution listed yet, that isn't an empty promise — it means no solution has qualified for release. We would rather show you an empty marketplace than fill it with claims we cannot prove.",
  },
  {
    time: 126.5,
    sectionId: 'contact',
    targetSelector: '#contact-heading',
    aimXRatio: 0.65,
    aimYRatio: 0.5,
    title: 'Demonstrated Proof',
    gesture: 'touchScreen',
    targetScreenX: 0.76,
    targetDepthZ: 0.46,
    triggerPalmRipple: true,
    caption:
      "That's the difference. SOLVEX isn't asking you to believe that a solution works. It's building a process where the solution has to demonstrate that it does.",
  },
];

const TOUR_DURATION_SECONDS = 138.65;

interface SolvexHolographicGuideProps {
  activeSection: WalkthroughSectionId;
  daisyConfig?: DaisyAdapterConfig;
}

export function SolvexHolographicGuide({
  activeSection: _activeSection,
  daisyConfig: _daisyConfig,
}: SolvexHolographicGuideProps) {
  const canvasRef = useRef<HologramCanvasHandle | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const timeDataRef = useRef<Float32Array<ArrayBuffer> | null>(null);

  // Walkthrough auto-starts immediately when the webpage opens
  const [walkthroughStatus, setWalkthroughStatus] = useState<
    'playing' | 'paused' | 'completed'
  >('playing');
  const [cueIndex, setCueIndex] = useState(0);
  const [isWalkingToSection, setIsWalkingToSection] = useState(false);
  const [gestureOverride, setGestureOverride] =
    useState<ExtendedHologramGesture>('welcome');
  const [targetScreenX, setTargetScreenX] = useState(0.78);
  const [targetDepthZ, setTargetDepthZ] = useState(0.18);

  const [voiceNeedsUnlock, setVoiceNeedsUnlock] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [reducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [captionText, setCaptionText] = useState(DAISY_AUDIO_TIMELINE[0].caption);
  const [pointerNdc, setPointerNdc] = useState({ x: 0, y: 0 });

  // Refs for real-time audio-synced timeline, DOM target highlighting & 60fps imperative lip-sync loop
  const lastCueAppliedRef = useRef(-1);
  const activeTargetSelectorRef = useRef<string | null>(null);
  const activeAimRatioRef = useRef<{ x: number; y: number }>({ x: 0.65, y: 0.35 });
  const highlightedElRef = useRef<Element | null>(null);
  const gestureOverrideRef = useRef<ExtendedHologramGesture>('welcome');
  const isWalkingRef = useRef(false);
  const virtualTimeRef = useRef(0);
  const lastTickTimeRef = useRef(0);
  const walkthroughStatusRef = useRef<'playing' | 'paused' | 'completed'>('playing');
  const isAudioActuallyPlayingRef = useRef(false);
  const isProgrammaticScrollRef = useRef(false);
  const smoothScrollRafRef = useRef<number | null>(null);

  walkthroughStatusRef.current = walkthroughStatus;
  gestureOverrideRef.current = gestureOverride;
  isWalkingRef.current = isWalkingToSection;

  const setHighlightedElement = useCallback((selector: string | null) => {
    if (highlightedElRef.current) {
      highlightedElRef.current.removeAttribute('data-daisy-highlighted');
      highlightedElRef.current = null;
    }
    if (!selector) return;
    const el = document.querySelector(selector);
    if (el) {
      el.setAttribute('data-daisy-highlighted', 'true');
      highlightedElRef.current = el;
    }
  }, []);

  const currentCue =
    DAISY_AUDIO_TIMELINE[cueIndex] ?? DAISY_AUDIO_TIMELINE[0];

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
      targetSelector?: string
    ) => {
      if (smoothScrollRafRef.current !== null) {
        window.cancelAnimationFrame(smoothScrollRafRef.current);
        smoothScrollRafRef.current = null;
      }

      const target =
        (targetSelector ? document.querySelector(targetSelector) : null) ||
        document.getElementById(sectionId);
      if (!target) {
        onArrived?.();
        return;
      }

      const startY = window.scrollY;
      const rect = target.getBoundingClientRect();
      // Place the explained element right in the upper-middle sweet spot matching Daisy's pointing height
      const desiredOffset = targetSelector ? 112 : 76;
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
      activeTargetSelectorRef.current = cue.targetSelector ?? `#${cue.sectionId}`;
      activeAimRatioRef.current = {
        x: cue.aimXRatio ?? 0.62,
        y: cue.aimYRatio ?? 0.34,
      };
      setCueIndex(idx);
      setCaptionText(cue.caption);
      setTargetScreenX(cue.targetScreenX);
      setTargetDepthZ(cue.targetDepthZ);
      setGestureOverride(cue.gesture);

      // Highlight the live DOM element Daisy is explaining when pointing or touching
      if (cue.gesture === 'pointLeft' || cue.gesture === 'touchScreen') {
        setHighlightedElement(cue.targetSelector ?? null);
      } else {
        setHighlightedElement(null);
      }

      smoothScrollToSection(
        cue.sectionId,
        () => {
          if (cue.triggerPalmRipple && walkthroughStatusRef.current === 'playing') {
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
    [setHighlightedElement, smoothScrollToSection]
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
        setVoiceNeedsUnlock(false);
        setIsSpeaking(true);
      } catch {
        // Browser autoplay policy requires first user gesture; keep visual tour playing smoothly
        isAudioActuallyPlayingRef.current = false;
        setVoiceNeedsUnlock(true);
        setIsSpeaking(true);
      }
    },
    [ensureAudioAnalyser]
  );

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
      setWalkthroughStatus('completed');
      setGestureOverride('welcome');
    };

    const handlePause = () => {
      isAudioActuallyPlayingRef.current = false;
      if (walkthroughStatusRef.current !== 'playing') {
        setIsSpeaking(false);
      }
    };

    const handlePlay = () => {
      isAudioActuallyPlayingRef.current = true;
      setVoiceNeedsUnlock(false);
      setIsSpeaking(true);
      if (audioCtxRef.current?.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => {});
      }
    };

    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('play', handlePlay);

    // Start tour & Daisy's real voice immediately when the webpage opens
    applyCue(0);
    const startTimer = window.setTimeout(() => {
      void attemptPlayDaisyAudio(0);
    }, 350);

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
      setHighlightedElement(null);
    };
  }, [applyCue, attemptPlayDaisyAudio, setHighlightedElement]);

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

      if (walkthroughStatusRef.current === 'playing') {
        let currentT = virtualTimeRef.current;

        if (audio && isAudioActuallyPlayingRef.current && !audio.paused) {
          currentT = audio.currentTime;
          virtualTimeRef.current = currentT;

          // Primary: exact 25fps millisecond-locked viseme track extracted directly from Daisy's MP3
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
          // Visual auto-tour continues while waiting for autoplay tap
          currentT += dt;
          virtualTimeRef.current = currentT;
          if (currentT >= TOUR_DURATION_SECONDS) {
            setWalkthroughStatus('completed');
            setIsSpeaking(false);
            setHighlightedElement(null);
            setGestureOverride('welcome');
          }
        }

        // Find active cue matching current timestamp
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
        // Silent, paused, or waiting for audio unlock -> keep lips naturally closed
        canvasRef.current?.setVocalFeatures({
          jawOpen: 0,
          lipWidth: 0.45,
          vocalEnergy: 0,
        });
      }

      // Track live viewport UV of the exact DOM element Daisy is pointing at (updates smoothly even while scrolling)
      const shouldPointAtDom =
        walkthroughStatusRef.current === 'playing' &&
        gestureOverrideRef.current === 'pointLeft' &&
        !isWalkingRef.current &&
        Boolean(activeTargetSelectorRef.current);

      if (shouldPointAtDom && activeTargetSelectorRef.current) {
        const el = document.querySelector(activeTargetSelectorRef.current);
        if (el) {
          const rect = el.getBoundingClientRect();
          const vw = Math.max(window.innerWidth, 1);
          const vh = Math.max(window.innerHeight, 1);
          const isOnScreen = rect.bottom > 40 && rect.top < vh - 40;
          if (isOnScreen) {
            const aimX = rect.left + rect.width * activeAimRatioRef.current.x;
            const aimY = rect.top + Math.min(rect.height * activeAimRatioRef.current.y, 240);
            const clampedY = Math.max(72, Math.min(vh - 96, aimY));
            const clampedX = Math.max(36, Math.min(vw * 0.68, aimX));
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
  }, [applyCue, setHighlightedElement]);

  // Direct Tap-on-Daisy to Stop/Resume (ZERO visible buttons!) + Tap Anywhere Else to Look & Unlock Audio
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const targetEl = e.target as HTMLElement | null;
      // Never intercept clicks on real page links, buttons, forms, tabs, or dialogs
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

      // Tap directly on Daisy -> stop/pause her (or tap her again to resume/replay)
      if (canvasRef.current?.hitTestAvatar(u, v)) {
        const audio = audioRef.current;
        if (walkthroughStatusRef.current === 'playing') {
          audio?.pause();
          isProgrammaticScrollRef.current = false;
          setIsWalkingToSection(false);
          setIsSpeaking(false);
          setHighlightedElement(null);
          setWalkthroughStatus('paused');
          walkthroughStatusRef.current = 'paused';
          setGestureOverride('welcome');
          canvasRef.current.setVocalFeatures({
            jawOpen: 0,
            lipWidth: 0.45,
            vocalEnergy: 0,
          });
          canvasRef.current.triggerTouchRipple({ u, v });
        } else if (walkthroughStatusRef.current === 'paused') {
          setWalkthroughStatus('playing');
          walkthroughStatusRef.current = 'playing';
          const activeCue = DAISY_AUDIO_TIMELINE[Math.max(0, lastCueAppliedRef.current)];
          if (
            activeCue &&
            (activeCue.gesture === 'pointLeft' || activeCue.gesture === 'touchScreen')
          ) {
            setGestureOverride(activeCue.gesture);
            setHighlightedElement(activeCue.targetSelector ?? null);
          }
          void attemptPlayDaisyAudio(virtualTimeRef.current);
          canvasRef.current.triggerTouchRipple({ u, v });
        } else {
          // Completed -> tap Daisy to replay smoothly from the beginning
          virtualTimeRef.current = 0;
          lastCueAppliedRef.current = -1;
          setWalkthroughStatus('playing');
          walkthroughStatusRef.current = 'playing';
          applyCue(0);
          void attemptPlayDaisyAudio(0);
          canvasRef.current.triggerTouchRipple({ u, v });
        }
        return;
      }

      // Tapped anywhere else on screen -> unlock Daisy's MP3 audio if needed & make her look where you tapped
      if (
        walkthroughStatusRef.current === 'playing' &&
        !isAudioActuallyPlayingRef.current
      ) {
        void attemptPlayDaisyAudio(virtualTimeRef.current);
      }

      canvasRef.current?.lookAtScreenTap(u, v);
    };

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      setPointerNdc({ x: nx, y: ny });
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [applyCue, attemptPlayDaisyAudio, setHighlightedElement]);

  // Pause programmatic auto-scroll gracefully if user manually scrolls (3D engine reads window.scrollY at 60fps for 1:1 walking)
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
    <>
      {/* Full-Viewport Frameless Translucent Animated Hologram Daisy — Tap Her Directly to Stop/Resume */}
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
        }}
        ecoMode={false}
      />

      {/* Frameless Cinema Subtitle Line at Bottom-Center (Visible Only While Playing; Zero Buttons or Bars) */}
      {walkthroughStatus === 'playing' && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex flex-col items-center gap-1.5 px-4"
        >
          {voiceNeedsUnlock && (
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-cyan-300/90 [text-shadow:0_2px_10px_rgba(0,0,0,0.96)]">
              Tap anywhere to hear Daisy
            </span>
          )}
          <p className="max-w-2xl text-center text-xs leading-5 font-medium text-cyan-50/95 [text-shadow:0_2px_14px_rgba(0,0,0,0.96),0_0_24px_rgba(8,47,73,0.95)] sm:text-sm sm:leading-6">
            <span className="mr-2 font-mono text-[11px] uppercase tracking-widest text-cyan-300">
              {currentCue.title}
            </span>
            {captionText}
          </p>
        </div>
      )}
    </>
  );
}
