import { FormEvent, useEffect, useRef, useState } from 'react';
import { MessageCircle, Pause, Play, RotateCcw, Send, Volume2, VolumeX, X } from 'lucide-react';

const STEPS = [
  { id: 'home', title: 'WELCOME', line: 'Welcome to SOLVEX — the Infinite Space Solution Engine. Let me show you how this experience works.', pose: 'present' },
  { id: 'singularity', title: 'THE BIG PICTURE', line: 'SOLVEX is designed to turn difficult business problems into structured, verifiable solutions.', pose: 'walk' },
  { id: 'about', title: 'WHAT IS SOLVEX', line: 'We begin with the problem itself, not a predefined application. The solution is shaped around the real need and its constraints.', pose: 'touch' },
  { id: 'philosophy', title: 'GOVERNING PRINCIPLES', line: 'Capability is not authority. Authority is not authorization. Authorization is not execution. Information is not proof.', pose: 'present' },
  { id: 'technology', title: 'THE ENGINE', line: 'Problem intake, paradox processing, solution development, variable separation, independent verification, verdict, and only then authorized software generation.', pose: 'touch' },
  { id: 'capabilities', title: 'CAPABILITIES', line: 'These are capabilities SOLVEX is designed to provide, not claims that a customer result has already been verified.', pose: 'present' },
  { id: 'marketplace', title: 'THE MARKETPLACE', line: 'The marketplace is intentionally empty. Only solutions that qualify through testing, verification, and release approval will appear here. Proof before purchase.', pose: 'touch' },
  { id: 'contact', title: 'NEXT STEPS', line: 'If you have a business problem or partnership question, the contact section is the place to begin. Thank you for exploring SOLVEX.', pose: 'present' },
];

const STYLE = [
'.holo{position:fixed;inset:0;z-index:45;pointer-events:none;color:#e8fbff;font-family:inherit}',
'.holo-person{position:absolute;right:clamp(12px,8vw,125px);top:48%;width:clamp(145px,20vw,255px);height:clamp(320px,58vh,550px);transform:translateY(-47%);filter:drop-shadow(0 0 24px #22d3ee88);animation:arrival 1.8s ease both}',
'.holo-human{position:absolute;inset:0;animation:float 4s ease-in-out infinite}',
'.holo-head{position:absolute;z-index:5;left:37%;top:3%;width:27%;height:18%;border-radius:48%;background:radial-gradient(ellipse at 38% 25%,#efffffdd,#69ebff77 30%,#0e749033 70%);border:1px solid #cfffff;box-shadow:inset 0 0 18px #fff6,0 0 22px #22d3eeaa}',
'.holo-head:after{content:"";position:absolute;left:20%;right:20%;top:44%;height:2px;background:#dffcff;box-shadow:0 0 9px #67e8f9}',
'.holo-neck{position:absolute;left:46%;top:18%;width:9%;height:8%;background:linear-gradient(90deg,transparent,#cfffff99,transparent)}',
'.holo-torso{position:absolute;z-index:3;left:26%;top:23%;width:48%;height:34%;clip-path:polygon(22% 0,78% 0,100% 18%,84% 100%,16% 100%,0 18%);background:linear-gradient(100deg,#082f4944,#cfffff88 34%,#22d3ee44 58%,#082f4988);border:1px solid #a5f3fcaa;box-shadow:inset 0 0 28px #a5f3fc55}',
'.holo-torso:after{content:"";position:absolute;inset:12% 20%;border-left:1px solid #e0ffffaa;border-right:1px solid #22d3ee88;background:repeating-linear-gradient(0deg,transparent 0 15px,#a5f3fc22 16px 17px)}',
'.holo-arm{position:absolute;z-index:2;top:25%;width:13%;height:38%;border-radius:45%;transform-origin:50% 8%;background:linear-gradient(90deg,#082f4944,#cfffff99 45%,#22d3ee44);border:1px solid #a5f3fc99}',
'.holo-arm.left{left:17%;transform:rotate(9deg)}.holo-arm.right{right:17%;transform:rotate(-9deg)}',
'.holo-leg{position:absolute;z-index:1;top:54%;width:19%;height:39%;border-radius:24% 24% 35% 35%;transform-origin:50% 7%;background:linear-gradient(90deg,#082f4944,#cfffff88 43%,#22d3ee44);border:1px solid #a5f3fc88}',
'.holo-leg.left{left:30%}.holo-leg.right{right:30%}.holo-foot{position:absolute;bottom:1%;width:23%;height:5%;border-radius:70% 25%;background:linear-gradient(90deg,#22d3ee33,#dfffffff,#22d3ee33)}.holo-foot.left{left:25%}.holo-foot.right{right:25%}',
'.holo-scan{position:absolute;inset:2% 5%;opacity:.22;background:repeating-linear-gradient(0deg,transparent 0 7px,#cffafe66 8px,transparent 9px);mask-image:linear-gradient(transparent,#000 15%,#000 85%,transparent)}',
'.holo-panel{position:absolute;right:-22%;top:32%;width:42%;height:24%;border:1px solid #67e8f966;background:linear-gradient(135deg,#0891b822,#02061722);transform:perspective(600px) rotateY(-12deg);box-shadow:0 0 24px #22d3ee22}',
'.holo-panel:before,.holo-panel:after{content:"";position:absolute;left:12%;right:12%;height:1px;background:linear-gradient(90deg,transparent,#67e8f9,transparent)}.holo-panel:before{top:28%}.holo-panel:after{top:56%}',
'.holo-ripple{position:absolute;right:-2%;top:42%;width:34px;height:34px;border:1px solid #a5f3fc;border-radius:50%;opacity:0;box-shadow:0 0 16px #22d3ee}',
'.holo-person.touching .holo-arm.right{transform:rotate(-48deg);transition:transform .5s}.holo-person.touching .holo-ripple{animation:ripple 1.3s ease-out infinite}',
'.holo-person.walking .holo-leg.left{animation:step .52s ease-in-out infinite alternate}.holo-person.walking .holo-leg.right{animation:step .52s ease-in-out infinite alternate-reverse}',
'.holo-caption{position:absolute;left:clamp(12px,5vw,70px);bottom:clamp(14px,5vh,55px);width:min(510px,calc(100vw - 30px));pointer-events:auto;padding:15px 18px;border-left:2px solid #67e8f9;background:linear-gradient(90deg,#020c16ed,#020c1666,transparent);backdrop-filter:blur(5px)}',
'.holo-kicker{font:10px ui-monospace,monospace;letter-spacing:.2em;color:#67e8f9}.holo-line{font-size:clamp(12px,1.3vw,16px);line-height:1.6;margin-top:7px}',
'.holo-actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:11px}.holo-actions button,.holo-reopen{pointer-events:auto;border:1px solid #67e8f966;background:#03101dcc;color:#dffcff;border-radius:999px;padding:8px 11px;font-size:10px;cursor:pointer}.holo-actions button:hover,.holo-reopen:hover{border-color:#a5f3fc;box-shadow:0 0 14px #22d3ee44}',
'.holo-chat{display:flex;gap:7px;margin-top:9px}.holo-chat input{min-width:0;flex:1;background:#020617dd;border:1px solid #67e8f966;border-radius:8px;padding:9px;color:white;font-size:12px}',
'.holo-reopen{position:fixed;z-index:46;right:18px;bottom:18px}',
'@keyframes arrival{from{opacity:0;transform:translate(70px,-43%) scale(.9)}to{opacity:1;transform:translate(0,-47%) scale(1)}}@keyframes float{0%,100%{translate:0 2px}50%{translate:0 -7px}}@keyframes step{from{transform:rotate(-17deg)}to{transform:rotate(17deg)}}@keyframes ripple{0%{transform:scale(.3);opacity:.9}100%{transform:scale(2.8);opacity:0}}',
'@media(max-width:700px){.holo-person{right:0;top:35%;width:clamp(120px,36vw,170px);height:clamp(260px,42vh,350px);opacity:.84}.holo-panel{right:-8%;width:34%}.holo-caption{left:10px;bottom:10px;width:calc(100vw - 20px);padding:11px 12px;background:#020c16e8}.holo-line{font-size:12px;max-width:42ch}}',
'@media(prefers-reduced-motion:reduce){.holo-person,.holo-human,.holo-person *{animation:none!important;transition:none!important}}'
].join('\n');

function answer(q: string) {
  const s = q.toLowerCase();
  if (/market|product|buy|purchase/.test(s)) return 'The marketplace is intentionally empty. Only solutions that pass testing, verification, and release approval will be listed.';
  if (/proof|verify|evidence|receipt|test/.test(s)) return 'A proposed solution is not automatically proof. Evidence must be independently evaluated. This guide cannot create receipts or claim a completed run.';
  if (/submit|problem|intake/.test(s)) return 'Use the Submit a Business Problem link on this page to open the protected SOLVEX terminal. This guide cannot submit or execute work.';
  if (/daisy/.test(s)) return 'This is the website presentation guide. Daisy Haminja is separate and is not connected to this guide yet.';
  return 'SOLVEX starts with the business problem, develops a solution, separates variables, and submits it for independent verification. Generated software requires separate testing and authorization.';
}

export function SolvexHolographicGuide() {
  const [open, setOpen] = useState(true), [tour, setTour] = useState(false), [paused, setPaused] = useState(false);
  const [step, setStep] = useState(0), [voice, setVoice] = useState(true), [chat, setChat] = useState(false);
  const [question, setQuestion] = useState(''), [reply, setReply] = useState('I am your SOLVEX guide. I can walk you through this environment or answer a question.');
  const manual = useRef(false);
  const speak = (line: string) => { if (!voice || !('speechSynthesis' in window)) return; window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(line); u.rate = .96; u.pitch = .94; window.speechSynthesis.speak(u); };
  const stop = () => { setTour(false); setPaused(false); if ('speechSynthesis' in window) window.speechSynthesis.cancel(); };
  const begin = () => { setOpen(true); setStep(0); setPaused(false); setTour(true); };

  useEffect(() => {
    if (!tour || paused) return;
    const item = STEPS[step];
    if (!item) { stop(); return; }
    setReply(item.line);
    const target = document.getElementById(item.id);
    if (target) { manual.current = true; target.scrollIntoView({ behavior: 'smooth', block: 'start' }); window.setTimeout(() => { manual.current = false; }, 1600); }
    speak(item.line);
    const timer = window.setTimeout(() => { if (step >= STEPS.length - 1) stop(); else setStep(v => v + 1); }, Math.max(6500, item.line.length * 58));
    return () => { window.clearTimeout(timer); if ('speechSynthesis' in window) window.speechSynthesis.cancel(); };
  }, [tour, paused, step, voice]);

  useEffect(() => {
    const interrupt = () => { if (!tour || manual.current) return; stop(); setReply('Walkthrough paused. Explore freely, ask a question, or resume when ready.'); };
    window.addEventListener('wheel', interrupt, { passive: true }); window.addEventListener('touchstart', interrupt, { passive: true });
    return () => { window.removeEventListener('wheel', interrupt); window.removeEventListener('touchstart', interrupt); };
  }, [tour]);
  useEffect(() => () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }, []);
  const ask = (e: FormEvent) => { e.preventDefault(); if (!question.trim()) return; stop(); const a = answer(question); setReply(a); setQuestion(''); setChat(true); speak(a); };

  if (!open) return <button className="holo-reopen" onClick={() => setOpen(true)}>✧ MEET YOUR GUIDE</button>;
  const current = STEPS[step];
  return <div className="holo" data-guide-ui>
    <style>{STYLE}</style>
    <div className={'holo-person ' + (tour && !paused ? (current?.pose === 'touch' ? 'touching' : current?.pose === 'walk' ? 'walking' : '') : '')} aria-hidden="true">
      <div className="holo-panel"/><div className="holo-human">
        <div className="holo-head"/><div className="holo-neck"/><div className="holo-torso"/>
        <div className="holo-arm left"/><div className="holo-arm right"/>
        <div className="holo-leg left"/><div className="holo-leg right"/>
        <div className="holo-foot left"/><div className="holo-foot right"/>
        <div className="holo-scan"/><div className="holo-ripple"/>
      </div>
    </div>
    <section className="holo-caption" aria-label="SOLVEX holographic guide" aria-live="polite">
      <div className="holo-kicker">SOLVEX // {tour ? current?.title : 'INFINITE SPACE SOLUTION ENGINE'}</div>
      <div className="holo-line">{reply}</div>
      <div className="holo-actions">
        {!tour ? <button onClick={begin}><Play size={12} style={{display:'inline'}}/> {step ? 'RESUME WALKTHROUGH' : 'BEGIN WALKTHROUGH'}</button> : <>
          <button onClick={() => { setPaused(v => !v); if ('speechSynthesis' in window) paused ? window.speechSynthesis.resume() : window.speechSynthesis.pause(); }}>{paused ? <Play size={12} style={{display:'inline'}}/> : <Pause size={12} style={{display:'inline'}}/>} {paused ? 'RESUME' : 'PAUSE'}</button>
          <button onClick={() => { setStep(0); setPaused(false); }}><RotateCcw size={12} style={{display:'inline'}}/> RESTART</button>
        </>}
        <button onClick={() => { setVoice(v => !v); if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }}>{voice ? <Volume2 size={12} style={{display:'inline'}}/> : <VolumeX size={12} style={{display:'inline'}}/>} VOICE</button>
        <button onClick={() => { stop(); setChat(v => !v); }}><MessageCircle size={12} style={{display:'inline'}}/> ASK</button>
        <button aria-label="Close guide" onClick={() => { stop(); setOpen(false); }}><X size={13} style={{display:'inline'}}/></button>
      </div>
      {chat && <form className="holo-chat" onSubmit={ask}><input value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask me about SOLVEX…" aria-label="Ask the guide"/><button type="submit" aria-label="Send question"><Send size={14}/></button></form>}
    </section>
  </div>;
}
