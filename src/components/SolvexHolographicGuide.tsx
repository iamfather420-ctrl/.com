import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  Mic,
  Pause,
  Play,
  RotateCcw,
  Send,
  SkipForward,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';

export interface DaisyGuideAdapter {
  ask(input: {
    message: string;
    currentSection: string;
    signal: AbortSignal;
  }): Promise<string>;
}

interface SolvexHolographicGuideProps {
  daisyAdapter?: DaisyGuideAdapter;
}

interface TourStep {
  section: string;
  label: string;
  caption: string;
}

interface SpeechRecognitionResultLike {
  transcript: string;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<SpeechRecognitionResultLike>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const TOUR: TourStep[] = [
  {
    section: 'home',
    label: 'Welcome',
    caption:
      'Welcome to SOLVEX, the Infinite Space Solution Engine. Here, the problem comes first. The goal is to develop a solution around the real need instead of forcing a business into a one-size-fits-all application.',
  },
  {
    section: 'singularity',
    label: 'Why SOLVEX exists',
    caption:
      'Autonomous capability is expanding, but capability alone does not establish correctness. SOLVEX is being developed to connect capability with evidence, verification, accountable authority, and controlled execution.',
  },
  {
    section: 'about',
    label: 'What SOLVEX is',
    caption:
      'SOLVEX starts with a concrete business problem, its constraints, and the required outcome. A proposed solution is developed around that problem, then evaluated independently before any authorized software implementation can proceed.',
  },
  {
    section: 'philosophy',
    label: 'The governing principles',
    caption:
      'One distinction matters throughout this system: capability is not authority, authority is not authorization, and authorization is not execution. Information is not evidence, and evidence is not automatically proof.',
  },
  {
    section: 'technology',
    label: 'The engine architecture',
    caption:
      'The documented flow moves from problem identification through paradox architecture, solution development, variable separation, independent verification, a verdict, and—only after the required conditions—purpose-built software generation. Software then requires its own testing and approval.',
  },
  {
    section: 'capabilities',
    label: 'Capabilities',
    caption:
      'These are the capabilities SOLVEX is designed to provide. A capability description is not a claim that a particular customer run has occurred or that a specific result has already been verified.',
  },
  {
    section: 'marketplace',
    label: 'The marketplace',
    caption:
      'The marketplace catalog is intentionally empty right now. SOLVEX will list products only after they qualify for commercial release. No product, purchase, customer result, or proof receipt is being represented as already available here. The principle is proof before purchase.',
  },
  {
    section: 'contact',
    label: 'Start a conversation',
    caption:
      'If you want to discuss a business problem, partnership, or commercial question, use the contact section. Operational problem intake and protected testing are handled through the separate SOLVEX terminal.',
  },
];

function answerFromPublicSite(question: string): string {
  const q = question.toLowerCase();

  if (/marketplace|catalog|product|purchase|buy|price/.test(q)) {
    return 'The SOLVEX marketplace is intentionally empty at this stage. Only products that have completed the required verification and commercial-release approval process will be listed. There are no products or purchases being represented as available right now.';
  }
  if (/what is solvex|solvex do|engine/.test(q)) {
    return 'SOLVEX is the Infinite Space Solution Engine. It begins with a business problem, develops a candidate solution around the problem and its constraints, and separates solution development from independent verification and authorized implementation.';
  }
  if (/how.*work|process|steps|paradox/.test(q)) {
    return 'The documented process is problem identification, relevant paradox processing, solution development, variable separation, independent verification, a verification verdict, and then—only when the required conditions and authorization are met—JIT software generation. Generated software still needs its own testing and approval.';
  }
  if (/verify|verification|proof|evidence|receipt|tested/.test(q)) {
    return 'A proposed solution is not automatically verified, and a solution verdict does not automatically verify generated software. Evidence must be evaluated independently against defined conditions. This public guide does not create or claim a verification receipt.';
  }
  if (/submit|intake|problem/.test(q)) {
    return 'To submit an operational business problem, use the Submit a Business Problem link on this site. It opens the protected SOLVEX terminal at uarefake.space. This guide cannot submit a problem on your behalf.';
  }
  if (/daisy|avatar|hologram|guide/.test(q)) {
    return 'This holographic guide is the website presentation layer. Its conversation interface is deliberately separate from the future Daisy Haminja integration. Daisy can be connected through a dedicated adapter when that integration is ready.';
  }
  if (/contact|partnership|email|talk/.test(q)) {
    return 'Use the public business inquiry form in the Contact section for general business, partnership, and commercial inquiries. Operational problem execution is handled separately in the protected terminal.';
  }
  if (/terminal|guest|test software|workspace/.test(q)) {
    return 'The public site links to the separate SOLVEX terminal for customer workspaces, problem intake, and controlled testing. Access and execution depend on the terminal’s real authentication, authorization, and verification controls.';
  }

  return 'I can explain the information published on this SOLVEX page and guide you to its sections. I am not connected to Daisy Haminja or a live SOLVEX execution session yet, so I cannot make account-specific claims, submit work, run software, create receipts, or authorize purchases.';
}

export function SolvexHolographicGuide({
  daisyAdapter,
}: SolvexHolographicGuideProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isTouring, setIsTouring] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [caption, setCaption] = useState('Welcome. I can walk you through SOLVEX or answer a question about this page.');
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'guide' | 'visitor'; text: string }>>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [currentSection, setCurrentSection] = useState('home');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const manualScrollRef = useRef(false);

  useEffect(() => {
    // Open with a visible welcome; narration begins after the visitor taps Start,
    // which avoids relying on browser autoplay permission for speech.
    setIsOpen(true);
  }, []);

  const speak = (text: string) => {
    if (!voiceEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.98;
    utterance.pitch = 1.02;
    window.speechSynthesis.speak(utterance);
  };

  const stopTour = () => {
    setIsTouring(false);
    setIsPaused(false);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  };

  const startTour = () => {
    setIsOpen(true);
    setIsPaused(false);
    setActiveStep(0);
    setIsTouring(true);
  };

  useEffect(() => {
    if (!isTouring || isPaused || !isOpen) return;

    const step = TOUR[activeStep];
    if (!step) {
      stopTour();
      return;
    }

    setCurrentSection(step.section);
    setCaption(step.caption);
    const target = document.getElementById(step.section);
    if (target) {
      manualScrollRef.current = true;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.setTimeout(() => {
        manualScrollRef.current = false;
      }, 1300);
    }

    let fallbackTimer = 0;
    let utterance: SpeechSynthesisUtterance | null = null;
    if (voiceEnabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      utterance = new SpeechSynthesisUtterance(step.caption);
      utterance.rate = 0.98;
      utterance.pitch = 1.02;
      utterance.onend = () => {
        fallbackTimer = window.setTimeout(() => {
          if (activeStep >= TOUR.length - 1) {
            stopTour();
          } else {
            setActiveStep((value) => value + 1);
          }
        }, 900);
      };
      window.speechSynthesis.speak(utterance);
    } else {
      fallbackTimer = window.setTimeout(() => {
        if (activeStep >= TOUR.length - 1) stopTour();
        else setActiveStep((value) => value + 1);
      }, 9000);
    }

    return () => {
      window.clearTimeout(fallbackTimer);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, [activeStep, isTouring, isOpen, voiceEnabled]);

  useEffect(() => {
    const handleManualInput = (event: Event) => {
      if (!isTouring || manualScrollRef.current) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('[data-guide-ui]')) return;
      stopTour();
      setCaption('Tour paused because you navigated manually. Ask me a question or restart the tour whenever you like.');
    };
    window.addEventListener('wheel', handleManualInput, { passive: true });
    window.addEventListener('touchstart', handleManualInput, { passive: true });
    return () => {
      window.removeEventListener('wheel', handleManualInput);
      window.removeEventListener('touchstart', handleManualInput);
    };
  }, [isTouring]);

  useEffect(() => {
    const updateSection = () => {
      const candidates = TOUR.map((step) => {
        const element = document.getElementById(step.section);
        return { id: step.section, top: element?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY };
      }).filter((item) => item.top < window.innerHeight * 0.55);
      if (candidates.length) {
        const current = candidates.sort((a, b) => b.top - a.top)[0];
        setCurrentSection(current.id);
      }
    };
    window.addEventListener('scroll', updateSection, { passive: true });
    return () => window.removeEventListener('scroll', updateSection);
  }, []);

  useEffect(() => () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    recognitionRef.current?.abort();
    abortRef.current?.abort();
  }, []);

  const submitQuestion = async (event?: FormEvent) => {
    event?.preventDefault();
    const question = draft.trim();
    if (!question || isThinking) return;
    stopTour();
    setIsOpen(true);
    setDraft('');
    setMessages((items) => [...items, { role: 'visitor', text: question }]);
    setIsThinking(true);
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;

    try {
      const answer = daisyAdapter
        ? await daisyAdapter.ask({ message: question, currentSection, signal: controller.signal })
        : answerFromPublicSite(question);
      if (controller.signal.aborted) return;
      setMessages((items) => [...items, { role: 'guide', text: answer }]);
      setCaption(answer);
      speak(answer);
    } catch {
      if (!controller.signal.aborted) {
        setMessages((items) => [...items, { role: 'guide', text: 'I could not reach the conversation service. You can still use the guided tour and the published page content.' }]);
      }
    } finally {
      if (!controller.signal.aborted) setIsThinking(false);
    }
  };

  const startListening = () => {
    stopTour();
    setIsOpen(true);
    const speechWindow = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setCaption('Voice input is not supported by this browser. You can type your question instead.');
      return;
    }
    try {
      const recognition = new Recognition();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const spoken = event.results[0]?.[0]?.transcript?.trim();
        if (spoken) setDraft(spoken);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setCaption('The microphone could not be started. Check browser microphone permission or type your question.');
    }
  };

  const navigateTo = (section: string) => {
    stopTour();
    setCurrentSection(section);
    document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const skipStep = () => {
    setIsPaused(false);
    if (activeStep >= TOUR.length - 1) {
      stopTour();
      return;
    }
    setActiveStep((value) => value + 1);
  };

  return (
    <div className="solvex-guide-root" data-guide-ui>
      <style>{`
        .solvex-guide-root { position: fixed; z-index: 70; right: max(16px, env(safe-area-inset-right)); bottom: max(16px, env(safe-area-inset-bottom)); font-family: inherit; color: #ecfeff; }
        .solvex-guide-launch { display:flex; align-items:center; gap:10px; border:1px solid rgba(103,232,249,.55); border-radius:999px; padding:10px 16px 10px 10px; background:rgba(3,12,24,.94); color:#e0fbff; box-shadow:0 0 26px rgba(34,211,238,.22),0 12px 40px rgba(0,0,0,.45); cursor:pointer; }
        .solvex-guide-launch:hover { border-color:#a5f3fc; box-shadow:0 0 34px rgba(34,211,238,.34),0 12px 40px rgba(0,0,0,.5); }
        .solvex-guide-orb { width:38px; height:38px; display:grid; place-items:center; border-radius:50%; background:radial-gradient(circle at 35% 30%,#ecfeff,#22d3ee 38%,#075985 72%,#020617); color:#00131b; box-shadow:0 0 18px rgba(34,211,238,.7); }
        .solvex-guide-panel { width:min(390px,calc(100vw - 24px)); max-height:min(76vh,720px); overflow-x:hidden; overflow-y:auto; border:1px solid rgba(103,232,249,.38); border-radius:22px; background:linear-gradient(155deg,rgba(7,19,34,.97),rgba(2,7,17,.98) 65%); box-shadow:0 0 45px rgba(8,145,178,.2),0 24px 80px rgba(0,0,0,.62); backdrop-filter:blur(18px); }
        .solvex-guide-head { display:flex; align-items:center; justify-content:space-between; padding:13px 15px; border-bottom:1px solid rgba(148,163,184,.15); }
        .solvex-guide-stage { position:relative; display:flex; align-items:center; justify-content:center; min-height:190px; overflow:hidden; background:radial-gradient(ellipse at 50% 70%,rgba(8,145,178,.18),transparent 62%),linear-gradient(180deg,rgba(8,47,73,.15),transparent); }
        .solvex-guide-grid { position:absolute; inset:auto 0 0; height:50px; opacity:.4; background:repeating-linear-gradient(90deg,transparent 0 28px,rgba(34,211,238,.24) 29px 30px),linear-gradient(0deg,rgba(34,211,238,.12),transparent); transform:perspective(100px) rotateX(55deg); transform-origin:bottom; }
        .solvex-guide-figure { position:relative; width:124px; height:174px; filter:drop-shadow(0 0 10px rgba(34,211,238,.7)); animation:solvexFloat 3.2s ease-in-out infinite; }
        .solvex-guide-figure svg { width:100%; height:100%; overflow:visible; }
        .solvex-guide-figure .bodyline { fill:rgba(34,211,238,.12); stroke:#a5f3fc; stroke-width:2.1; stroke-linecap:round; stroke-linejoin:round; }
        .solvex-guide-figure .detail { fill:none; stroke:#22d3ee; stroke-width:1.2; opacity:.9; }
        .solvex-guide-figure .scan { stroke:#ecfeff; stroke-width:1; opacity:.65; }
        .solvex-guide-figure.is-walking .leg-left { transform-origin:54px 124px; animation:solvexStep .48s ease-in-out infinite alternate; }
        .solvex-guide-figure.is-walking .leg-right { transform-origin:69px 124px; animation:solvexStep .48s ease-in-out infinite alternate-reverse; }
        .solvex-guide-figure.is-pointing .arm-right { transform-origin:74px 73px; transform:rotate(-44deg); }
        .solvex-guide-figure.is-pointing .touch-ripple { animation:solvexRipple 1.3s ease-out infinite; opacity:1; }
        .solvex-guide-figure .arm-right { transform-origin:74px 73px; transition:transform .45s ease; }
        .solvex-guide-caption { margin:0 14px 13px; padding:11px 12px; border:1px solid rgba(103,232,249,.18); border-radius:12px; background:rgba(8,47,73,.25); color:#d9faff; font-size:12px; line-height:1.55; max-height:88px; overflow:auto; }
        .solvex-guide-actions { display:flex; flex-wrap:wrap; gap:7px; padding:0 14px 12px; }
        .solvex-guide-actions button,.solvex-guide-send { display:inline-flex; align-items:center; justify-content:center; gap:6px; min-height:36px; border:1px solid rgba(148,163,184,.22); border-radius:9px; padding:7px 10px; background:rgba(15,23,42,.8); color:#e2e8f0; font-size:11px; font-weight:650; cursor:pointer; }
        .solvex-guide-actions button:hover,.solvex-guide-send:hover { border-color:rgba(103,232,249,.65); color:#a5f3fc; }
        .solvex-guide-actions button:disabled { opacity:.4; cursor:not-allowed; }
        .solvex-guide-chat { display:flex; flex-direction:column; gap:7px; max-height:150px; overflow:auto; padding:0 14px 10px; }
        .solvex-guide-message { max-width:92%; border-radius:12px; padding:8px 10px; font-size:12px; line-height:1.45; }
        .solvex-guide-message.visitor { align-self:flex-end; background:rgba(30,64,175,.35); border:1px solid rgba(96,165,250,.2); }
        .solvex-guide-message.guide { align-self:flex-start; background:rgba(8,47,73,.42); border:1px solid rgba(103,232,249,.16); }
        .solvex-guide-form { display:flex; gap:7px; padding:0 14px 14px; }
        .solvex-guide-form input { min-width:0; flex:1; min-height:40px; border:1px solid rgba(148,163,184,.25); border-radius:10px; background:rgba(2,6,23,.85); color:#f8fafc; padding:8px 11px; font-size:13px; outline:none; }
        .solvex-guide-form input:focus { border-color:#22d3ee; }
        .solvex-guide-send { min-width:42px; border-color:rgba(34,211,238,.35); background:rgba(8,145,178,.2); }
        .solvex-guide-progress { height:2px; background:rgba(148,163,184,.15); }
        .solvex-guide-progress span { display:block; height:100%; background:linear-gradient(90deg,#0891b2,#a5f3fc); transition:width .35s; }
        @keyframes solvexFloat { 0%,100% { transform:translateY(2px); } 50% { transform:translateY(-8px); } }
        @keyframes solvexStep { from { transform:rotate(-15deg); } to { transform:rotate(15deg); } }
        @keyframes solvexRipple { 0% { transform:scale(.25); opacity:.8; } 100% { transform:scale(2.2); opacity:0; } }
        @media (max-width:520px) { .solvex-guide-root { right:12px; bottom:max(12px,env(safe-area-inset-bottom)); } .solvex-guide-panel { width:calc(100vw - 24px); max-height:78vh; } .solvex-guide-stage { min-height:150px; } .solvex-guide-figure { transform:scale(.84); transform-origin:center; } }
        @media (prefers-reduced-motion:reduce) { .solvex-guide-figure,.solvex-guide-figure *,.solvex-guide-progress span { animation:none!important; transition:none!important; } }
      `}</style>

      {!isOpen ? (
        <button type="button" className="solvex-guide-launch" onClick={() => setIsOpen(true)} aria-label="Open the SOLVEX holographic guide">
          <span className="solvex-guide-orb"><Sparkles size={19} /></span>
          <span style={{ textAlign: 'left' }}>
            <span style={{ display: 'block', fontSize: 12, fontWeight: 800, letterSpacing: '.12em' }}>SOLVEX GUIDE</span>
            <span style={{ display: 'block', fontSize: 10, color: '#a5f3fc' }}>Meet your holographic guide</span>
          </span>
        </button>
      ) : (
        <section className="solvex-guide-panel" aria-label="SOLVEX interactive holographic guide">
          <header className="solvex-guide-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <span className="solvex-guide-orb"><Sparkles size={18} /></span>
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '.12em' }}>SOLVEX GUIDE</div>
                <div style={{ fontSize: 10, color: '#67e8f9' }}>{isTouring ? `GUIDED TOUR · ${activeStep + 1}/${TOUR.length}` : 'ASK ME ABOUT SOLVEX'}</div>
              </div>
            </div>
            <button type="button" onClick={() => { stopTour(); setIsOpen(false); }} aria-label="Close guide" style={{ border: 0, background: 'transparent', color: '#cbd5e1', padding: 8, cursor: 'pointer' }}><X size={19} /></button>
          </header>

          <div className="solvex-guide-progress"><span style={{ width: `${isTouring ? ((activeStep + 1) / TOUR.length) * 100 : 0}%` }} /></div>

          <div className="solvex-guide-stage">
            <div className="solvex-guide-grid" />
            <div className={`solvex-guide-figure ${isTouring ? 'is-walking is-pointing' : 'is-pointing'}`} aria-hidden="true">
              <svg viewBox="0 0 124 174" role="img">
                <defs>
                  <linearGradient id="solvex-holo-fill" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#ecfeff" stopOpacity=".8" /><stop offset="45%" stopColor="#22d3ee" stopOpacity=".2" /><stop offset="100%" stopColor="#0e7490" stopOpacity=".45" /></linearGradient>
                </defs>
                <ellipse cx="62" cy="166" rx="31" ry="5" fill="#22d3ee" opacity=".18" />
                <path className="bodyline" fill="url(#solvex-holo-fill)" d="M49 22 Q49 7 62 7 Q76 7 76 23 Q75 39 62 41 Q49 38 49 22Z" />
                <path className="detail" d="M53 26 Q62 31 72 26 M55 18 Q62 14 70 18" />
                <path className="bodyline" d="M49 46 Q62 40 75 46 L84 91 Q77 100 72 98 L69 76 L68 117 L54 117 L54 76 L51 98 Q44 100 40 91Z" />
                <path className="detail" d="M62 47 L62 112 M49 63 L75 63 M54 83 L70 83 M57 94 L67 94" />
                <path className="bodyline" d="M48 49 Q37 52 34 70 L27 93 Q25 100 31 102 Q37 102 40 94 L49 75" />
                <g className="arm-right">
                  <path className="bodyline" d="M75 49 Q87 50 91 67 L100 84 Q105 91 100 96 Q94 99 90 91 L77 75" />
                  <circle cx="101" cy="96" r="4" fill="#cffafe" />
                  <circle className="touch-ripple" cx="101" cy="96" r="9" fill="none" stroke="#67e8f9" strokeWidth="1.5" opacity="0" />
                </g>
                <g className="leg-left"><path className="bodyline" d="M55 113 L53 143 L48 160 Q47 166 53 167 L63 167 L64 161 L61 143 L65 117Z" /></g>
                <g className="leg-right"><path className="bodyline" d="M65 117 L70 143 L73 160 Q73 166 68 167 L59 167 L58 161 L61 143 L55 113Z" /></g>
                <path className="scan" d="M39 47 H85 M33 70 H92 M43 108 H82 M49 137 H76" />
              </svg>
            </div>
            <div style={{ position: 'absolute', bottom: 10, left: 14, right: 14, display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#67e8f9', letterSpacing: '.12em' }}>
              <span>HOLOGRAPHIC INTERFACE</span><span>{TOUR.find((step) => step.section === currentSection)?.label || 'LIVE PAGE'}</span>
            </div>
          </div>

          <div className="solvex-guide-caption" aria-live="polite">{caption}</div>

          <div className="solvex-guide-actions">
            {!isTouring ? (
              <button type="button" onClick={startTour}><Play size={13} /> Start walkthrough</button>
            ) : (
              <>
                <button type="button" onClick={() => { if (isPaused) { window.speechSynthesis?.resume(); setIsPaused(false); } else { window.speechSynthesis?.pause(); setIsPaused(true); } }}>
                  {isPaused ? <Play size={13} /> : <Pause size={13} />}{isPaused ? 'Resume' : 'Pause'}
                </button>
                <button type="button" onClick={() => { setIsPaused(false); setActiveStep(0); }}><RotateCcw size={13} /> Replay</button>
                <button type="button" onClick={skipStep}><SkipForward size={13} /> Skip</button>
              </>
            )}
            <button type="button" onClick={() => { setVoiceEnabled((value) => !value); if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }}><Volume2 size={13} /> Voice {voiceEnabled ? 'on' : 'off'}</button>
            <button type="button" onClick={() => { stopTour(); setIsOpen(false); }}>Exit</button>
          </div>

          <div className="solvex-guide-actions" style={{ paddingTop: 0 }}>
            {TOUR.map((step) => (
              <button key={step.section} type="button" onClick={() => navigateTo(step.section)} style={{ borderColor: currentSection === step.section ? 'rgba(103,232,249,.7)' : undefined, color: currentSection === step.section ? '#a5f3fc' : undefined }}>{step.label}</button>
            ))}
          </div>

          {messages.length > 0 && (
            <div className="solvex-guide-chat" aria-live="polite">
              {messages.slice(-6).map((message, index) => (
                <div key={`${message.role}-${index}-${message.text.slice(0, 12)}`} className={`solvex-guide-message ${message.role}`}>{message.text}</div>
              ))}
            </div>
          )}

          <form className="solvex-guide-form" onSubmit={submitQuestion}>
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask me about SOLVEX..." aria-label="Ask the SOLVEX guide a question" />
            <button type="button" className="solvex-guide-send" onClick={startListening} aria-label="Ask by voice" title="Voice input"><Mic size={16} /></button>
            <button type="submit" className="solvex-guide-send" disabled={!draft.trim() || isThinking} aria-label="Send question" title="Send"><Send size={16} /></button>
          </form>
          <div style={{ padding: '0 15px 12px', color: isListening ? '#67e8f9' : '#64748b', fontSize: 10 }}>
            {isThinking ? 'Preparing an answer…' : isListening ? 'Listening… speak your question, then send it.' : 'Voice input depends on browser support and microphone permission. This guide cannot execute SOLVEX operations.'}
          </div>
        </section>
      )}
    </div>
  );
}
