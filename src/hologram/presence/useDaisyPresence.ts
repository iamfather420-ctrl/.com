import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DaisyPresenceRuntime } from './presenceRuntime';
import { DaisyPrivacyController } from './privacyController';
import { DaisySpeechRecognizer } from './speechRecognition';
import { DaisyListenCapture } from './listenCapture';
import {
  createDaisySessionAdapter,
  readDaisyBackendOriginFromEnv,
  type DaisyTurnResult,
} from './daisySessionAdapter';
import { selectVisionProvider } from './selectVisionProvider';
import { smoothToward } from './hologramBehavior';
import type { DaisyConversationState, RgbaFrame } from './types';
import { DAISY_UNAVAILABLE_MESSAGE } from './types';

export interface DaisyPresenceViewState {
  conversationState: DaisyConversationState;
  cameraEnabled: boolean;
  micEnabled: boolean;
  autoConversation: boolean;
  cameraActive: boolean;
  micActive: boolean;
  visionLabel: string;
  daisyUnavailable: boolean;
  statusText: string;
  lookX: number;
  lookY: number;
  presenceActive: boolean;
  expression: 'idle' | 'presence' | 'attention' | 'listening' | 'thinking' | 'speaking' | 'handoff';
  listening: boolean;
  thinking: boolean;
}

export function useDaisyPresence(options: {
  daisyScreenX: number;
  daisyPlaybackActive: boolean;
  daisyPlaybackEnergy: number | (() => number);
  onBargeIn: () => void;
  onTranscript: (text: string) => void;
}) {
  const privacy = useMemo(() => new DaisyPrivacyController(), []);
  const recognizer = useMemo(() => new DaisySpeechRecognizer(), []);
  const listenCapture = useMemo(() => new DaisyListenCapture(recognizer), [recognizer]);
  const session = useMemo(
    () =>
      createDaisySessionAdapter({
        backendOrigin: readDaisyBackendOriginFromEnv(
          import.meta.env as unknown as Record<string, string | undefined>
        ),
      }),
    []
  );
  const runtimeRef = useRef<DaisyPresenceRuntime | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lookRef = useRef({ x: 0, y: 0 });
  const pushToTalkRef = useRef(false);
  const playbackRef = useRef({ active: false, energy: 0 });
  const optionsRef = useRef(options);
  optionsRef.current = options;
  playbackRef.current = {
    active: options.daisyPlaybackActive,
    energy:
      typeof options.daisyPlaybackEnergy === 'function'
        ? options.daisyPlaybackEnergy()
        : options.daisyPlaybackEnergy,
  };

  const [view, setView] = useState<DaisyPresenceViewState>({
    conversationState: 'DISABLED',
    cameraEnabled: false,
    micEnabled: false,
    autoConversation: false,
    cameraActive: false,
    micActive: false,
    visionLabel: 'Vision idle',
    daisyUnavailable: false,
    statusText: 'Presence awareness is off until you enable the camera or microphone.',
    lookX: 0,
    lookY: 0,
    presenceActive: false,
    expression: 'idle',
    listening: false,
    thinking: false,
  });

  const publish = useCallback((partial: Partial<DaisyPresenceViewState>) => {
    setView((prev) => ({ ...prev, ...partial }));
  }, []);

  const stopSensors = useCallback(() => {
    listenCapture.abort();
    privacy.stopAll();
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    analyserRef.current = null;
    void audioContextRef.current?.close();
    audioContextRef.current = null;
    runtimeRef.current?.stop();
  }, [listenCapture, privacy]);

  const attachCapture = useCallback(async () => {
    const snap = privacy.snapshot();
    const stream = privacy.getStream();
    streamRef.current = stream;
    if (stream && videoRef.current && snap.cameraEnabled) {
      videoRef.current.srcObject = stream;
      await videoRef.current.play().catch(() => undefined);
    }
    if (stream && snap.micEnabled && !analyserRef.current) {
      const AudioContextCtor =
        window.AudioContext ||
        (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioContextCtor) {
        const context = new AudioContextCtor();
        const source = context.createMediaStreamSource(stream);
        const analyser = context.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);
        audioContextRef.current = context;
        analyserRef.current = analyser;
      }
    }
    if (!runtimeRef.current) {
      runtimeRef.current = new DaisyPresenceRuntime({
        vision: selectVisionProvider(),
        daisyScreenX: options.daisyScreenX,
      });
      await runtimeRef.current.start();
    }
    const permissions = privacy.permissions();
    if (
      (snap.cameraEnabled && permissions.camera === 'denied') ||
      (snap.micEnabled && permissions.mic === 'denied')
    ) {
      runtimeRef.current.machine.dispatch({
        type: 'PERMISSIONS_DENIED',
        nowMs: performance.now(),
      });
    }
  }, [options.daisyScreenX, privacy]);

  const setCameraEnabled = useCallback(
    async (enabled: boolean) => {
      await privacy.setCameraEnabled(enabled);
      if (enabled || privacy.snapshot().micEnabled) await attachCapture();
      else stopSensors();
      publish({
        cameraEnabled: enabled,
        cameraActive: privacy.snapshot().cameraActive,
        conversationState: runtimeRef.current?.machine.snapshot().state ?? 'DISABLED',
      });
    },
    [attachCapture, privacy, publish, stopSensors]
  );

  const setMicEnabled = useCallback(
    async (enabled: boolean) => {
      await privacy.setMicEnabled(enabled);
      if (enabled || privacy.snapshot().cameraEnabled) await attachCapture();
      else stopSensors();
      publish({
        micEnabled: enabled,
        micActive: privacy.snapshot().micActive,
      });
    },
    [attachCapture, privacy, publish, stopSensors]
  );

  const setAutoConversation = useCallback(
    (enabled: boolean) => {
      privacy.setAutoConversation(enabled);
      publish({ autoConversation: enabled });
    },
    [privacy, publish]
  );

  const stopAll = useCallback(() => {
    privacy.setAutoConversation(false);
    void privacy.setCameraEnabled(false);
    void privacy.setMicEnabled(false);
    stopSensors();
    session.interrupt();
    options.onBargeIn();
    publish({
      cameraEnabled: false,
      micEnabled: false,
      autoConversation: false,
      cameraActive: false,
      micActive: false,
      conversationState: 'DISABLED',
      presenceActive: false,
      statusText: 'Sensors stopped.',
    });
  }, [options, privacy, publish, session, stopSensors]);

  const startPushToTalk = useCallback(() => {
    pushToTalkRef.current = true;
    options.onBargeIn();
    session.interrupt();
    if (!privacy.snapshot().micEnabled) {
      void setMicEnabled(true);
    }
    listenCapture.sync(true, (text) => options.onTranscript(text));
    runtimeRef.current?.machine.dispatch({
      type: 'PUSH_TO_TALK',
      nowMs: performance.now(),
    });
  }, [listenCapture, options, privacy, session, setMicEnabled]);

  const endPushToTalk = useCallback(() => {
    if (!pushToTalkRef.current) return;
    pushToTalkRef.current = false;
    listenCapture.finish((text) => options.onTranscript(text));
  }, [listenCapture, options]);

  const sendTurn = useCallback(
    async (text: string): Promise<DaisyTurnResult> => {
      runtimeRef.current?.machine.dispatch({
        type: 'TEXT_SUBMIT',
        nowMs: performance.now(),
      });
      const result = await session.sendTurn(text);
      if (!result.ok) {
        runtimeRef.current?.machine.dispatch({
          type: 'BACKEND_UNAVAILABLE',
          nowMs: performance.now(),
          message: result.reason,
        });
        publish({
          daisyUnavailable: true,
          statusText: DAISY_UNAVAILABLE_MESSAGE,
          conversationState: 'TEMPORARILY_UNAVAILABLE',
        });
        return result;
      }
      runtimeRef.current?.machine.dispatch({
        type: 'RESPONSE_READY',
        nowMs: performance.now(),
      });
      publish({
        daisyUnavailable: false,
        conversationState: 'RESPONDING',
        statusText: 'Daisy replied through the authoritative backend.',
      });
      return result;
    },
    [publish, session]
  );

  const markResponseDone = useCallback(() => {
    runtimeRef.current?.machine.dispatch({
      type: 'RESPONSE_DONE',
      nowMs: performance.now(),
    });
  }, []);

  useEffect(() => {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', 'true');
    videoRef.current = video;
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 240;
    canvasRef.current = canvas;

    let raf = 0;
    let last = performance.now();
    let ticking = false;
    const loop = async () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const runtime = runtimeRef.current;
      const privacySnap = privacy.snapshot();
      if (
        !ticking &&
        runtime &&
        (privacySnap.cameraEnabled || privacySnap.micEnabled) &&
        !privacySnap.pageHidden
      ) {
        ticking = true;
        runtime.setDaisyScreenX(optionsRef.current.daisyScreenX);
        let frame: RgbaFrame | null = null;
        if (privacySnap.cameraActive && videoRef.current && canvasRef.current) {
          const ctx = canvasRef.current.getContext('2d', { willReadFrequently: true });
          if (ctx && videoRef.current.readyState >= 2) {
            ctx.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
            const image = ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
            frame = {
              width: image.width,
              height: image.height,
              data: image.data,
              timestampMs: now,
            };
          }
        }
        let audio: {
          samples: Float32Array;
          sampleRate: number;
          daisyPlaybackActive: boolean;
          daisyPlaybackEnergy: number;
        } | null = null;
        if (privacySnap.micActive && analyserRef.current && audioContextRef.current) {
          const samples = new Float32Array(analyserRef.current.fftSize);
          analyserRef.current.getFloatTimeDomainData(samples);
          const energyOption = optionsRef.current.daisyPlaybackEnergy;
          audio = {
            samples,
            sampleRate: audioContextRef.current.sampleRate,
            daisyPlaybackActive: optionsRef.current.daisyPlaybackActive,
            daisyPlaybackEnergy:
              typeof energyOption === 'function' ? energyOption() : energyOption,
          };
        }
        const result = await runtime.tick({
          nowMs: now,
          frame,
          audio,
          autoConversation: privacySnap.autoConversation,
          pushToTalk: pushToTalkRef.current,
          cameraEnabled: privacySnap.cameraEnabled,
          micEnabled: privacySnap.micEnabled,
        });
        if (result.bargeIn) {
          session.interrupt();
          optionsRef.current.onBargeIn();
        }
        const shouldListen =
          result.state === 'LISTENING' &&
          (privacySnap.autoConversation || pushToTalkRef.current);
        if (result.endpoint && listenCapture.listening && !pushToTalkRef.current) {
          listenCapture.finish((text) => optionsRef.current.onTranscript(text));
        } else {
          listenCapture.sync(shouldListen, (text) => optionsRef.current.onTranscript(text));
        }
        lookRef.current = {
          x: smoothToward(lookRef.current.x, result.hologram.lookX, dt, 0.28),
          y: smoothToward(lookRef.current.y, result.hologram.lookY, dt, 0.28),
        };
        publish({
          conversationState: result.state,
          cameraActive: privacySnap.cameraActive,
          micActive: privacySnap.micActive,
          visionLabel: result.vision?.providerLabel ?? 'Vision idle',
          lookX: lookRef.current.x,
          lookY: lookRef.current.y,
          presenceActive: result.hologram.partnerPresent,
          expression: result.hologram.expression,
          listening: result.hologram.listening,
          thinking: result.hologram.thinking,
          statusText: result.ambiguousSpeakers
            ? 'More than one person may be speaking. Please say who is talking to Daisy.'
            : runtime.machine.snapshot().reason,
        });
        ticking = false;
      }
      raf = window.requestAnimationFrame(() => {
        void loop();
      });
    };
    raf = window.requestAnimationFrame(() => {
      void loop();
    });

    const onVisibility = () => {
      const hidden = document.visibilityState === 'hidden';
      void privacy.setPageHidden(hidden).then(() => {
        if (hidden) {
          stopSensors();
          publish({
            cameraActive: false,
            micActive: false,
            conversationState: 'DISABLED',
            statusText: 'Sensors stopped because the page is hidden.',
          });
        }
      });
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisibility);
      stopSensors();
      session.disconnect();
    };
  }, [listenCapture, privacy, publish, session, stopSensors]);

  return {
    view,
    setCameraEnabled,
    setMicEnabled,
    setAutoConversation,
    startPushToTalk,
    endPushToTalk,
    stopAll,
    sendTurn,
    markResponseDone,
    session,
  };
}
