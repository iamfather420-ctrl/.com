import { FormEvent, useState } from 'react';
import type { DaisyConversationState } from '../hologram/presence/types';
import {
  GAZE_MOUTH_LANDMARK_LIMITATION,
  OFFLINE_PAGE_GUIDE_LABEL,
} from '../hologram/presence/types';

export interface DaisyPresenceControlsProps {
  state: DaisyConversationState;
  cameraEnabled: boolean;
  micEnabled: boolean;
  autoConversation: boolean;
  cameraActive: boolean;
  micActive: boolean;
  visionLabel: string;
  daisyUnavailable: boolean;
  statusText: string;
  onToggleCamera: (enabled: boolean) => void;
  onToggleMic: (enabled: boolean) => void;
  onToggleAuto: (enabled: boolean) => void;
  onPushToTalkStart: () => void;
  onPushToTalkEnd: () => void;
  onStop: () => void;
  onSubmitText: (text: string) => void;
  onUseOfflineGuide?: () => void;
}

export function DaisyPresenceControls({
  state,
  cameraEnabled,
  micEnabled,
  autoConversation,
  cameraActive,
  micActive,
  visionLabel,
  daisyUnavailable,
  statusText,
  onToggleCamera,
  onToggleMic,
  onToggleAuto,
  onPushToTalkStart,
  onPushToTalkEnd,
  onStop,
  onSubmitText,
  onUseOfflineGuide,
}: DaisyPresenceControlsProps) {
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onSubmitText(text);
    setDraft('');
  };

  return (
    <div className="pointer-events-auto fixed bottom-24 left-3 z-40 flex max-w-[calc(100vw-1.5rem)] items-end gap-2 text-left sm:bottom-28">
      <div className="flex w-[min(20rem,calc(100vw-1.5rem))] shrink-0 flex-col">
      <button
        type="button"
        className="mb-2 shrink-0 rounded-full border border-white/15 bg-[#050608]/92 px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.16em] text-cyan-200 shadow-lg shadow-black/40"
        onClick={() => setOpen((value) => !value)}
      >
        DAISY PRESENCE · {state}
      </button>
      <div className="mb-2 flex shrink-0 flex-wrap gap-2 text-[11px]" aria-live="polite">
        <span
          className={`rounded-full px-2 py-0.5 ${
            cameraActive ? 'bg-emerald-500/20 text-emerald-200' : 'bg-white/5 text-slate-400'
          }`}
        >
          Camera {cameraActive ? 'active' : cameraEnabled ? 'starting' : 'off'}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 ${
            micActive ? 'bg-emerald-500/20 text-emerald-200' : 'bg-white/5 text-slate-400'
          }`}
        >
          Mic {micActive ? 'active' : micEnabled ? 'starting' : 'off'}
        </span>
      </div>
      <form className="flex shrink-0 gap-2 rounded-xl border border-white/15 bg-[#050608]/92 p-2 shadow-lg shadow-black/40" onSubmit={submit}>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Type to Daisy"
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-slate-100 outline-none"
        />
        <button
          type="submit"
          className="rounded-lg border border-white/15 px-2 py-1.5 text-xs text-slate-100"
        >
          Send
        </button>
        <button
          type="button"
          className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-2 py-1.5 text-xs text-rose-100"
          onClick={onStop}
        >
          Stop
        </button>
      </form>
      </div>
      {open ? (
    <div className="fixed bottom-24 left-[min(46rem,calc(100vw-21.5rem))] z-40 max-h-[min(16rem,calc(100vh-12rem))] w-[min(18rem,calc(100vw-1.5rem))] overflow-y-auto rounded-xl border border-white/15 bg-[#050608]/92 p-3 shadow-2xl shadow-black/50 backdrop-blur-md sm:bottom-28">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[10px] font-semibold tracking-[0.16em] text-cyan-200">
          DAISY PRESENCE
        </p>
        <p className="font-mono text-[10px] tracking-[0.12em] text-slate-300">{state}</p>
      </div>

      <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
        <span
          className={`rounded-full px-2 py-0.5 ${
            cameraActive ? 'bg-emerald-500/20 text-emerald-200' : 'bg-white/5 text-slate-400'
          }`}
        >
          Camera {cameraActive ? 'active' : 'off'}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 ${
            micActive ? 'bg-emerald-500/20 text-emerald-200' : 'bg-white/5 text-slate-400'
          }`}
        >
          Mic {micActive ? 'active' : 'off'}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-200">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={cameraEnabled}
            onChange={(event) => onToggleCamera(event.target.checked)}
          />
          Camera
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={micEnabled}
            onChange={(event) => onToggleMic(event.target.checked)}
          />
          Microphone
        </label>
        <label className="col-span-2 flex items-center gap-2">
          <input
            type="checkbox"
            checked={autoConversation}
            onChange={(event) => onToggleAuto(event.target.checked)}
          />
          Auto conversation
        </label>
      </div>

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          className="flex-1 rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-2 py-1.5 text-xs text-cyan-100"
          onPointerDown={onPushToTalkStart}
          onPointerUp={onPushToTalkEnd}
          onPointerLeave={onPushToTalkEnd}
        >
          Hold to talk
        </button>
      </div>

      <p className="mt-2 text-[11px] leading-4 text-slate-400">{statusText}</p>
      <p className="mt-1 text-[10px] leading-4 text-slate-500">{visionLabel}</p>
      <p className="mt-1 text-[10px] leading-4 text-slate-500">{GAZE_MOUTH_LANDMARK_LIMITATION}</p>
      {daisyUnavailable ? (
        <p className="mt-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-amber-300">
          Daisy is unavailable
        </p>
      ) : null}
      {onUseOfflineGuide ? (
        <button
          type="button"
          className="mt-2 text-[10px] text-slate-400 underline"
          onClick={onUseOfflineGuide}
        >
          {OFFLINE_PAGE_GUIDE_LABEL}
        </button>
      ) : null}
    </div>
      ) : null}
    </div>
  );
}
