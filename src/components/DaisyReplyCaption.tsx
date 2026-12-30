import { DAISY_VOICE_UNAVAILABLE_LABEL } from '../hologram/daisyVoice';

interface DaisyReplyCaptionProps {
  text: string | null;
  voiceUnavailable: boolean;
  walkthroughNotice?: string | null;
}

export function DaisyReplyCaption({
  text,
  voiceUnavailable,
  walkthroughNotice,
}: DaisyReplyCaptionProps) {
  if (!text && !walkthroughNotice) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 sm:bottom-6"
      role="status"
      aria-live="polite"
    >
      <div className="pointer-events-auto max-w-xl rounded-xl border border-white/15 bg-[#050608]/92 px-4 py-3 text-left shadow-2xl shadow-black/50 backdrop-blur-md">
        {walkthroughNotice ? (
          <p className="font-mono text-[11px] font-semibold tracking-[0.12em] text-amber-300">
            {walkthroughNotice}
          </p>
        ) : null}
        {text ? (
          <p className={`text-sm leading-6 text-slate-100 ${walkthroughNotice ? 'mt-2' : ''}`}>
            {text}
          </p>
        ) : null}
        {text && voiceUnavailable ? (
          <p className="mt-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-amber-300">
            {DAISY_VOICE_UNAVAILABLE_LABEL}
          </p>
        ) : null}
      </div>
    </div>
  );
}
