import { FormEvent, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MessageCircle, Pause, Play, RotateCcw, Send, Volume2, VolumeX, X } from 'lucide-react';

const TOUR = [
  { id: 'home', label: 'WELCOME', line: 'Hi, welcome. I’m Daisy, and I’ll be your guide through SOLVEX. We can take a look around together.', pose: 'present' },
  { id: 'singularity', label: 'THE BIG PICTURE', line: 'At its heart, SOLVEX starts with a real business problem and works toward a solution that can be tested and verified.', pose: 'walk' },
  { id: 'about', label: 'WHAT IS SOLVEX', line: 'Rather than asking you to squeeze a problem into existing software, we start with what you actually need. Then we work through the constraints together.', pose: 'touch' },
  { id: 'philosophy', label: 'GOVERNING PRINCIPLES', line: 'One important distinction: having a capability doesn’t automatically mean it’s authorized to run. And a claim isn’t the same thing as proof.', pose: 'present' },
  { id: 'technology', label: 'THE ENGINE', line: 'The process begins with your problem, moves through the paradox engine and solution development, and then into independent verification. Software only moves forward when the required checks and approvals are in place.', pose: 'touch' },
  { id: 'capabilities', label: 'CAPABILITIES', line: 'Here’s what the system is built to do. I’ll distinguish designed capabilities from results that have actually been verified.', pose: 'present' },
  { id: 'marketplace', label: 'THE MARKETPLACE', line: 'You’ll notice the marketplace is empty right now. That’s intentional. A solution only belongs here after it has passed the required testing, verification, and release approval. No guesswork—proof before purchase.', pose: 'touch' },
  { id: 'contact', label: 'NEXT STEPS', line: 'If you have a business problem or want to talk about working together, the contact section is a good place to start. Thanks for spending a little time with me.', pose: 'present' },
];

function answerFromSite(question: string) {
  const q = question.toLowerCase();
  if (/market|product|buy|purchase/.test(q)) return 'The marketplace is intentionally empty. Only solutions that pass testing, verification, and release approval will be listed.';
  if (/proof|verify|evidence|receipt|test/.test(q)) return 'A proposed solution is not automatically proof. Evidence must be independently evaluated. This guide cannot create receipts or claim a completed run.';
  if (/submit|problem|intake/.test(q)) return 'Use the Submit a Business Problem link on this page to open the protected SOLVEX terminal. This guide cannot submit or execute work.';
  if (/daisy/.test(q)) return 'I’m Daisy, your guide on the SOLVEX site. The separate Daisy Haminja operating-system project isn’t connected to this walkthrough.';
  return 'The short version is: SOLVEX starts with the problem, develops a solution, and has that solution independently checked. Any software generated from it still needs its own testing and authorization.';
}

function capsule(radius: number, length: number, material: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 6, 12), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeHumanoid(scene: THREE.Scene) {
  const cyan = new THREE.MeshPhysicalMaterial({ color: 0xf0d8c8, emissive: 0x087b91, emissiveIntensity: .45, metalness: .08, roughness: .34, transmission: .08, thickness: .45, transparent: true, opacity: .84, clearcoat: .35 });
  const bright = new THREE.MeshStandardMaterial({ color: 0xf8e9e1, emissive: 0x35b9c9, emissiveIntensity: .75, metalness: .05, roughness: .28, transparent: true, opacity: .92 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x26364a, emissive: 0x075b70, emissiveIntensity: .35, metalness: .28, roughness: .34, transparent: true, opacity: .82 });
  const human = new THREE.Group();
  human.position.set(.95, 0, 0);
  scene.add(human);

  const torso = capsule(.29, .58, cyan); torso.position.set(0, 1.27, 0); torso.scale.set(1.05, 1.12, .7); human.add(torso);
  const pelvis = capsule(.22, .18, dark); pelvis.position.set(0, .83, 0); pelvis.scale.set(1.2, .85, .8); human.add(pelvis);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.075, .09, .18, 16), bright); neck.position.y = 1.72; human.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.205, 32, 24), cyan); head.position.set(0, 1.99, 0); head.scale.set(.83, 1.12, .85); head.castShadow = true; human.add(head);
  const face = new THREE.Group(); face.position.set(0, 1.99, .17); human.add(face);
  const eyeGeo = new THREE.SphereGeometry(.018, 12, 8);
  for (const x of [-.072, .072]) { const eye = new THREE.Mesh(eyeGeo, bright); eye.position.set(x, .015, 0); face.add(eye); }
  const visor = new THREE.Mesh(new THREE.BoxGeometry(.23, .012, .018), bright); visor.position.set(0, -.035, .16); face.add(visor);

  const shoulderGeo = new THREE.SphereGeometry(.115, 18, 14);
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Mesh(shoulderGeo, cyan); shoulder.position.set(side * .34, 1.57, 0); human.add(shoulder);
    const arm = new THREE.Group(); arm.position.set(side * .36, 1.53, 0); human.add(arm);
    const upper = capsule(.085, .36, cyan); upper.position.y = -.25; arm.add(upper);
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(.075, 16, 12), bright); elbow.position.y = -.49; arm.add(elbow);
    const fore = capsule(.065, .34, cyan); fore.position.y = -.72; fore.rotation.z = -.05; arm.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(.075, 16, 12), bright); hand.position.set(0, -.96, .015); arm.add(hand);
    for (let f = 0; f < 3; f++) { const finger = capsule(.018, .07, cyan); finger.position.set((f - 1) * .035, -1.04, .02); arm.add(finger); }
    arms.push(arm);
  }

  const legs: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(side * .14, .82, 0); human.add(hip);
    const thigh = capsule(.115, .48, cyan); thigh.position.y = -.34; hip.add(thigh);
    const knee = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 12), bright); knee.position.y = -.64; hip.add(knee);
    const shin = capsule(.085, .47, cyan); shin.position.y = -.96; hip.add(shin);
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .19, 4, 10), dark); foot.rotation.x = Math.PI / 2; foot.position.set(0, -1.25, .08); hip.add(foot);
    legs.push(hip);
  }

  const spine = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .85, 8), bright); spine.position.set(0, 1.25, -.22); human.add(spine);
  const floorRing = new THREE.Mesh(new THREE.RingGeometry(.34, .52, 64), new THREE.MeshBasicMaterial({ color: 0x39e7ff, transparent: true, opacity: .52, side: THREE.DoubleSide })); floorRing.rotation.x = -Math.PI / 2; floorRing.position.y = .015; human.add(floorRing);
  const floorGlow = new THREE.Mesh(new THREE.CircleGeometry(.56, 48), new THREE.MeshBasicMaterial({ color: 0x08b8e0, transparent: true, opacity: .09, side: THREE.DoubleSide })); floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.y = .008; human.add(floorGlow);

  const panel = new THREE.Group(); panel.position.set(1.15, 1.55, -.1); panel.rotation.y = -.22; human.add(panel);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(.9, .68), new THREE.MeshPhysicalMaterial({ color: 0x58eaff, emissive: 0x087eaa, emissiveIntensity: .38, transparent: true, opacity: .13, roughness: .15, metalness: .2, side: THREE.DoubleSide })); panel.add(glass);
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(.9, .68)), new THREE.LineBasicMaterial({ color: 0x8ff5ff, transparent: true, opacity: .72 })); panel.add(frame);
  for (let i = 0; i < 3; i++) { const line = new THREE.Mesh(new THREE.PlaneGeometry(.62 - i * .08, .008), bright); line.position.set(-.02, .16 - i * .15, .012); panel.add(line); }
  const ripple = new THREE.Mesh(new THREE.RingGeometry(.04, .055, 48), new THREE.MeshBasicMaterial({ color: 0xc7fbff, transparent: true, opacity: 0, side: THREE.DoubleSide })); ripple.position.set(.36, .05, .025); panel.add(ripple);

  return { human, arms, legs, panel, ripple, cyan, bright, floorRing };
}

export function SolvexHolographicGuide() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rigRef = useRef<ReturnType<typeof makeHumanoid> | null>(null);
  const [isOpen, setIsOpen] = useState(true);
  const [tour, setTour] = useState(false);
  const [paused, setPaused] = useState(false);
  const [step, setStep] = useState(0);
  const [voice, setVoice] = useState(true);
  const [chat, setChat] = useState(false);
  const [question, setQuestion] = useState('');
  const [caption, setCaption] = useState('Hi, I’m Daisy. I can show you around, or you can ask me anything about what you’re seeing.');
  const manualScroll = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, .1, 100);
    camera.position.set(.45, 1.42, 5.3);
    camera.lookAt(.45, 1.05, 0);
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    scene.add(new THREE.HemisphereLight(0xc9faff, 0x031a2b, 1.5));
    const key = new THREE.DirectionalLight(0xb9faff, 2.2); key.position.set(-3, 5, 5); scene.add(key);
    const rim = new THREE.PointLight(0x00cfff, 32, 9); rim.position.set(2, 2.5, -1); scene.add(rim);
    const fill = new THREE.PointLight(0x168bff, 16, 8); fill.position.set(-3, 1, 2); scene.add(fill);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: 0x020b14, transparent: true, opacity: .02 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.01; scene.add(floor);
    // Procedural hologram remains as a resilient fallback while the textured character loads.
    const rig = makeHumanoid(scene); rigRef.current = rig;
    const gltfLoader = new GLTFLoader();
    let disposed = false;
    let loadedHuman: THREE.Group | null = null;
    let mixer: THREE.AnimationMixer | null = null;
    let idleAction: THREE.AnimationAction | null = null;
    let walkAction: THREE.AnimationAction | null = null;
    let activeAction: THREE.AnimationAction | null = null;
    const hologramMaterials: THREE.Material[] = [];
    let rightArmBone: THREE.Bone | null = null;
    let headBone: THREE.Bone | null = null;
    let rightArmBase = new THREE.Euler();
    let headBase = new THREE.Euler();
    gltfLoader.load(
      '/models/solvex-guide.glb',
      (gltf) => {
        if (disposed) return;
        loadedHuman = gltf.scene;
        const bounds = new THREE.Box3().setFromObject(loadedHuman);
        const height = Math.max(.01, bounds.max.y - bounds.min.y);
        loadedHuman.scale.setScalar(1.78 / height);
        const scaledBounds = new THREE.Box3().setFromObject(loadedHuman);
        loadedHuman.position.set(.95, -scaledBounds.min.y, 0);
        loadedHuman.rotation.y = 0;
        loadedHuman.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          object.castShadow = true;
          object.receiveShadow = true;
          const applyHologram = (source: THREE.Material) => {
            const material = source.clone() as THREE.MeshStandardMaterial;
            if ('emissive' in material) {
              material.emissive = new THREE.Color(0x0b7180);
              material.emissiveIntensity = .16;
            }
            // Keep original skin, hair and fabric colors. Holographic light is an additive edge treatment.
            material.transparent = true;
            material.opacity = .84;
            material.depthWrite = false;
            material.onBeforeCompile = (shader) => {
              shader.uniforms.daisyTime = { value: 0 };
              material.userData.daisyTimeUniform = shader.uniforms.daisyTime;
              const hologramFragment = [
                'float daisyFresnel = pow(1.0 - max(dot(normalize(normal), normalize(-vViewPosition)), 0.0), 2.35);',
                'float daisyScan = 0.5 + 0.5 * sin((gl_FragCoord.y + daisyTime * 18.0) * 0.72);',
                'outgoingLight += vec3(0.012, 0.105, 0.135) * daisyFresnel;',
                'outgoingLight += vec3(0.0, 0.008, 0.012) * daisyScan;',
                '#include <output_fragment>'
              ].join('\n');
              shader.fragmentShader = shader.fragmentShader.replace('#include <output_fragment>', hologramFragment);
            };
            material.customProgramCacheKey = () => 'daisy-hologram-v2';
            hologramMaterials.push(material);
            return material;
          };
          object.material = Array.isArray(object.material)
            ? object.material.map(applyHologram)
            : applyHologram(object.material);
        });
        loadedHuman.traverse((object) => {
          if (!(object instanceof THREE.Bone)) return;
          const normalizedName = object.name.replace(/[^a-z0-9]/gi, '').toLowerCase();
          if (!rightArmBone && /rightarm|armright|upperarmr|mixamorigrightarm/.test(normalizedName)) {
            rightArmBone = object;
            rightArmBase = object.rotation.clone();
          }
          if (!headBone && /^(head|mixamorighead)$/.test(normalizedName)) {
            headBone = object;
            headBase = object.rotation.clone();
          }
        });
        scene.add(loadedHuman);
        // Keep only the floating glass panel and floor ring from the procedural fallback.
        rig.human.children.forEach((child) => {
          if (child !== rig.panel && child !== rig.floorRing) child.visible = false;
        });
        mixer = new THREE.AnimationMixer(loadedHuman);
        const idleClip = gltf.animations.find((clip) => /idle|stand/i.test(clip.name));
        const walkClip = gltf.animations.find((clip) => /walk/i.test(clip.name));
        if (idleClip) idleAction = mixer.clipAction(idleClip);
        if (walkClip) walkAction = mixer.clipAction(walkClip);
        activeAction = idleAction || walkAction;
        activeAction?.play();
      },
      undefined,
      () => {
        // Keep the built-in 3D figure visible if the external asset cannot be reached.
        if (loadedHuman) scene.remove(loadedHuman);
        loadedHuman = null;
      }
    );
    let pointerX = 0, pointerY = 0, scrollDepth = 0;
    const onPointerMove = (event: PointerEvent) => {
      pointerX = (event.clientX / Math.max(1, window.innerWidth) - .5) * 2;
      pointerY = (event.clientY / Math.max(1, window.innerHeight) - .5) * 2;
    };
    const onScroll = () => { scrollDepth = window.scrollY || 0; };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    const clock = new THREE.Clock();
    let frame = 0;
    const resize = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    const observer = new ResizeObserver(resize); observer.observe(canvas); resize();
    const animate = () => {
      frame = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const t = clock.elapsedTime;
      const walking = tour && !paused && TOUR[step]?.pose === 'walk';
      const touching = tour && !paused && TOUR[step]?.pose === 'touch';
      const talking = tour && !paused && TOUR[step]?.pose !== 'walk';
      const desiredAction = walking ? (walkAction || idleAction) : (idleAction || walkAction);
      if (desiredAction && desiredAction !== activeAction) {
        activeAction?.fadeOut(.22);
        desiredAction.reset().fadeIn(.22).play();
        activeAction = desiredAction;
      }
      mixer?.update(delta);
      hologramMaterials.forEach((material) => {
        const uniform = material.userData.daisyTimeUniform;
        if (uniform) uniform.value = t;
      });
      if (rightArmBone) {
        rightArmBone.rotation.z = rightArmBase.z + (touching ? -.62 : talking ? -.08 + .045 * Math.sin(t * 2.4) : .018 * Math.sin(t));
        rightArmBone.rotation.x = rightArmBase.x + (touching ? -.2 : .015 * Math.sin(t * .8));
      }
      if (headBone) {
        headBone.rotation.y = headBase.y + .055 * Math.sin(t * .48) + pointerX * .06;
        headBone.rotation.x = headBase.x + .025 * Math.sin(t * .7);
      }
      if (talking && (rig as typeof rig & { talkAction?: THREE.AnimationAction | null }).talkAction && activeAction !== (rig as typeof rig & { talkAction?: THREE.AnimationAction | null }).talkAction) {
        const speechAction = (rig as typeof rig & { talkAction?: THREE.AnimationAction | null }).talkAction!;
        activeAction?.fadeOut(.2); speechAction.reset().fadeIn(.2).play(); activeAction = speechAction;
      } else if (!talking && activeAction === (rig as typeof rig & { talkAction?: THREE.AnimationAction | null }).talkAction && idleAction) {
        activeAction?.fadeOut(.2); idleAction.reset().fadeIn(.2).play(); activeAction = idleAction;
      }
      rig.human.position.y = .025 * Math.sin(t * 2.1);
      rig.human.rotation.y = -.08 + .035 * Math.sin(t * .5);
      rig.human.position.x = .95 + (walking ? .08 * Math.sin(t * 3) : 0);
      if (loadedHuman) {
        loadedHuman.position.x = .95 + (walking ? .08 * Math.sin(t * 3) : 0);
        loadedHuman.rotation.y = -.08 + .035 * Math.sin(t * .5) + pointerX * .075;
        loadedHuman.position.y = .018 * Math.sin(t * 1.6);
        camera.position.x += ((.45 + pointerX * .13) - camera.position.x) * .035;
        camera.position.y += ((1.42 - pointerY * .075 - Math.min(scrollDepth, 8000) * .000012) - camera.position.y) * .025;
        camera.lookAt(.45 + pointerX * .035, 1.05 - pointerY * .025, 0);
      }
      rig.legs[0].rotation.x = walking ? Math.sin(t * 5) * .48 : .025 * Math.sin(t * 1.2);
      rig.legs[1].rotation.x = walking ? -Math.sin(t * 5) * .48 : -.025 * Math.sin(t * 1.2);
      rig.arms[0].rotation.z = walking ? -.22 + Math.sin(t * 5) * .2 : .05;
      rig.arms[1].rotation.z = touching ? 1.08 : walking ? .2 - Math.sin(t * 5) * .18 : -.04;
      rig.arms[1].rotation.x = touching ? -.3 : 0;
      rig.panel.position.x = touching ? 1.04 : 1.15;
      rig.ripple.scale.setScalar(touching ? 1 + ((t * .9) % 1.2) : .01);
      (rig.ripple.material as THREE.MeshBasicMaterial).opacity = touching ? Math.max(0, .8 - ((t * .9) % 1.2) / 1.2) : 0;
      rig.floorRing.scale.setScalar(1 + .035 * Math.sin(t * 2));
      renderer.render(scene, camera);
    };
    animate();
    return () => { disposed = true; window.removeEventListener('pointermove', onPointerMove); window.removeEventListener('scroll', onScroll); mixer?.stopAllAction(); cancelAnimationFrame(frame); observer.disconnect(); renderer.dispose(); scene.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); const m = o.material; if (Array.isArray(m)) m.forEach(v => v.dispose()); else m.dispose(); } }); rigRef.current = null; };
  }, [tour, paused, step]);

  const speak = (line: string) => {
    if (!voice || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis; synth.cancel();
    const utterance = new SpeechSynthesisUtterance(line);
    const voices = synth.getVoices();
    const preferred = /samantha|ava|jenny|aria|zira|sara|female|google.*(us|english)|microsoft.*(jenny|aria)/i;
    const english = voices.filter(v => /^en(-|_)/i.test(v.lang));
    utterance.voice = english.find(v => preferred.test(v.name)) || english.find(v => /natural|neural|enhanced/i.test(v.name)) || english[0] || null;
    utterance.rate = 0.96; utterance.pitch = 1.02; utterance.volume = 0.96;
    synth.speak(utterance);
  };
  const stop = () => { setTour(false); setPaused(false); if ('speechSynthesis' in window) window.speechSynthesis.cancel(); };
  const start = () => { setIsOpen(true); if (step >= TOUR.length - 1) setStep(0); setPaused(false); setTour(true); };

  useEffect(() => {
    if (!tour || paused) return;
    const item = TOUR[step];
    if (!item) { stop(); return; }
    setCaption(item.line);
    const target = document.getElementById(item.id);
    if (target) { manualScroll.current = true; target.scrollIntoView({ behavior: 'smooth', block: 'start' }); window.setTimeout(() => { manualScroll.current = false; }, 1600); }
    speak(item.line);
    const timer = window.setTimeout(() => { if (step >= TOUR.length - 1) stop(); else setStep(v => v + 1); }, Math.max(7200, item.line.length * 66));
    return () => { window.clearTimeout(timer); if ('speechSynthesis' in window) window.speechSynthesis.cancel(); };
  }, [tour, paused, step, voice]);

  useEffect(() => {
    const interrupt = (event: Event) => { const target = event.target as HTMLElement | null; if (!tour || manualScroll.current || target?.closest?.('[data-guide-ui]')) return; stop(); setCaption('Walkthrough paused. Explore freely, ask a question, or resume when you are ready.'); };
    window.addEventListener('wheel', interrupt, { passive: true }); window.addEventListener('touchstart', interrupt, { passive: true });
    return () => { window.removeEventListener('wheel', interrupt); window.removeEventListener('touchstart', interrupt); };
  }, [tour]);

  useEffect(() => () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }, []);
  const ask = (event: FormEvent) => { event.preventDefault(); const q = question.trim(); if (!q) return; stop(); const a = answerFromSite(q); setCaption(a); setQuestion(''); setChat(true); speak(a); };

  if (!isOpen) return <button className="fixed bottom-5 right-5 z-[80] rounded-full border border-cyan-300/60 bg-slate-950/90 px-5 py-3 text-xs font-semibold tracking-widest text-cyan-100 shadow-[0_0_28px_#22d3ee44]" onClick={() => setIsOpen(true)}>✧ MEET DAISY</button>;

  return <div className="fixed inset-0 z-[65] pointer-events-none" data-guide-ui>
    <style>{`
      .solvex-3d-stage{position:absolute;right:clamp(0px,5vw,76px);top:7vh;width:clamp(260px,39vw,520px);height:82vh;pointer-events:none;filter:drop-shadow(0 0 28px #22d3ee40) drop-shadow(0 0 7px #b7f7ff22);animation:solvex-3d-arrive 1.7s cubic-bezier(.2,.8,.2,1) both}
      .solvex-3d-stage canvas{width:100%;height:100%;display:block}
      .solvex-3d-caption{position:absolute;left:clamp(12px,4vw,62px);bottom:clamp(12px,4vh,42px);width:min(520px,calc(100vw - 24px));pointer-events:auto;padding:15px 18px;border-left:2px solid #67e8f9;background:linear-gradient(90deg,#020c16ed,#020c1680,transparent);backdrop-filter:blur(6px);color:#e8fbff}
      .solvex-3d-kicker{font:10px ui-monospace,monospace;letter-spacing:.2em;color:#67e8f9}.solvex-3d-line{font-size:clamp(12px,1.25vw,16px);line-height:1.6;margin-top:7px}
      .solvex-3d-actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:11px}.solvex-3d-actions button{pointer-events:auto;border:1px solid #67e8f966;background:#03101de8;color:#dffcff;border-radius:999px;padding:8px 11px;font-size:10px;cursor:pointer}.solvex-3d-actions button:hover{border-color:#a5f3fc;box-shadow:0 0 14px #22d3ee44}
      .solvex-3d-chat{display:flex;gap:7px;margin-top:9px}.solvex-3d-chat input{min-width:0;flex:1;background:#020617ed;border:1px solid #67e8f966;border-radius:8px;padding:9px;color:white;font-size:12px}
      @keyframes solvex-3d-arrive{from{opacity:0;transform:translateX(90px) scale(.9)}to{opacity:1;transform:translateX(0) scale(1)}}
      @media(max-width:700px){.solvex-3d-stage{right:-42px;top:3vh;width:clamp(235px,76vw,330px);height:58vh;opacity:.96}.solvex-3d-caption{left:9px;bottom:9px;width:calc(100vw - 18px);padding:11px 12px;background:#020c16ed}.solvex-3d-line{font-size:12px;max-width:45ch}}
      @media(prefers-reduced-motion:reduce){.solvex-3d-stage{animation:none}}
    `}</style>
    <div className="solvex-3d-stage" aria-label="Daisy, the interactive three-dimensional female SOLVEX holographic guide"><canvas ref={canvasRef}/></div>
    <section className="solvex-3d-caption" aria-label="SOLVEX holographic guide" aria-live="polite">
      <div className="solvex-3d-kicker">SOLVEX // {tour ? TOUR[step]?.label : 'INFINITE SPACE SOLUTION ENGINE'}</div>
      <div className="solvex-3d-line">{caption}</div>
      <div style={{fontSize:9,opacity:.55,marginTop:5}}>DAISY · LIVE HOLOGRAPHIC PRESENCE</div>
      <div className="solvex-3d-actions">
        {!tour ? <button onClick={start}><Play size={12} style={{display:'inline'}}/> {step ? 'RESUME WALKTHROUGH' : 'BEGIN WALKTHROUGH'}</button> : <>
          <button onClick={() => { setPaused(v => !v); if ('speechSynthesis' in window) paused ? window.speechSynthesis.resume() : window.speechSynthesis.pause(); }}>{paused ? <Play size={12} style={{display:'inline'}}/> : <Pause size={12} style={{display:'inline'}}/>} {paused ? 'RESUME' : 'PAUSE'}</button>
          <button onClick={() => { setStep(0); setPaused(false); }}><RotateCcw size={12} style={{display:'inline'}}/> RESTART</button>
        </>}
        <button onClick={() => { setVoice(v => !v); if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }}>{voice ? <Volume2 size={12} style={{display:'inline'}}/> : <VolumeX size={12} style={{display:'inline'}}/>} VOICE</button>
        <button onClick={() => { stop(); setChat(v => !v); }}><MessageCircle size={12} style={{display:'inline'}}/> ASK</button>
        <button aria-label="Close guide" onClick={() => { stop(); setIsOpen(false); }}><X size={13} style={{display:'inline'}}/></button>
      </div>
      {chat && <form className="solvex-3d-chat" onSubmit={ask}><input value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask me about SOLVEX…" aria-label="Ask the guide"/><button type="submit" aria-label="Send question"><Send size={14}/></button></form>}
    </section>
  </div>;
}
