import * as THREE from 'three';
import type { HologramGesture, WalkthroughSectionId } from './daisyAdapter';
import welcomeImgUrl from '../assets/images/daisy_avatar_welcome_1797262046733.jpg';
import pointImgUrl from '../assets/images/daisy_avatar_point_1797262071271.jpg';
import touchImgUrl from '../assets/images/daisy_avatar_touch_1797262072733.jpg';
import walkImgUrl from '../assets/images/daisy_avatar_walk_1797262075476.jpg';
import presentImgUrl from '../assets/images/daisy_avatar_present_1797262075768.jpg';
import listenImgUrl from '../assets/images/daisy_avatar_listen_1797262075387.jpg';
import pointLookImgUrl from '../assets/images/daisy_point_look_1797269435692.jpg';
import sidewaysPointImgUrl from '../assets/images/daisy_sideways_point_1797269434692.jpg';
import lookLeftImgUrl from '../assets/images/daisy_look_left_1797269460343.jpg';
import lookRightImgUrl from '../assets/images/daisy_look_side_1797269435072.jpg';

export type ExtendedHologramGesture = HologramGesture | 'touchScreen' | 'listen';

type PoseKey =
  | 'welcome'
  | 'point'
  | 'pointLook'
  | 'sidewaysPoint'
  | 'lookLeft'
  | 'lookRight'
  | 'touch'
  | 'walk'
  | 'present'
  | 'listen';

// Visually-verified exact lip seam (X, Y) & perspective lip width scale in WebGL UV space for all 10 896x1200 Daisy portraits
const POSE_MOUTH_GEOM: Record<PoseKey, [number, number, number]> = {
  welcome: [0.504, 0.845, 0.96],
  touch: [0.505, 0.845, 0.96],
  point: [0.504, 0.842, 0.94],
  pointLook: [0.457, 0.843, 0.62],
  sidewaysPoint: [0.452, 0.842, 0.52],
  lookLeft: [0.451, 0.851, 0.56],
  lookRight: [0.547, 0.848, 0.6],
  walk: [0.504, 0.844, 0.92],
  present: [0.504, 0.842, 0.92],
  listen: [0.505, 0.843, 0.92],
};

// Visually-verified exact left & right glowing violet pupil centers (lx, ly, rx, ry) per pose
const POSE_EYE_GEOM: Record<PoseKey, [number, number, number, number]> = {
  welcome: [0.479, 0.881, 0.531, 0.881],
  touch: [0.48, 0.881, 0.532, 0.881],
  point: [0.479, 0.88, 0.531, 0.88],
  pointLook: [0.442, 0.88, 0.484, 0.88],
  sidewaysPoint: [0.443, 0.879, 0.478, 0.879],
  lookLeft: [0.439, 0.886, 0.477, 0.885],
  lookRight: [0.52, 0.882, 0.558, 0.883],
  walk: [0.479, 0.88, 0.531, 0.88],
  present: [0.479, 0.88, 0.531, 0.88],
  listen: [0.48, 0.881, 0.532, 0.881],
};

// 1 = source portrait already shows natural photographic upper teeth (welcome/touch)
// 0 = source portrait has naturally closed lips
const POSE_IS_SMILE: Record<PoseKey, number> = {
  welcome: 1.0,
  touch: 1.0,
  point: 0.0,
  pointLook: 0.0,
  sidewaysPoint: 0.0,
  lookLeft: 0.0,
  lookRight: 0.0,
  walk: 0.0,
  present: 0.0,
  listen: 0.0,
};

// Subtle mood-adaptive hologram aura colors per SOLVEX section
const SECTION_MOOD_RGB: Record<WalkthroughSectionId, [number, number, number]> = {
  home: [0.22, 0.78, 0.96],
  singularity: [0.38, 0.48, 0.96],
  about: [0.18, 0.75, 0.96],
  philosophy: [0.5, 0.54, 0.98],
  technology: [0.12, 0.85, 0.94],
  capabilities: [0.18, 0.81, 0.94],
  marketplace: [0.72, 0.91, 1.0],
  nonprofits: [0.42, 0.82, 0.78],
  contact: [0.3, 0.76, 0.96],
};

export interface VocalFeatures {
  jawOpen: number;     // 0..1 low-mid vowel energy driving jaw & lower lip drop
  lipWidth: number;    // 0..1 mid-high consonant energy shaping mouth corners
  vocalEnergy: number; // 0..1 overall speech envelope driving head nods & circuitry
}

export interface PointTarget {
  screenU: number; // 0..1 viewport X of the DOM element Daisy is explaining
  screenV: number; // 0..1 viewport Y (0=bottom, 1=top) of the DOM element
  active: boolean; // true while Daisy is pointing at this live page element
}

export interface HologramSceneState {
  gesture: ExtendedHologramGesture;
  isSpeaking: boolean;
  isWalking: boolean;
  targetScreenX: number; // 0.18..0.84 normalized viewport X target
  targetDepthZ: number;  // 0..0.55 closeness to screen
  reducedMotion: boolean;
  pointerNdcX: number;
  pointerNdcY: number;
  moodSection?: WalkthroughSectionId;
  avatarScale?: number;  // 0.55..1.55 two-finger pinch scale
  visible?: boolean;     // true = materialized, false = dissolved into particles
  isListening?: boolean; // true while actively listening to visitor voice
  isIdle?: boolean;      // true when paused/finished for subtle lifelike idle habits
  facingRight?: boolean; // true when standing left and pointing right so laser never points behind her
  pointLookStyle?: 'headTurn' | 'sidewaysLook'; // head-only gaze turn vs sideways body turn while pointing
  presenceLookX?: number; // -1..1 partner look target from presence awareness
  presenceLookY?: number;
  presenceActive?: boolean;
  conversationExpression?: 'idle' | 'presence' | 'attention' | 'listening' | 'thinking' | 'speaking' | 'handoff';
}

export interface HologramSceneCallbacks {
  onContextLost?: () => void;
  onContextRestored?: () => void;
  onScreenTouch?: () => void;
}

export function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { alpha: true }) ||
      canvas.getContext('webgl', { alpha: true });
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function detectSoftwareGL(
  gl: WebGLRenderingContext | WebGL2RenderingContext
): boolean {
  try {
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererName = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
  } catch {
    return false;
  }
}

function resolvePoseKey(
  gesture: ExtendedHologramGesture,
  isWalking: boolean
): PoseKey {
  if (isWalking || gesture === 'walk') return 'walk';
  if (gesture === 'touchScreen' || gesture === 'touchPanel') return 'touch';
  if (gesture === 'pointLeft') return 'point';
  if (gesture === 'present') return 'present';
  if (gesture === 'listen' || gesture === 'converse') return 'listen';
  return 'welcome';
}

/**
 * Grounded Rigid-Head Unified Human Hologram Vertex Shader:
 * - Neck, jaw, face, eyes, daisy, and skull stay 100% RIGID (zero neck kinking or coarse vertex chin jitter!)
 * - Organic upper-body sway pivots smoothly at the mid-torso so head + shoulders + neck move as one living frame
 * - Subtle, natural ribcage breathing
 * - Spring-damped hair physics restricted strictly to Daisy's free-flowing lavender hair plume
 * - Crisp, non-overlapping lower-leg stepping strictly below the thighs coupled 1:1 to real scroll pixels
 */
const HOLO_KINEMATIC_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uBreath;
  uniform float uWalkBlend;
  uniform float uWalkPhase;
  uniform float uWalkDir;
  uniform float uVocalEnergy;
  uniform float uMouthX;
  uniform float uLookY;
  uniform float uHeadTilt;
  uniform vec2 uHairMotion;
  uniform float uHairFlutter;
  uniform float uReducedMotion;

  varying vec2 vUv;

  vec2 rotate2D(vec2 p, vec2 pivot, float angle) {
    float c = cos(angle);
    float s = sin(angle);
    vec2 d = p - pivot;
    return pivot + vec2(d.x * c - d.y * s, d.x * s + d.y * c);
  }

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Subtle 3D sculptural curvature so the hologram has natural cylindrical volume
    float cx = (uv.x - 0.5) * 2.0;
    pos.z += (1.0 - cx * cx) * 0.13;

    if (uReducedMotion < 0.5) {
      // Plane dimensions: PlaneGeometry(1.56, 2.08) -> x in [-0.78, 0.78], y in [-1.04, 1.04]
      vec2 torsoPivot = vec2(0.0, (0.58 - 0.5) * 2.08);
      vec2 leftKneePivot = vec2((0.468 - 0.5) * 1.56, (0.39 - 0.5) * 2.08);
      vec2 rightKneePivot = vec2((0.532 - 0.5) * 1.56, (0.39 - 0.5) * 2.08);

      // 1. Subtle, natural human breathing (chest expands gently; upper frame lifts uniformly)
      float chestW = exp(-pow((uv.y - 0.675) / 0.085, 2.0)) * exp(-pow((uv.x - 0.504) / 0.14, 2.0));
      pos.z += chestW * (uBreath * 0.014);
      pos.y += smoothstep(0.56, 0.76, uv.y) * uBreath * 0.0045;

      // 2. Unified Rigid Upper-Body & Head Sway (1.0 across entire collar, neck, jaw, face & skull = ZERO neck warping!)
      float upperBodyW = smoothstep(0.56, 0.76, uv.y);
      float subtleSway = uHeadTilt * 0.014;
      pos.xy = mix(pos.xy, rotate2D(pos.xy, torsoPivot, subtleSway), upperBodyW);
      pos.z += upperBodyW * max(0.0, uv.y - 0.76) * (uLookY * 0.045 + uVocalEnergy * 0.018);

      // 3. Natural Spring-Damped Flowing Hair Bounce & Sway strictly on Daisy's free-flowing lavender hair plume!
      // Strictly excludes her entire face, jaw, neck, shoulders, and daisy flower so hair never tugs on her head.
      float headSolidZone = exp(-pow((uv.x - uMouthX) / 0.095, 2.0)) * exp(-pow((uv.y - 0.865) / 0.075, 2.0));
      float mainHairPlume = smoothstep(0.565, 0.665, uv.x) * smoothstep(0.85, 0.73, uv.x)
        * smoothstep(0.67, 0.76, uv.y) * smoothstep(0.96, 0.88, uv.y);
      float crownWisps = smoothstep(0.935, 0.975, uv.y) * smoothstep(0.39, 0.48, uv.x) * smoothstep(0.64, 0.55, uv.x);
      float tipFreedom = smoothstep(0.56, 0.77, uv.x);
      float hairBounceMask = clamp(mainHairPlume * (0.42 + 0.58 * tipFreedom) + crownWisps * 0.22, 0.0, 1.0)
        * (1.0 - headSolidZone);

      float strandWave = sin(uTime * 2.8 + uv.y * 13.0 - uv.x * 8.5);
      float strandWave2 = cos(uTime * 2.1 + uv.x * 11.0 + uv.y * 7.5);
      pos.x += hairBounceMask * (uHairMotion.x * 0.042 + strandWave * (0.006 + uHairFlutter * 0.011));
      pos.y += hairBounceMask * (uHairMotion.y * 0.040 + strandWave2 * (0.0045 + uHairFlutter * 0.009));
      pos.z += hairBounceMask * (abs(uHairMotion.x) * 0.018 + strandWave * 0.006 * (0.5 + uHairFlutter));

      // 4. Crisp, Non-Smearing Lower-Leg Walking Stride strictly coupled to real screen scroll
      if (uWalkBlend > 0.005) {
        float lowerLegZone = 1.0 - smoothstep(0.32, 0.42, uv.y);
        float ankleDown = 1.0 - smoothstep(0.14, 0.26, uv.y);
        float leftLegW = lowerLegZone * smoothstep(0.502, 0.484, uv.x);
        float rightLegW = lowerLegZone * smoothstep(0.498, 0.516, uv.x);

        float strideL = sin(uWalkPhase);
        float strideR = -strideL;
        float swingLiftL = pow(max(0.0, cos(uWalkPhase)), 1.4);
        float swingLiftR = pow(max(0.0, -cos(uWalkPhase)), 1.4);

        pos.xy = mix(pos.xy, rotate2D(pos.xy, leftKneePivot, strideL * 0.040 * uWalkBlend * uWalkDir), leftLegW);
        pos.xy = mix(pos.xy, rotate2D(pos.xy, rightKneePivot, strideR * 0.040 * uWalkBlend * uWalkDir), rightLegW);

        pos.y += leftLegW * (0.020 + ankleDown * 0.024) * swingLiftL * uWalkBlend;
        pos.y += rightLegW * (0.020 + ankleDown * 0.024) * swingLiftR * uWalkBlend;

        pos.z += leftLegW * strideL * 0.095 * uWalkBlend * uWalkDir;
        pos.z += rightLegW * strideR * 0.095 * uWalkBlend * uWalkDir;
      }
    }

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

/**
 * Glitch-Free Multi-Angle Translucent Hologram Fragment Shader:
 * - Evaluates lip-parting, oral cavity, teeth, tongue, iris gaze, and eye blinks INDEPENDENTLY
 *   on Pose A (using Pose A's exact pixel-verified mouth & eyes) and Pose B (using Pose B's
 *   exact pixel-verified mouth & eyes) BEFORE cross-fade blending!
 * - Eliminates mid-transition floating mouth holes, cheek artifacts, and RGB glitch flashes!
 * - Keeps Daisy's entire head solid & opaque while her holographic torso/limbs glow softly.
 */
const HOLO_KINEMATIC_FRAG = /* glsl */ `
  uniform sampler2D uTexA;
  uniform sampler2D uTexB;
  uniform float uBlend;
  uniform float uTime;
  uniform float uArrival;
  uniform float uJawOpen;
  uniform float uLipWidth;
  uniform float uVocalEnergy;
  uniform vec3 uMouthA; // (cx, seamY, widthScale)
  uniform vec3 uMouthB; // (cx, seamY, widthScale)
  uniform vec4 uEyesA;  // (lx, ly, rx, ry)
  uniform vec4 uEyesB;  // (lx, ly, rx, ry)
  uniform float uSmileA;
  uniform float uSmileB;
  uniform float uBlink;
  uniform float uLookX;
  uniform float uLookY;
  uniform vec2 uHairMotion;
  uniform float uHairFlutter;
  uniform float uTouchGlow;
  uniform float uReducedMotion;
  uniform vec3 uAuraColor;
  uniform float uListeningPulse;

  varying vec2 vUv;

  // Evaluates one pose with pixel-locked lip-sync, eye blink & subtle iris gaze so
  // both poses stay 100% anatomically synced even during smooth angle cross-fades!
  void evalPose(
    sampler2D tex,
    vec2 baseUv,
    vec3 mouthGeom,
    vec4 eyesGeom,
    float isSmile,
    float chromaShift,
    out vec3 rawCol,
    out vec3 shadedCol,
    out float eyeMaskOut
  ) {
    vec2 uvS = baseUv;

    // Pixel-verified left & right iris regions for THIS pose
    float dL = length((baseUv - eyesGeom.xy) * vec2(1.0, 2.05));
    float dR = length((baseUv - eyesGeom.zw) * vec2(1.0, 2.05));
    float eyeZone = smoothstep(0.020, 0.0055, min(dL, dR));
    eyeMaskOut = eyeZone;

    vec2 mouthCenter = mouthGeom.xy;
    float widthScale = mouthGeom.z;
    vec2 mDelta = baseUv - mouthCenter;

    // Perspective-scaled mouth opening width & height
    float halfMouthW = mix(0.014, 0.0195, clamp(uLipWidth, 0.0, 1.0)) * widthScale;
    float cornerTaper = exp(-pow(mDelta.x / max(halfMouthW * 1.15, 0.004), 2.0));
    float openAmp = clamp(uJawOpen, 0.0, 1.0) * 0.0080;

    float xNorm = clamp(mDelta.x / max(halfMouthW, 0.0045), -1.25, 1.25);
    float arch = max(0.0, 1.0 - xNorm * xNorm);
    float smileUpperOffset = mix(0.0005, -0.0012, isSmile);
    float upperInnerY = arch * (openAmp * mix(0.24, 0.08, isSmile) + smileUpperOffset);
    float lowerInnerY = -arch * (openAmp * 0.94 + 0.0005);

    float inMouthX = smoothstep(1.02, 0.72, abs(xNorm));
    float belowUpperLip = smoothstep(upperInnerY + 0.0012, upperInnerY - 0.0009, mDelta.y);
    float aboveLowerLip = smoothstep(lowerInnerY - 0.0012, lowerInnerY + 0.0009, mDelta.y);
    float openGate = smoothstep(0.04, 0.18, uJawOpen);
    float mouthCavity = inMouthX * belowUpperLip * aboveLowerLip * openGate;

    if (uReducedMotion < 0.5) {
      // Subtle iris gaze strictly inside each pose's real eyes
      uvS -= vec2(uLookX * 0.0026, uLookY * 0.0020) * eyeZone;

      // Smooth pixel-accurate lip parting around THIS pose's exact lip seam
      float belowSeam = smoothstep(0.0016, -0.0020, mDelta.y);
      float chinFalloff = smoothstep(-0.025, -0.0042, mDelta.y);
      float jawDropMask = cornerTaper * belowSeam * chinFalloff;
      uvS.y += jawDropMask * openAmp * 0.94;

      float aboveSeam = smoothstep(-0.0014, 0.0022, mDelta.y);
      float noseAnchor = smoothstep(0.0105, 0.0032, mDelta.y);
      float upperLiftMask = cornerTaper * aboveSeam * noseAnchor;
      uvS.y -= upperLiftMask * openAmp * mix(0.24, 0.12, isSmile);

      float cornerZone = exp(-pow(mDelta.y / 0.0088, 2.0)) * exp(-pow(mDelta.x / max(0.024 * widthScale, 0.01), 2.0));
      float shapeDelta = (uLipWidth - 0.45) * openGate;
      uvS.x -= mDelta.x * cornerZone * shapeDelta * 0.12;
    }

    if (chromaShift > 0.0001) {
      vec2 uvR = clamp(uvS + vec2(chromaShift, 0.0), 0.0, 1.0);
      vec2 uvB = clamp(uvS - vec2(chromaShift, 0.0), 0.0, 1.0);
      rawCol = vec3(
        texture2D(tex, uvR).r,
        texture2D(tex, uvS).g,
        texture2D(tex, uvB).b
      );
    } else {
      rawCol = texture2D(tex, clamp(uvS, 0.0, 1.0)).rgb;
    }

    shadedCol = rawCol;

    // Authentic photorealistic mouth interior locked pixel-for-pixel to THIS pose's lips
    if (mouthCavity > 0.005 && uReducedMotion < 0.5) {
      float vInMouth = clamp(
        (mDelta.y - lowerInnerY) / max(upperInnerY - lowerInnerY, 0.0014),
        0.0,
        1.0
      );

      vec3 deepCavity = vec3(0.11, 0.04, 0.05);
      vec3 tongueTone = vec3(0.35, 0.15, 0.17);
      float tongueMask = smoothstep(0.58, 0.16, vInMouth) * smoothstep(0.88, 0.25, abs(xNorm)) * smoothstep(0.22, 0.65, uJawOpen);
      vec3 innerMouthCol = mix(deepCavity, tongueTone, tongueMask * 0.50);

      float teethY = smoothstep(0.58, 0.78, vInMouth) * smoothstep(0.99, 0.87, vInMouth);
      float teethX = smoothstep(0.84, 0.32, abs(xNorm));
      float teethMask = teethY * teethX * smoothstep(0.12, 0.36, uJawOpen) * (1.0 - isSmile * 0.85);
      vec3 teethColor = mix(vec3(0.68, 0.66, 0.70), vec3(0.85, 0.84, 0.87), teethX);
      innerMouthCol = mix(innerMouthCol, teethColor, teethMask * 0.74);

      float upperShadow = smoothstep(0.84, 0.98, vInMouth);
      innerMouthCol *= 1.0 - upperShadow * 0.36;

      shadedCol = mix(shadedCol, innerMouthCol, mouthCavity * 0.93);
    }

    float seamProximity = exp(-pow(mDelta.y / 0.0020, 2.0)) * inMouthX * openGate;
    shadedCol *= 1.0 - seamProximity * (1.0 - mouthCavity) * 0.16;

    // Natural soft eyelid blink right over THIS pose's exact eyes (never on eyebrows!)
    if (uBlink > 0.01 && eyeZone > 0.01) {
      vec3 eyelidTone = vec3(0.36, 0.32, 0.39);
      shadedCol = mix(shadedCol, eyelidTone, eyeZone * uBlink * 0.80);
    }
  }

  void main() {
    float animT = uReducedMotion > 0.5 ? 0.0 : uTime;
    float blendT = smoothstep(0.0, 1.0, uBlend);

    vec2 activeMouth = mix(uMouthA.xy, uMouthB.xy, blendT);

    // Protect Daisy's head (face, eyes, hair, headset earpiece & daisy flower) as solid & glitch-free
    float edgeX = smoothstep(0.0, 0.075, vUv.x) * smoothstep(1.0, 0.925, vUv.x);
    float edgeY = smoothstep(0.0, 0.04, vUv.y) * smoothstep(1.0, 0.985, vUv.y);
    float edgeMask = edgeX * edgeY;

    float faceZone = exp(-pow((vUv.y - 0.870) / 0.088, 2.0)) * exp(-pow((vUv.x - activeMouth.x) / 0.145, 2.0));
    float daisyZoneL = exp(-pow((vUv.y - 0.908) / 0.058, 2.0)) * exp(-pow((vUv.x - 0.440) / 0.065, 2.0));
    float daisyZoneR = exp(-pow((vUv.y - 0.908) / 0.058, 2.0)) * exp(-pow((vUv.x - 0.535) / 0.065, 2.0));
    float daisyZone = max(daisyZoneL, daisyZoneR);
    float headMaskY = smoothstep(0.790, 0.832, vUv.y);
    float headMaskX = smoothstep(0.26, 0.36, vUv.x) * smoothstep(0.76, 0.65, vUv.x);
    float fullHeadZone = headMaskY * headMaskX;
    float headProtect = clamp(max(max(faceZone, daisyZone), fullHeadZone), 0.0, 1.0);

    // Apply spring-damped flowing hair strand motion strictly on the free-floating lavender hair plume
    vec2 baseUv = vUv;
    if (uReducedMotion < 0.5) {
      float faceHairCutout = exp(-pow((vUv.x - activeMouth.x) / 0.085, 2.0)) * exp(-pow((vUv.y - 0.866) / 0.068, 2.0));
      float daisyCutoutL = exp(-pow((vUv.x - 0.440) / 0.050, 2.0)) * exp(-pow((vUv.y - 0.908) / 0.042, 2.0));
      float daisyCutoutR = exp(-pow((vUv.x - 0.535) / 0.050, 2.0)) * exp(-pow((vUv.y - 0.908) / 0.042, 2.0));
      float plumeMask = smoothstep(0.565, 0.66, vUv.x) * smoothstep(0.85, 0.73, vUv.x)
        * smoothstep(0.67, 0.76, vUv.y) * smoothstep(0.96, 0.88, vUv.y);
      float tipLenScale = smoothstep(0.56, 0.77, vUv.x);
      float hairFragW = plumeMask * (0.38 + 0.62 * tipLenScale)
        * (1.0 - clamp(faceHairCutout + daisyCutoutL + daisyCutoutR, 0.0, 1.0));
      float fineStrandWave = sin(animT * 3.4 + vUv.y * 34.0 - vUv.x * 15.0) * (0.0014 + uHairFlutter * 0.0022);
      baseUv.x -= hairFragW * (uHairMotion.x * 0.013 + fineStrandWave);
      baseUv.y -= hairFragW * (uHairMotion.y * 0.012 + cos(animT * 2.8 + vUv.x * 26.0) * (0.0010 + uHairFlutter * 0.0018));
    }

    // ZERO chromatic RGB glitch on Daisy's head/face; whisper-subtle hologram shimmer only on body edges during touch
    float bodyChroma = (uTouchGlow * 0.0014) * (1.0 - headProtect) * (uReducedMotion > 0.5 ? 0.0 : 1.0);

    vec3 rawFaceCol;
    vec3 sampleCol;
    float eyeZone;

    // Fast path when fully settled on Pose B (95% of frames = single crisp texture evaluation!)
    if (blendT > 0.995) {
      evalPose(uTexB, baseUv, uMouthB, uEyesB, uSmileB, bodyChroma, rawFaceCol, sampleCol, eyeZone);
    } else if (blendT < 0.005) {
      evalPose(uTexA, baseUv, uMouthA, uEyesA, uSmileA, bodyChroma, rawFaceCol, sampleCol, eyeZone);
    } else {
      vec3 rawA, colA, rawB, colB;
      float eyeA, eyeB;
      evalPose(uTexA, baseUv, uMouthA, uEyesA, uSmileA, bodyChroma, rawA, colA, eyeA);
      evalPose(uTexB, baseUv, uMouthB, uEyesB, uSmileB, bodyChroma, rawB, colB, eyeB);
      rawFaceCol = mix(rawA, rawB, blendT);
      sampleCol = mix(colA, colB, blendT);
      eyeZone = mix(eyeA, eyeB, blendT);
    }

    // Compute luminance/alpha mask from UNMODIFIED portrait BEFORE mouth & blink shading!
    float rawMaxC = max(rawFaceCol.r, max(rawFaceCol.g, rawFaceCol.b));
    float rawLuma = dot(rawFaceCol, vec3(0.2126, 0.7152, 0.0722));
    float signal = max(rawMaxC, rawLuma);

    float bodyBaseAlpha = smoothstep(0.045, 0.36, signal);
    float headBaseAlpha = smoothstep(0.032, 0.115, signal);
    float baseAlpha = mix(bodyBaseAlpha, headBaseAlpha, headProtect);
    if (baseAlpha * edgeMask < 0.008) discard;

    float mouthProtect = exp(-pow((vUv.y - activeMouth.y) / 0.025, 2.0)) * exp(-pow((vUv.x - activeMouth.x) / 0.045, 2.0));
    float scanStrength = mix(0.10, 0.004, headProtect);
    float scanlines = 1.0 - scanStrength * (0.5 + 0.5 * sin(vUv.y * 340.0 - animT * 6.2));

    float scanPhase = mod(animT * 0.28, 1.8) - 0.25;
    float laserBeam = exp(-pow((vUv.y - scanPhase) * 28.0, 2.0)) * smoothstep(0.08, 0.35, signal) * (1.0 - max(mouthProtect, headProtect * 0.88));

    // Subtle holographic circuitry pulse strictly on body/neck (kept completely off her face & daisy flower!)
    float circuitBoost = smoothstep(0.45, 0.92, signal) * uVocalEnergy * 0.26 * (1.0 - headProtect * 0.94);
    float gazeFocus = eyeZone * (abs(uLookX) + abs(uLookY)) * 0.18;

    float reveal = smoothstep(vUv.y - 0.11, vUv.y + 0.03, uArrival * 1.15);
    float arrivalLine = (1.0 - smoothstep(0.0, 0.04, abs(uArrival * 1.15 - vUv.y)))
      * (1.0 - step(0.99, uArrival))
      * step(0.015, uArrival)
      * smoothstep(0.05, 0.25, signal);

    float bodyRim = smoothstep(0.28, 0.78, signal) * (1.0 - headProtect * 0.96);
    vec3 finalCol = sampleCol * (1.04 + circuitBoost * 0.36);
    finalCol = mix(finalCol, finalCol * (0.76 + uAuraColor * 0.48), bodyRim * 0.28);
    finalCol *= scanlines;
    finalCol += uAuraColor * (laserBeam * 0.12 + gazeFocus * 0.30 + uTouchGlow * 0.03 * signal * (1.0 - headProtect * 0.85) + uListeningPulse * bodyRim * 0.14);
    finalCol += mix(uAuraColor, vec3(0.82, 0.96, 1.0), 0.45) * arrivalLine * 0.35;

    // Translucent holographic body over the optical tunnel, with a crisp, solid, non-see-through head
    float highlightOpac = smoothstep(0.55, 0.95, signal) * 0.14;
    float bodyTranslucency = 0.62 + highlightOpac;
    float headOpacity = mix(0.96, 1.0, max(max(faceZone, mouthProtect), daisyZone));
    float translucency = mix(bodyTranslucency, headOpacity, headProtect);
    float alpha = baseAlpha * edgeMask * reveal * translucency;
    alpha = clamp(alpha + laserBeam * 0.06 + arrivalLine * 0.2, 0.0, 1.0);
    if (alpha < 0.005) discard;

    gl_FragColor = vec4(finalCol, alpha);
  }
`;

const SCREEN_TOUCH_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SCREEN_TOUCH_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uRippleAge;
  uniform vec2 uTouchUv;
  uniform float uAspect;

  varying vec2 vUv;

  float hexLattice(vec2 p) {
    p *= 28.0;
    vec2 r = vec2(1.0, 1.7320508);
    vec2 h = r * 0.5;
    vec2 a = mod(p, r) - h;
    vec2 b = mod(p - h, r) - h;
    vec2 gv = dot(a, a) < dot(b, b) ? a : b;
    float d = max(abs(gv.x), dot(abs(gv), normalize(r)));
    return smoothstep(0.42, 0.495, d);
  }

  void main() {
    if (uRippleAge > 1.65) discard;

    vec2 delta = vUv - uTouchUv;
    delta.x *= uAspect;
    float dist = length(delta);

    // Compact, subtle, non-blinding cyan touch ripple (small radius, low glare)
    float fadeOut = 1.0 - smoothstep(0.14, 1.6, uRippleAge);
    float r1 = uRippleAge * 0.18;
    float r2 = max(0.0, (uRippleAge - 0.12) * 0.15);
    float r3 = max(0.0, (uRippleAge - 0.24) * 0.12);

    float ring1 = exp(-pow((dist - r1) * 58.0, 2.0)) * 0.52;
    float ring2 = exp(-pow((dist - r2) * 46.0, 2.0)) * 0.36;
    float ring3 = exp(-pow((dist - r3) * 36.0, 2.0)) * 0.22;

    float coreFlare = exp(-dist * 42.0) * (1.0 - smoothstep(0.0, 0.55, uRippleAge)) * 0.42;
    float hexMask = exp(-pow((dist - r1 * 0.72) * 14.0, 2.0)) + coreFlare * 0.35;
    float hex = hexLattice(vec2(vUv.x * uAspect, vUv.y)) * hexMask * 0.34;

    float angle = atan(delta.y, delta.x);
    float reticle = exp(-pow((dist - 0.036) * 120.0, 2.0))
      * step(0.45, abs(sin(angle * 6.0)))
      * (1.0 - smoothstep(0.0, 0.85, uRippleAge)) * 0.42;

    float energy = (ring1 + ring2 + ring3 + coreFlare + hex + reticle) * fadeOut;
    if (energy < 0.008) discard;

    vec3 indigo = vec3(0.20, 0.40, 0.86);
    vec3 cyan = vec3(0.14, 0.76, 0.92);
    vec3 softCore = vec3(0.68, 0.92, 0.98);

    vec3 color = mix(indigo, cyan, clamp(ring1 + hex, 0.0, 1.0));
    color += softCore * clamp(coreFlare * 0.45 + ring1 * 0.22, 0.0, 0.55);

    gl_FragColor = vec4(color, clamp(energy, 0.0, 0.44));
  }
`;

const BEAM_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BEAM_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uReducedMotion;
  uniform vec3 uAuraColor;
  uniform float uBeamStrength;
  varying vec2 vUv;

  void main() {
    float t = uReducedMotion > 0.5 ? 0.0 : uTime;
    float vFade = pow(1.0 - vUv.y, 2.15);
    float rays = 0.72 + 0.28 * sin(vUv.x * 50.0 + t * 2.0) * cos(vUv.x * 22.0 - t * 1.1);
    vec3 col = mix(uAuraColor * 0.78, mix(uAuraColor, vec3(0.86, 0.97, 1.0), 0.45), 1.0 - vUv.y);
    gl_FragColor = vec4(col, vFade * rays * 0.13 * uBeamStrength);
  }
`;

const POINTER_BEAM_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uAspect;
  uniform vec2 uFingerUv;
  uniform vec2 uTargetUv;
  uniform float uPointerAlpha;
  uniform float uVocalEnergy;
  uniform vec3 uAuraColor;

  varying vec2 vUv;

  void main() {
    if (uPointerAlpha < 0.008) discard;

    vec2 p = vec2(vUv.x * uAspect, vUv.y);
    vec2 a = vec2(uFingerUv.x * uAspect, uFingerUv.y);
    vec2 b = vec2(uTargetUv.x * uAspect, uTargetUv.y);

    vec2 ab = b - a;
    float abLenSq = max(dot(ab, ab), 0.0001);
    float h = clamp(dot(p - a, ab) / abLenSq, 0.0, 1.0);
    float dSeg = length((p - a) - ab * h);

    // Sleek, subtle tapered cyan light filament (small, refined, zero bright glare!)
    float taper = mix(1.0, 0.72, h);
    float coreLine = exp(-pow(dSeg / (0.0014 * taper), 2.0)) * 0.56;
    float haloLine = exp(-pow(dSeg / (0.0072 * taper), 2.0)) * 0.22;

    // Subtle travelling light bead moving from fingertip -> explained section
    float pulsePos = fract(uTime * 0.58);
    float packet = exp(-pow((h - pulsePos) * 12.0, 2.0)) * exp(-pow(dSeg / 0.0045, 2.0)) * 0.42;

    // Small, soft spark at Daisy's pointing index fingertip
    float dFinger = length(p - a);
    float fingerFlare = exp(-dFinger * 62.0) * (0.42 + uVocalEnergy * 0.16);

    // Compact holographic target ring where her finger points on the DOM element
    vec2 tDelta = p - b;
    float dTarget = length(tDelta);
    float ang = atan(tDelta.y, tDelta.x);
    float targetDot = exp(-dTarget * 74.0) * 0.48;
    float targetRing = exp(-pow((dTarget - 0.013) * 165.0, 2.0))
      * (0.45 + 0.55 * smoothstep(-0.1, 0.25, sin(ang * 4.0 + uTime * 1.4))) * 0.46;
    float pulseR = 0.011 + fract(uTime * 0.42) * 0.024;
    float targetRipple = exp(-pow((dTarget - pulseR) * 115.0, 2.0)) * (1.0 - fract(uTime * 0.42)) * 0.26;

    float intensity = (coreLine + haloLine + packet + fingerFlare + targetDot + targetRing + targetRipple) * uPointerAlpha;
    if (intensity < 0.008) discard;

    vec3 deepCyan = uAuraColor * 0.72;
    vec3 brightCyan = mix(uAuraColor, vec3(0.45, 0.90, 0.98), 0.38);
    vec3 softCore = vec3(0.76, 0.95, 0.99);

    vec3 col = mix(deepCyan, brightCyan, clamp(coreLine + targetRing, 0.0, 1.0));
    col += softCore * clamp(coreLine * 0.28 + fingerFlare * 0.3 + targetDot * 0.32, 0.0, 0.42);

    gl_FragColor = vec4(col, clamp(intensity, 0.0, 0.5));
  }
`;

export class HologramHumanScene {
  private readonly container: HTMLElement;
  private readonly callbacks: HologramSceneCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly isSoftwareGl: boolean;

  private readonly textures: Record<PoseKey, THREE.Texture>;
  private readonly holoMaterial: THREE.ShaderMaterial;
  private readonly screenTouchMaterial: THREE.ShaderMaterial;
  private readonly pointerBeamMaterial: THREE.ShaderMaterial;
  private readonly beamMaterial: THREE.ShaderMaterial;

  private readonly stageGroup: THREE.Group;
  private readonly holoRigGroup: THREE.Group;
  private readonly holoPlane: THREE.Mesh;
  private readonly palmAnchor: THREE.Object3D;
  private readonly fingerTipAnchor: THREE.Object3D;
  private readonly headAnchor: THREE.Object3D;
  private readonly floorEmitter: THREE.Group;
  private readonly floorOuterRing: THREE.Mesh;
  private readonly floorMidRing: THREE.Mesh;
  private readonly floorInnerRing: THREE.Mesh;
  private readonly floorOuterMat: THREE.MeshBasicMaterial;
  private readonly floorMidMat: THREE.MeshBasicMaterial;
  private readonly floorInnerMat: THREE.MeshBasicMaterial;
  private readonly floorCoreMat: THREE.MeshBasicMaterial;
  private readonly screenTouchPlane: THREE.Mesh;
  private readonly pointerBeamPlane: THREE.Mesh;
  private readonly particles: THREE.Points;
  private readonly particleMaterial: THREE.PointsMaterial;
  private readonly particleBasePositions: Float32Array;
  private readonly burstParticles: THREE.Points;
  private readonly burstVelocities: Float32Array;
  private readonly burstMaterial: THREE.PointsMaterial;

  private readonly tmpVec3A = new THREE.Vector3();
  private readonly tmpVec3B = new THREE.Vector3();
  private readonly currentMoodColor = new THREE.Color(0.22, 0.78, 0.96);
  private readonly targetMoodColor = new THREE.Color(0.22, 0.78, 0.96);

  private state: HologramSceneState = {
    gesture: 'arrive',
    isSpeaking: false,
    isWalking: false,
    targetScreenX: 0.78,
    targetDepthZ: 0.18,
    reducedMotion: false,
    pointerNdcX: 0,
    pointerNdcY: 0,
    moodSection: 'home',
    avatarScale: 1.0,
    visible: true,
    isListening: false,
    isIdle: false,
    presenceLookX: 0,
    presenceLookY: 0,
    presenceActive: false,
    conversationExpression: 'idle',
  };

  // High-frequency live vocal lip-sync features updated directly without React re-renders!
  private liveVocal: VocalFeatures = {
    jawOpen: 0,
    lipWidth: 0,
    vocalEnergy: 0,
  };

  // Live DOM-locked pointing target (normalized screen UV of the exact page element Daisy is explaining)
  private pointTarget: PointTarget = {
    screenU: 0.42,
    screenV: 0.58,
    active: false,
  };
  private smoothTargetU = 0.42;
  private smoothTargetV = 0.58;
  private pointerAlpha = 0;

  private currentPose: PoseKey = 'welcome';
  private targetPose: PoseKey = 'welcome';
  private poseBlend = 1.0;
  private poseHoldRemaining = 0;

  // Tap-to-look, pinch-scale, drag, wave & scroll-coupled walking locomotion state
  private tapLookRemaining = 0;
  private tapLookUvX = 0.5;
  private tapLookUvY = 0.5;
  private smoothLookX = 0;
  private smoothLookY = 0;
  private smoothWorldX = 0.9;
  private smoothWorldZ = 0.18;
  private prevScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
  private smoothScrollSpeed = 0;
  private scrollWalkDir = 1;
  private baseViewportScale = 1.0;
  private targetUserScale = 1.0;
  private smoothUserScale = 1.0;
  private isDraggingAvatar = false;
  private waveRemaining = 0;
  private facingSign = 1; // +1 = facing/pointing left (default), -1 = mirrored facing/pointing right

  // 2nd-order spring-damper hair physics coupled to footsteps, head turns & body motion
  private hairPosX = 0;
  private hairVelX = 0;
  private hairPosY = 0;
  private hairVelY = 0;
  private hairFlutter = 0;
  private prevWorldX = 0.9;
  private prevRigY = 0;
  private prevRigYaw = 0;
  private prevHeadLookX = 0;
  private smoothSidewaysBlend = 0;

  private rafId: number | null = null;
  private timeoutId: number | null = null;
  private disposed = false;
  private contextLost = false;

  private lastTimestamp = 0;
  private elapsedTime = 0;
  private arrivalProgress = 0.04;
  private walkPhase = 0;
  private walkBlend = 0;
  private blinkTimer = 2.6;
  private blinkAmount = 0;
  private rippleAge = 99;
  private touchGlow = 0;
  private smoothListenGlow = 0;
  private burstAge = 99;
  private visibleWorldWidth = 3.4;

  private readonly resizeObserver: ResizeObserver;
  private readonly handleContextLostBound: (event: Event) => void;
  private readonly handleContextRestoredBound: () => void;

  constructor(container: HTMLElement, callbacks: HologramSceneCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    const width = Math.max(container.clientWidth || window.innerWidth || 1280, 320);
    const height = Math.max(container.clientHeight || window.innerHeight || 720, 320);

    const probeCanvas = document.createElement('canvas');
    const probeGl =
      probeCanvas.getContext('webgl2', { alpha: true }) ||
      probeCanvas.getContext('webgl', { alpha: true });
    this.isSoftwareGl = probeGl ? detectSoftwareGL(probeGl) : false;
    if (probeGl) {
      probeGl.getExtension('WEBGL_lose_context')?.loseContext();
    }

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
      premultipliedAlpha: true,
    });
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setSize(width, height, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setClearColor(0x000000, 0);

    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.setAttribute(
      'aria-label',
      'Animated photorealistic translucent 3D Daisy hologram'
    );
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 35);
    this.camera.position.set(0, 1.02, 3.85);
    this.camera.lookAt(0, 0.98, 0);

    const loader = new THREE.TextureLoader();
    const configureTex = (url: string): THREE.Texture => {
      const tex = loader.load(url);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      return tex;
    };

    this.textures = {
      welcome: configureTex(welcomeImgUrl),
      point: configureTex(pointImgUrl),
      pointLook: configureTex(pointLookImgUrl),
      sidewaysPoint: configureTex(sidewaysPointImgUrl),
      lookLeft: configureTex(lookLeftImgUrl),
      lookRight: configureTex(lookRightImgUrl),
      touch: configureTex(touchImgUrl),
      walk: configureTex(walkImgUrl),
      present: configureTex(presentImgUrl),
      listen: configureTex(listenImgUrl),
    };

    this.holoMaterial = new THREE.ShaderMaterial({
      vertexShader: HOLO_KINEMATIC_VERT,
      fragmentShader: HOLO_KINEMATIC_FRAG,
      uniforms: {
        uTexA: { value: this.textures.welcome },
        uTexB: { value: this.textures.welcome },
        uBlend: { value: 1.0 },
        uTime: { value: 0 },
        uBreath: { value: 0 },
        uWalkBlend: { value: 0 },
        uWalkPhase: { value: 0 },
        uWalkDir: { value: 1 },
        uArrival: { value: 0.04 },
        uJawOpen: { value: 0 },
        uLipWidth: { value: 0.45 },
        uVocalEnergy: { value: 0 },
        uMouthX: { value: POSE_MOUTH_GEOM.welcome[0] },
        uMouthA: { value: new THREE.Vector3(...POSE_MOUTH_GEOM.welcome) },
        uMouthB: { value: new THREE.Vector3(...POSE_MOUTH_GEOM.welcome) },
        uEyesA: { value: new THREE.Vector4(...POSE_EYE_GEOM.welcome) },
        uEyesB: { value: new THREE.Vector4(...POSE_EYE_GEOM.welcome) },
        uSmileA: { value: POSE_IS_SMILE.welcome },
        uSmileB: { value: POSE_IS_SMILE.welcome },
        uBlink: { value: 0 },
        uLookX: { value: 0 },
        uLookY: { value: 0 },
        uHeadTilt: { value: 0 },
        uHairMotion: { value: new THREE.Vector2(0, 0) },
        uHairFlutter: { value: 0 },
        uTouchGlow: { value: 0 },
        uReducedMotion: { value: 0 },
        uAuraColor: { value: new THREE.Color(0.22, 0.78, 0.96) },
        uListeningPulse: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.beamMaterial = new THREE.ShaderMaterial({
      vertexShader: BEAM_VERT,
      fragmentShader: BEAM_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uReducedMotion: { value: 0 },
        uAuraColor: { value: new THREE.Color(0.22, 0.78, 0.96) },
        uBeamStrength: { value: 1.0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });

    this.screenTouchMaterial = new THREE.ShaderMaterial({
      vertexShader: SCREEN_TOUCH_VERT,
      fragmentShader: SCREEN_TOUCH_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uRippleAge: { value: 99 },
        uTouchUv: { value: new THREE.Vector2(0.7, 0.62) },
        uAspect: { value: width / height },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    this.pointerBeamMaterial = new THREE.ShaderMaterial({
      vertexShader: SCREEN_TOUCH_VERT,
      fragmentShader: POINTER_BEAM_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uAspect: { value: width / height },
        uFingerUv: { value: new THREE.Vector2(0.62, 0.62) },
        uTargetUv: { value: new THREE.Vector2(0.38, 0.58) },
        uPointerAlpha: { value: 0 },
        uVocalEnergy: { value: 0 },
        uAuraColor: { value: new THREE.Color(0.22, 0.78, 0.96) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    this.stageGroup = new THREE.Group();
    this.scene.add(this.stageGroup);

    const floorPack = this.buildFloorEmitter();
    this.floorEmitter = floorPack.group;
    this.floorOuterRing = floorPack.outerRing;
    this.floorMidRing = floorPack.midRing;
    this.floorInnerRing = floorPack.innerRing;
    this.floorOuterMat = floorPack.outerMat;
    this.floorMidMat = floorPack.midMat;
    this.floorInnerMat = floorPack.innerMat;
    this.floorCoreMat = floorPack.coreMat;
    this.stageGroup.add(this.floorEmitter);

    this.holoRigGroup = new THREE.Group();
    this.stageGroup.add(this.holoRigGroup);

    const planeW = 1.56;
    const planeH = 2.08;
    // Higher mesh resolution (60x76) so articulated limb, waist, head & jaw bends stay silky smooth
    this.holoPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(planeW, planeH, 60, 76),
      this.holoMaterial
    );
    this.holoPlane.position.set(0, planeH * 0.485, 0);
    this.holoRigGroup.add(this.holoPlane);

    this.palmAnchor = new THREE.Object3D();
    this.palmAnchor.position.set(
      (0.365 - 0.5) * planeW,
      (0.72 - 0.5) * planeH,
      0.16
    );
    this.holoPlane.add(this.palmAnchor);

    // Exact pixel-verified pointing index fingertip UV (0.1473, 0.7667) on hologram_point_1797238781729.jpg
    this.fingerTipAnchor = new THREE.Object3D();
    this.fingerTipAnchor.position.set(
      (0.1473 - 0.5) * planeW,
      (0.7667 - 0.5) * planeH,
      0.14
    );
    this.holoPlane.add(this.fingerTipAnchor);

    this.headAnchor = new THREE.Object3D();
    this.headAnchor.position.set(0, (0.875 - 0.5) * planeH, 0.14);
    this.holoPlane.add(this.headAnchor);

    const particlePack = this.buildAmbientParticles();
    this.particles = particlePack.points;
    this.particleMaterial = particlePack.material;
    this.particleBasePositions = particlePack.basePositions;
    this.stageGroup.add(this.particles);

    const burstPack = this.buildContactSparks();
    this.burstParticles = burstPack.points;
    this.burstVelocities = burstPack.velocities;
    this.burstMaterial = burstPack.material;
    this.scene.add(this.burstParticles);

    this.pointerBeamPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      this.pointerBeamMaterial
    );
    this.scene.add(this.pointerBeamPlane);

    this.screenTouchPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      this.screenTouchMaterial
    );
    this.scene.add(this.screenTouchPlane);
    this.syncViewportMetrics();

    this.smoothWorldX = this.screenXToWorldX(this.state.targetScreenX);
    this.smoothWorldZ = this.state.targetDepthZ;
    this.stageGroup.position.x = this.smoothWorldX;
    this.stageGroup.position.z = this.smoothWorldZ;

    this.handleContextLostBound = (event: Event) => {
      event.preventDefault();
      this.contextLost = true;
      this.stopLoop();
      this.callbacks.onContextLost?.();
    };
    this.handleContextRestoredBound = () => {
      this.contextLost = false;
      this.callbacks.onContextRestored?.();
      this.startLoop();
    };
    this.renderer.domElement.addEventListener(
      'webglcontextlost',
      this.handleContextLostBound,
      false
    );
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestoredBound,
      false
    );

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);

    this.startLoop();
  }

  private screenXToWorldX(screenX: number): number {
    const clamped = THREE.MathUtils.clamp(screenX, 0.16, 0.86);
    const ndcX = clamped * 2 - 1;
    return ndcX * (this.visibleWorldWidth * 0.48);
  }

  private syncViewportMetrics(): void {
    const dist = 2.05;
    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const planeHeight = 2 * Math.tan(vFovRad / 2) * dist;
    const planeWidth = planeHeight * this.camera.aspect;

    this.screenTouchPlane.position.set(0, 1.0, this.camera.position.z - dist);
    this.screenTouchPlane.scale.set(planeWidth, planeHeight, 1);
    this.screenTouchMaterial.uniforms.uAspect.value = this.camera.aspect;

    this.pointerBeamPlane.position.set(0, 1.0, this.camera.position.z - dist - 0.02);
    this.pointerBeamPlane.scale.set(planeWidth, planeHeight, 1);
    this.pointerBeamMaterial.uniforms.uAspect.value = this.camera.aspect;

    const stageDist = this.camera.position.z - 0.15;
    const stageH = 2 * Math.tan(vFovRad / 2) * stageDist;
    this.visibleWorldWidth = stageH * this.camera.aspect;

    const aspect = this.camera.aspect;
    if (aspect < 0.85) {
      this.stageGroup.position.y = -0.1;
      this.baseViewportScale = 0.74;
    } else if (aspect < 1.35) {
      this.stageGroup.position.y = -0.04;
      this.baseViewportScale = 0.94;
    } else {
      this.stageGroup.position.y = -0.02;
      this.baseViewportScale = 1.02;
    }
    this.stageGroup.scale.setScalar(this.baseViewportScale * this.smoothUserScale);
  }

  private buildFloorEmitter(): {
    group: THREE.Group;
    outerRing: THREE.Mesh;
    midRing: THREE.Mesh;
    innerRing: THREE.Mesh;
    outerMat: THREE.MeshBasicMaterial;
    midMat: THREE.MeshBasicMaterial;
    innerMat: THREE.MeshBasicMaterial;
    coreMat: THREE.MeshBasicMaterial;
  } {
    const group = new THREE.Group();

    const outerMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.54,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.49, 72),
      outerMat
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.015;
    group.add(outerRing);

    const midMat = new THREE.MeshBasicMaterial({
      color: 0x818cf8,
      transparent: true,
      opacity: 0.46,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const midRing = new THREE.Mesh(
      new THREE.RingGeometry(0.34, 0.365, 48, 1, 0, Math.PI * 1.45),
      midMat
    );
    midRing.rotation.x = -Math.PI / 2;
    midRing.position.y = 0.018;
    group.add(midRing);

    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.245, 56),
      innerMat
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.02;
    group.add(innerRing);

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 56),
      coreMat
    );
    coreDisc.rotation.x = -Math.PI / 2;
    coreDisc.position.y = 0.012;
    group.add(coreDisc);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.48, 1.78, 40, 1, true),
      this.beamMaterial
    );
    beam.position.y = 0.9;
    group.add(beam);

    return {
      group,
      outerRing,
      midRing,
      innerRing,
      outerMat,
      midMat,
      innerMat,
      coreMat,
    };
  }

  private buildAmbientParticles(): {
    points: THREE.Points;
    material: THREE.PointsMaterial;
    basePositions: Float32Array;
  } {
    const count = this.isSoftwareGl ? 70 : 155;
    const positions = new Float32Array(count * 3);
    const basePositions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 * 8.0;
      const radius = 0.18 + (((i * 23) % 100) / 100) * 0.52;
      const y = (((i * 41) % 100) / 100) * 2.02;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius * 0.65;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      basePositions[i * 3] = x;
      basePositions[i * 3 + 1] = y;
      basePositions[i * 3 + 2] = z;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.02,
      transparent: true,
      opacity: 0.54,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    return { points: new THREE.Points(geo, material), material, basePositions };
  }

  private buildContactSparks(): {
    points: THREE.Points;
    velocities: Float32Array;
    material: THREE.PointsMaterial;
  } {
    const count = this.isSoftwareGl ? 12 : 18;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (i % 5) * 0.14;
      const speed = 0.18 + ((i * 17) % 10) * 0.045;
      velocities[i * 3] = Math.cos(angle) * speed;
      velocities[i * 3 + 1] = Math.sin(angle) * speed;
      velocities[i * 3 + 2] = ((i % 3) - 1) * 0.08;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color: 0x7dd3fc,
      size: 0.017,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    return { points: new THREE.Points(geo, material), velocities, material };
  }

  public setState(partial: Partial<HologramSceneState>): void {
    const prevGesture = this.state.gesture;
    this.state = { ...this.state, ...partial };
    const rm = this.state.reducedMotion ? 1 : 0;
    this.holoMaterial.uniforms.uReducedMotion.value = rm;
    this.beamMaterial.uniforms.uReducedMotion.value = rm;

    if (typeof partial.avatarScale === 'number' && Number.isFinite(partial.avatarScale)) {
      this.targetUserScale = THREE.MathUtils.clamp(partial.avatarScale, 0.55, 1.55);
    }

    if (partial.moodSection) {
      const rgb = SECTION_MOOD_RGB[partial.moodSection] ?? SECTION_MOOD_RGB.home;
      this.targetMoodColor.setRGB(rgb[0], rgb[1], rgb[2]);
    }
  }

  /**
   * Direct zero-re-render feed of 60fps vocal lip-sync features from Daisy's voice!
   */
  public setVocalFeatures(features: VocalFeatures): void {
    this.liveVocal = features;
  }

  /**
   * Direct zero-re-render feed of the live viewport UV coordinates of the DOM element Daisy is explaining!
   */
  public setPointTarget(target: PointTarget): void {
    this.pointTarget = target;
  }

  /**
   * Direct zero-re-render 2-finger pinch scaling (0.55x to 1.55x).
   */
  public setAvatarScale(scale: number): void {
    const clamped = THREE.MathUtils.clamp(scale, 0.55, 1.55);
    this.targetUserScale = clamped;
    this.state.avatarScale = clamped;
  }

  /**
   * Direct zero-re-render horizontal repositioning while dragging Daisy across the screen.
   */
  public setAvatarScreenX(screenX: number): void {
    this.state.targetScreenX = THREE.MathUtils.clamp(screenX, 0.16, 0.86);
  }

  public setDragging(dragging: boolean): void {
    this.isDraggingAvatar = dragging;
  }

  /**
   * Direct zero-re-render facing flip so Daisy always faces & points toward the target element
   * without the laser pointer ever crossing behind her.
   */
  public setFacingRight(facingRight: boolean): void {
    this.state.facingRight = facingRight;
  }

  public triggerWelcomeWave(): void {
    this.waveRemaining = 1.65;
    this.touchGlow = 0.7;
  }

  public getAvatarCenterUv(): { u: number; v: number } {
    this.stageGroup.updateMatrixWorld(true);
    this.tmpVec3A.set(0, 1.0, 0).applyMatrix4(this.holoRigGroup.matrixWorld);
    this.tmpVec3A.project(this.camera);
    return {
      u: THREE.MathUtils.clamp((this.tmpVec3A.x + 1) * 0.5, 0.05, 0.95),
      v: THREE.MathUtils.clamp((this.tmpVec3A.y + 1) * 0.5, 0.05, 0.95),
    };
  }

  /**
   * Accurate 3D-projected hit test against Daisy's current scaled body silhouette in viewport UV space (0..1).
   * When dematerialized, still detects taps on her faint floor emitter beacon so visitors can summon her back!
   */
  public hitTestAvatar(screenU: number, screenV: number): boolean {
    this.stageGroup.updateMatrixWorld(true);

    // Floor beacon hit-test when dematerialized
    if (this.arrivalProgress < 0.18) {
      this.tmpVec3B.set(0, 0.05, 0).applyMatrix4(this.holoRigGroup.matrixWorld);
      this.tmpVec3B.project(this.camera);
      const baseU = (this.tmpVec3B.x + 1) * 0.5;
      const baseV = (this.tmpVec3B.y + 1) * 0.5;
      return Math.abs(screenU - baseU) <= 0.12 && Math.abs(screenV - baseV) <= 0.12;
    }

    this.headAnchor.getWorldPosition(this.tmpVec3A);
    this.tmpVec3A.y += 0.24 * this.smoothUserScale;
    this.tmpVec3A.project(this.camera);
    const centerU = (this.tmpVec3A.x + 1) * 0.5;
    const topV = (this.tmpVec3A.y + 1) * 0.5;

    this.tmpVec3B.set(0, 0.04, 0).applyMatrix4(this.holoRigGroup.matrixWorld);
    this.tmpVec3B.project(this.camera);
    const bottomV = (this.tmpVec3B.y + 1) * 0.5;

    const baseHalfW = this.camera.aspect < 0.85 ? 0.16 : 0.095;
    const halfW = THREE.MathUtils.clamp(baseHalfW * this.smoothUserScale, 0.06, 0.24);
    return (
      Math.abs(screenU - centerU) <= halfW &&
      screenV >= Math.min(bottomV, topV) - 0.02 &&
      screenV <= Math.max(bottomV, topV) + 0.02
    );
  }

  private transitionPose(nextPose: PoseKey, urgent = false): void {
    if (nextPose === this.targetPose) return;
    // NEVER snap-cut an in-progress cross-fade! Wait until current blend finishes so
    // head, mouth, and body transitions are 100% seamless with zero visual jump cuts.
    if (this.poseBlend < 0.94 && !(urgent && this.poseBlend >= 0.72)) {
      return;
    }
    if (!urgent && this.poseHoldRemaining > 0) {
      return;
    }
    this.currentPose = this.targetPose;
    this.targetPose = nextPose;
    this.holoMaterial.uniforms.uTexA.value = this.textures[this.currentPose];
    this.holoMaterial.uniforms.uTexB.value = this.textures[this.targetPose];

    const mA = POSE_MOUTH_GEOM[this.currentPose];
    const mB = POSE_MOUTH_GEOM[this.targetPose];
    this.holoMaterial.uniforms.uMouthA.value.set(mA[0], mA[1], mA[2]);
    this.holoMaterial.uniforms.uMouthB.value.set(mB[0], mB[1], mB[2]);

    const eA = POSE_EYE_GEOM[this.currentPose];
    const eB = POSE_EYE_GEOM[this.targetPose];
    this.holoMaterial.uniforms.uEyesA.value.set(eA[0], eA[1], eA[2], eA[3]);
    this.holoMaterial.uniforms.uEyesB.value.set(eB[0], eB[1], eB[2], eB[3]);

    this.holoMaterial.uniforms.uSmileA.value = POSE_IS_SMILE[this.currentPose];
    this.holoMaterial.uniforms.uSmileB.value = POSE_IS_SMILE[this.targetPose];

    this.poseBlend = 0.0;
    this.poseHoldRemaining = urgent ? 0.45 : 1.45;
  }

  public lookAtScreenTap(screenU: number, screenV: number): void {
    this.tapLookUvX = THREE.MathUtils.clamp(screenU, 0.04, 0.96);
    this.tapLookUvY = THREE.MathUtils.clamp(screenV, 0.04, 0.96);
    this.tapLookRemaining = 2.9;
  }

  public triggerScreenTouchRipple(overrideUv?: { u: number; v: number }): void {
    let touchU = overrideUv?.u ?? 0.72;
    let touchV = overrideUv?.v ?? 0.62;

    if (!overrideUv) {
      this.palmAnchor.getWorldPosition(this.tmpVec3A);
      this.tmpVec3B.copy(this.tmpVec3A).project(this.camera);
      touchU = THREE.MathUtils.clamp((this.tmpVec3B.x + 1) * 0.5, 0.08, 0.92);
      touchV = THREE.MathUtils.clamp((this.tmpVec3B.y + 1) * 0.5, 0.08, 0.92);
    }

    this.rippleAge = 0;
    this.touchGlow = 1;
    this.screenTouchMaterial.uniforms.uTouchUv.value.set(touchU, touchV);
    this.screenTouchMaterial.uniforms.uRippleAge.value = 0;

    const worldX =
      (touchU - 0.5) * this.screenTouchPlane.scale.x +
      this.screenTouchPlane.position.x;
    const worldY =
      (touchV - 0.5) * this.screenTouchPlane.scale.y +
      this.screenTouchPlane.position.y;
    const worldZ = this.screenTouchPlane.position.z + 0.02;

    const posAttr = this.burstParticles.geometry.getAttribute(
      'position'
    ) as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i] = worldX;
      arr[i + 1] = worldY;
      arr[i + 2] = worldZ;
    }
    posAttr.needsUpdate = true;
    this.burstAge = 0;
    this.burstMaterial.opacity = 0.45;

    this.callbacks.onScreenTouch?.();
  }

  public resize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth || window.innerWidth || 1280, 320);
    const height = Math.max(this.container.clientHeight || window.innerHeight || 720, 320);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.syncViewportMetrics();
  }

  private updateFrame(dt: number): void {
    this.elapsedTime += dt;
    const t = this.elapsedTime;
    const reduced = this.state.reducedMotion;

    // Smooth materialize (beam-in) & dematerialize (particle dissolve)
    const wantVisible = this.state.visible !== false;
    if (reduced) {
      this.arrivalProgress = wantVisible ? 1 : 0;
    } else if (wantVisible) {
      this.arrivalProgress = Math.min(1, this.arrivalProgress + dt * 0.92);
    } else {
      this.arrivalProgress = Math.max(0, this.arrivalProgress - dt * 1.18);
    }

    this.poseBlend = reduced ? 1 : Math.min(1, this.poseBlend + dt * 2.5);

    // Smooth 2-finger pinch scale
    this.smoothUserScale = THREE.MathUtils.damp(
      this.smoothUserScale,
      this.targetUserScale,
      11.0,
      dt
    );
    this.stageGroup.scale.setScalar(this.baseViewportScale * this.smoothUserScale);

    // Smooth mood-adaptive lighting color transition with a calm, steady listening glow (zero strobing!)
    this.currentMoodColor.lerp(this.targetMoodColor, Math.min(1, dt * 3.2));
    this.smoothListenGlow = THREE.MathUtils.damp(
      this.smoothListenGlow,
      this.state.isListening ? 0.36 : 0,
      5.5,
      dt
    );
    const thinkingGlow = this.state.conversationExpression === 'thinking' ? 0.18 : 0;
    const listenGlow = this.smoothListenGlow + thinkingGlow;
    const wavePulse = this.waveRemaining > 0 ? Math.sin((this.waveRemaining / 1.65) * Math.PI) : 0;
    if (this.waveRemaining > 0) {
      this.waveRemaining = Math.max(0, this.waveRemaining - dt);
    }

    this.holoMaterial.uniforms.uTime.value = t;
    this.holoMaterial.uniforms.uArrival.value = this.arrivalProgress;
    this.holoMaterial.uniforms.uBlend.value = this.poseBlend;
    this.holoMaterial.uniforms.uAuraColor.value.copy(this.currentMoodColor);
    this.holoMaterial.uniforms.uListeningPulse.value = listenGlow + wavePulse * 0.22;

    this.screenTouchMaterial.uniforms.uTime.value = t;
    this.beamMaterial.uniforms.uTime.value = t;
    this.beamMaterial.uniforms.uAuraColor.value.copy(this.currentMoodColor);
    this.beamMaterial.uniforms.uBeamStrength.value =
      Math.max(0.06, this.arrivalProgress) * (0.85 + listenGlow * 0.25);
    this.pointerBeamMaterial.uniforms.uAuraColor.value.copy(this.currentMoodColor);

    // Sync floor emitter & ambient particles with calm mood lighting
    this.floorOuterMat.color.copy(this.currentMoodColor);
    this.floorMidMat.color.copy(this.currentMoodColor).offsetHSL(0.05, 0.05, 0.04);
    this.floorCoreMat.color.copy(this.currentMoodColor).multiplyScalar(0.65);
    this.particleMaterial.color.copy(this.currentMoodColor).lerp(new THREE.Color(1, 1, 1), 0.35);

    const floorVis = Math.max(0.24, this.arrivalProgress);
    this.floorOuterMat.opacity = (0.42 + listenGlow * 0.14) * floorVis;
    this.floorMidMat.opacity = (0.34 + listenGlow * 0.12) * floorVis;
    this.floorInnerMat.opacity = (0.30 + listenGlow * 0.12) * floorVis;
    this.floorCoreMat.opacity = (0.09 + listenGlow * 0.05) * floorVis;

    const dissolveBoost = !wantVisible && this.arrivalProgress > 0.02 ? 0.32 : 0;
    this.particleMaterial.opacity = Math.min(
      0.72,
      (0.46 * Math.max(0.12, this.arrivalProgress)) + dissolveBoost + listenGlow * 0.1
    );

    // === 1. WORD-LOCKED REAL-TIME VOCAL LIP SYNC (ZERO FAKE FLAPPING DURING PAUSES!) ===
    const targetJaw = reduced ? 0 : THREE.MathUtils.clamp(this.liveVocal.jawOpen, 0, 1);
    const targetLipW = reduced ? 0.45 : THREE.MathUtils.clamp(this.liveVocal.lipWidth, 0, 1);
    const targetEnergy = reduced ? 0 : THREE.MathUtils.clamp(this.liveVocal.vocalEnergy, 0, 1);

    // Fast attack on spoken syllables, crisp snap-close on consonants & pauses between words
    const jawSmooth = targetJaw > this.holoMaterial.uniforms.uJawOpen.value ? 34 : 26;
    this.holoMaterial.uniforms.uJawOpen.value = THREE.MathUtils.damp(
      this.holoMaterial.uniforms.uJawOpen.value,
      targetJaw,
      jawSmooth,
      dt
    );
    this.holoMaterial.uniforms.uLipWidth.value = THREE.MathUtils.damp(
      this.holoMaterial.uniforms.uLipWidth.value,
      targetLipW,
      20,
      dt
    );
    this.holoMaterial.uniforms.uVocalEnergy.value = THREE.MathUtils.damp(
      this.holoMaterial.uniforms.uVocalEnergy.value,
      targetEnergy,
      16,
      dt
    );

    if (this.poseHoldRemaining > 0) {
      this.poseHoldRemaining = Math.max(0, this.poseHoldRemaining - dt);
    }

    // Keep vertex-shader head-lock mask aligned smoothly to the active pose's mouth X
    const blendSmooth = this.poseBlend * this.poseBlend * (3 - 2 * this.poseBlend);
    this.holoMaterial.uniforms.uMouthX.value = THREE.MathUtils.lerp(
      POSE_MOUTH_GEOM[this.currentPose][0],
      POSE_MOUTH_GEOM[this.targetPose][0],
      blendSmooth
    );

    // === 2. GROUNDED NATURAL HUMAN BREATHING & POISED HEAD EXPRESSION ===
    // Slow, natural ~14 breaths/min human cadence (never watery or fast)
    const breath = reduced ? 0 : Math.sin(t * 1.35) * 0.5 + 0.5;
    this.holoMaterial.uniforms.uBreath.value = breath;

    // Natural poised stillness with subtle speaking head tilt/nod emphasis
    const rawTilt = reduced
      ? 0
      : Math.sin(t * 0.42) * 0.35 + targetEnergy * Math.sin(t * 2.4) * 0.45;
    this.holoMaterial.uniforms.uHeadTilt.value = THREE.MathUtils.damp(
      this.holoMaterial.uniforms.uHeadTilt.value,
      rawTilt,
      6.0,
      dt
    );

    // Natural eye blinking
    if (!reduced) {
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.blinkAmount = 1;
        const listenBlink =
        this.state.conversationExpression === 'listening' || this.state.isListening
          ? 2.1
          : 2.6;
      this.blinkTimer = listenBlink + (Math.sin(t * 1.9) + 1) * 1.3;
      }
      this.blinkAmount = Math.max(0, this.blinkAmount - dt * 8.0);
      this.holoMaterial.uniforms.uBlink.value = Math.sin(this.blinkAmount * Math.PI);
    } else {
      this.holoMaterial.uniforms.uBlink.value = 0;
    }

    // Screen touch ripple + sparks decay (compact & gentle)
    if (this.rippleAge < 1.8) {
      this.rippleAge += dt;
      this.screenTouchMaterial.uniforms.uRippleAge.value = this.rippleAge;
    }
    this.touchGlow = THREE.MathUtils.damp(this.touchGlow, 0, 3.6, dt);
    this.holoMaterial.uniforms.uTouchGlow.value = this.touchGlow;

    if (this.burstAge < 0.78) {
      this.burstAge += dt;
      const posAttr = this.burstParticles.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += this.burstVelocities[i] * dt;
        arr[i + 1] += this.burstVelocities[i + 1] * dt;
        arr[i + 2] += this.burstVelocities[i + 2] * dt;
      }
      posAttr.needsUpdate = true;
      this.burstMaterial.opacity = Math.max(0, (1 - this.burstAge / 0.72) * 0.45);
    } else {
      this.burstMaterial.opacity = 0;
    }

    // === 3. EXACT 1:1 SCROLL-SYNCHRONIZED WALKING (STARTS & STOPS IN LOCKSTEP WITH SCREEN SCROLL) ===
    const currentScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    const rawScrollDelta = currentScrollY - this.prevScrollY;
    this.prevScrollY = currentScrollY;

    const absScrollDelta = Math.abs(rawScrollDelta);
    const instantScrollSpeed =
      absScrollDelta > 0.15
        ? Math.min(absScrollDelta / Math.max(dt, 0.008) / 420, 2.4)
        : 0;
    if (absScrollDelta > 0.35) {
      this.scrollWalkDir = rawScrollDelta > 0 ? 1 : -1;
    }
    // Crisp attack on scroll start, clean fast settle the instant scrolling stops!
    const scrollDamp = instantScrollSpeed > this.smoothScrollSpeed ? 18.0 : 14.0;
    this.smoothScrollSpeed = THREE.MathUtils.damp(
      this.smoothScrollSpeed,
      instantScrollSpeed,
      scrollDamp,
      dt
    );

    const maxDocScroll =
      typeof document !== 'undefined'
        ? Math.max(document.documentElement.scrollHeight - window.innerHeight, 1)
        : 1;
    const scrollRatio = THREE.MathUtils.clamp(currentScrollY / maxDocScroll, 0, 1);

    // Grounded lateral position: stays firmly planted while talking, moves intentionally when scrolling or changing sections!
    const scrollShiftX = reduced ? 0 : Math.sin(scrollRatio * Math.PI * 3.0) * 0.032;
    const tunnelDepthPulse = reduced
      ? 0
      : Math.sin(scrollRatio * Math.PI * 6.0) * 0.08;

    const goalWorldX = this.screenXToWorldX(this.state.targetScreenX + scrollShiftX);
    const isTouchingScreen =
      this.state.gesture === 'touchScreen' || this.state.gesture === 'touchPanel';
    const goalWorldZ = isTouchingScreen
      ? Math.max(this.state.targetDepthZ, 0.46)
      : this.state.targetDepthZ + tunnelDepthPulse;

    const dxToGoal = goalWorldX - this.smoothWorldX;
    const dzToGoal = goalWorldZ - this.smoothWorldZ;
    const lateralDist = Math.hypot(dxToGoal, dzToGoal);

    const dragDamp = this.isDraggingAvatar ? 15.0 : 3.2;
    const prevX = this.smoothWorldX;
    this.smoothWorldX = THREE.MathUtils.damp(this.smoothWorldX, goalWorldX, dragDamp, dt);
    this.smoothWorldZ = THREE.MathUtils.damp(this.smoothWorldZ, goalWorldZ, 3.0, dt);
    this.stageGroup.position.x = this.smoothWorldX;
    this.stageGroup.position.z = this.smoothWorldZ;

    const frameLateralDx = this.smoothWorldX - prevX;
    const lateralSpeed = Math.abs(frameLateralDx) / Math.max(dt, 0.008);

    // Strictly driven by real screen scroll or actual lateral footsteps across the screen
    const isActuallyScrolling = this.smoothScrollSpeed > 0.045;
    const isActuallyCrossing = !this.isDraggingAvatar && lateralDist > 0.12 && lateralSpeed > 0.18;
    const isActivelyWalking =
      !reduced &&
      !this.isDraggingAvatar &&
      this.arrivalProgress > 0.2 &&
      (isActuallyScrolling || isActuallyCrossing || this.state.gesture === 'walk');

    const targetWalkBlend = isActivelyWalking
      ? THREE.MathUtils.clamp(
          Math.max(
            this.smoothScrollSpeed * 1.35,
            isActuallyCrossing ? Math.min(lateralSpeed * 0.9, 1.0) : 0,
            this.state.gesture === 'walk' && absScrollDelta > 0.15 ? 0.65 : 0
          ),
          0.18,
          1.0
        )
      : 0;

    // Fast plant when scroll halts so her legs never keep pedaling after the page stops!
    const walkBlendDamp = targetWalkBlend > this.walkBlend ? 14.0 : 12.5;
    this.walkBlend = THREE.MathUtils.damp(this.walkBlend, targetWalkBlend, walkBlendDamp, dt);

    // Advance walking stride STRICTLY in lockstep with real scrolled pixels (1 full stride per ~210px)
    // or actual horizontal travel — ZERO fake time-only stepping when stationary!
    if (absScrollDelta > 0.15) {
      const scrollStepRadians = THREE.MathUtils.clamp(rawScrollDelta * 0.030, -0.46, 0.46);
      this.walkPhase += scrollStepRadians;
    } else if (isActuallyCrossing) {
      const crossStep = THREE.MathUtils.clamp(
        Math.abs(frameLateralDx) * 14.5 * (frameLateralDx >= 0 ? 1 : -1),
        -0.36,
        0.36
      );
      this.walkPhase += crossStep;
    } else if (this.walkBlend < 0.12) {
      // Gently settle legs to flat-footed planted stance (multiple of PI) whenever stopped
      const nearestStance = Math.round(this.walkPhase / Math.PI) * Math.PI;
      this.walkPhase = THREE.MathUtils.damp(this.walkPhase, nearestStance, 10.0, dt);
    }

    this.holoMaterial.uniforms.uWalkBlend.value = this.walkBlend;
    this.holoMaterial.uniforms.uWalkPhase.value = this.walkPhase;
    this.holoMaterial.uniforms.uWalkDir.value = this.scrollWalkDir;

    // Sync horizontal facing direction so Daisy always faces/points forward toward the target element
    this.facingSign = this.state.facingRight ? -1 : 1;
    this.holoPlane.scale.x = this.facingSign;
    this.stageGroup.updateMatrixWorld(true);

    // === 4. MULTI-ANGLE 3D POSE SELECTION, NATURAL HEAD/BODY TURNS & PRESENTER LASER BEAM ===
    this.headAnchor.getWorldPosition(this.tmpVec3A);
    this.tmpVec3B.copy(this.tmpVec3A).project(this.camera);
    const headUvX = (this.tmpVec3B.x + 1) * 0.5;
    const headUvY = (this.tmpVec3B.y + 1) * 0.5;

    // Project Daisy's exact outstretched index fingertip into viewport UV space
    this.fingerTipAnchor.getWorldPosition(this.tmpVec3A);
    this.tmpVec3B.copy(this.tmpVec3A).project(this.camera);
    const fingerUvX = THREE.MathUtils.clamp((this.tmpVec3B.x + 1) * 0.5, 0.02, 0.98);
    const fingerUvY = THREE.MathUtils.clamp((this.tmpVec3B.y + 1) * 0.5, 0.02, 0.98);

    // Hard geometric guard: laser ONLY fires when target is cleanly IN FRONT of her extended fingertip
    const armDirX = fingerUvX - headUvX;
    const beamDirX = this.pointTarget.screenU - fingerUvX;
    const targetIsInFrontOfFinger =
      (armDirX < -0.008 && beamDirX <= 0.015) ||
      (armDirX > 0.008 && beamDirX >= -0.015);

    const isWalkingPose =
      !this.isDraggingAvatar &&
      (this.smoothScrollSpeed > 0.14 || (isActuallyCrossing && lateralDist > 0.22));

    // Resolve true multi-angle 3D pose so she turns her head or whole body naturally with ZERO neck warping!
    const basePose: PoseKey = resolvePoseKey(
      this.state.isListening ? 'listen' : this.state.gesture,
      isWalkingPose
    );
    let desiredPose: PoseKey = basePose;
    let isUrgentPoseChange = isWalkingPose || this.state.isListening || basePose === 'touch';

    if (!reduced && !isWalkingPose && !this.state.isListening) {
      if (desiredPose === 'point') {
        isUrgentPoseChange =
          this.targetPose !== 'point' &&
          this.targetPose !== 'pointLook' &&
          this.targetPose !== 'sidewaysPoint';
        if (this.state.pointLookStyle === 'sidewaysLook') {
          // Entire body genuinely turned 45 degrees sideways pointing & looking right at what she's describing!
          desiredPose = 'sidewaysPoint';
        } else {
          // Turns head naturally right toward the laser target, glancing briefly back at visitor every ~9s
          const briefCheckVisitor = Math.sin(t * 0.68) > 0.86;
          desiredPose = briefCheckVisitor ? 'point' : 'pointLook';
        }
      } else if (
        this.tapLookRemaining > 0 &&
        (desiredPose === 'welcome' || desiredPose === 'present' || desiredPose === 'listen')
      ) {
        // Visitor tapped somewhere on screen -> turn head naturally to look there WITHOUT walking!
        const tapDeltaX = this.tapLookUvX - headUvX;
        if (Math.abs(tapDeltaX) > 0.08) {
          const wantWorldLeft = tapDeltaX < 0;
          const wantLocalLeft = this.facingSign > 0 ? wantWorldLeft : !wantWorldLeft;
          desiredPose = wantLocalLeft ? 'lookLeft' : 'lookRight';
          isUrgentPoseChange = true;
        }
      } else if (
        this.waveRemaining <= 0 &&
        (desiredPose === 'welcome' || desiredPose === 'present' || desiredPose === 'listen')
      ) {
        const pointerUvX = (this.state.pointerNdcX + 1) * 0.5;
        const hasActivePointer =
          Math.abs(this.state.pointerNdcX) > 0.015 ||
          Math.abs(this.state.pointerNdcY) > 0.015;
        const pointerDeltaX = pointerUvX - headUvX;
        const alreadyLookingSide =
          this.targetPose === 'lookLeft' || this.targetPose === 'lookRight';
        const gazeThreshold = alreadyLookingSide ? 0.16 : 0.28;

        if (hasActivePointer && Math.abs(pointerDeltaX) > gazeThreshold && !this.state.isSpeaking) {
          // Standing in place: naturally turns her head to look at the area of the screen the visitor is exploring
          const wantWorldLeft = pointerDeltaX < 0;
          const wantLocalLeft = this.facingSign > 0 ? wantWorldLeft : !wantWorldLeft;
          desiredPose = wantLocalLeft ? 'lookLeft' : 'lookRight';
        } else if (this.state.isIdle && !this.state.isSpeaking) {
          // Lifelike standing observation: naturally looks over at the page content, then back at the visitor, without moving her feet
          const idleCycle = Math.sin(t * 0.30);
          if (idleCycle > 0.48) {
            const pageCenterIsLeft = headUvX > 0.5;
            const wantLocalLeft = this.facingSign > 0 ? pageCenterIsLeft : !pageCenterIsLeft;
            desiredPose = wantLocalLeft ? 'lookLeft' : 'lookRight';
          }
        } else if (this.state.isSpeaking && desiredPose === 'present') {
          // While presenting a section without the laser, periodically glance toward the page content and back
          const glanceAtPage = Math.sin(t * 0.46) > 0.62;
          if (glanceAtPage) {
            const pageCenterIsLeft = headUvX > 0.5;
            const wantLocalLeft = this.facingSign > 0 ? pageCenterIsLeft : !pageCenterIsLeft;
            desiredPose = wantLocalLeft ? 'lookLeft' : 'lookRight';
          }
        }
      }
    }

    this.transitionPose(desiredPose, isUrgentPoseChange);

    const isPointingPose =
      this.targetPose === 'point' ||
      this.targetPose === 'pointLook' ||
      this.targetPose === 'sidewaysPoint';

    const isActivelyPointing =
      !reduced &&
      this.arrivalProgress > 0.8 &&
      this.pointTarget.active &&
      targetIsInFrontOfFinger &&
      isPointingPose &&
      this.poseBlend > 0.35 &&
      this.walkBlend < 0.26;

    this.smoothTargetU = THREE.MathUtils.damp(
      this.smoothTargetU,
      THREE.MathUtils.clamp(this.pointTarget.screenU, 0.04, 0.96),
      10.0,
      dt
    );
    this.smoothTargetV = THREE.MathUtils.damp(
      this.smoothTargetV,
      THREE.MathUtils.clamp(this.pointTarget.screenV, 0.08, 0.92),
      10.0,
      dt
    );
    this.pointerAlpha = THREE.MathUtils.damp(
      this.pointerAlpha,
      isActivelyPointing ? 1.0 : 0.0,
      isActivelyPointing ? 7.5 : 13.0,
      dt
    );

    this.pointerBeamMaterial.uniforms.uTime.value = t;
    this.pointerBeamMaterial.uniforms.uFingerUv.value.set(fingerUvX, fingerUvY);
    this.pointerBeamMaterial.uniforms.uTargetUv.value.set(
      this.smoothTargetU,
      this.smoothTargetV
    );
    this.pointerBeamMaterial.uniforms.uPointerAlpha.value = this.pointerAlpha;
    this.pointerBeamMaterial.uniforms.uVocalEnergy.value =
      this.holoMaterial.uniforms.uVocalEnergy.value;

    const wantSideways =
      isActivelyPointing && this.state.pointLookStyle === 'sidewaysLook';
    this.smoothSidewaysBlend = THREE.MathUtils.damp(
      this.smoothSidewaysBlend,
      wantSideways ? 1.0 : 0.0,
      4.5,
      dt
    );

    // Subtle iris/vertical gaze tracking (never shears the neck!)
    let desiredLookX = 0;
    let desiredLookY = 0;

    if (this.tapLookRemaining > 0) {
      this.tapLookRemaining = Math.max(0, this.tapLookRemaining - dt);
      desiredLookX = THREE.MathUtils.clamp((this.tapLookUvX - headUvX) * 1.4, -0.65, 0.65);
      desiredLookY = THREE.MathUtils.clamp((this.tapLookUvY - headUvY) * 1.3, -0.5, 0.5);
    } else if (!reduced) {
      const pointerUvX = (this.state.pointerNdcX + 1) * 0.5;
      const pointerUvY = (-this.state.pointerNdcY + 1) * 0.5;
      if (isActivelyPointing) {
        desiredLookX = -0.35 * this.facingSign;
        desiredLookY = THREE.MathUtils.clamp((this.smoothTargetV - headUvY) * 1.2, -0.45, 0.4);
      } else if (this.waveRemaining > 0) {
        desiredLookX = 0.0;
        desiredLookY = 0.06;
      } else if (this.state.presenceActive) {
        desiredLookX = THREE.MathUtils.clamp(this.state.presenceLookX ?? 0, -0.55, 0.55);
        desiredLookY = THREE.MathUtils.clamp(this.state.presenceLookY ?? 0, -0.35, 0.35);
      } else {
        desiredLookX = THREE.MathUtils.clamp((pointerUvX - headUvX) * 0.45, -0.35, 0.35);
        desiredLookY = THREE.MathUtils.clamp((pointerUvY - headUvY) * 0.3, -0.25, 0.25);
      }
    }

    const lookDamp = this.tapLookRemaining > 0 ? 7.5 : this.state.presenceActive ? 3.2 : 4.5;
    this.smoothLookX = THREE.MathUtils.damp(this.smoothLookX, desiredLookX, lookDamp, dt);
    this.smoothLookY = THREE.MathUtils.damp(this.smoothLookY, desiredLookY, lookDamp, dt);
    this.holoMaterial.uniforms.uLookX.value = this.smoothLookX * this.facingSign;
    this.holoMaterial.uniforms.uLookY.value = this.smoothLookY;

    // Graceful 3D whole-body perspective turn complementing the true multi-angle 3D portraits
    // (gentle natural angles so the hologram has genuine 3D spatial presence without distorting!)
    const walkDirectionYaw =
      lateralDist > 0.1
        ? THREE.MathUtils.clamp(dxToGoal * 0.26, -0.24, 0.24)
        : 0;
    const tapBodyYaw =
      this.tapLookRemaining > 0
        ? this.smoothLookX * 0.18
        : this.smoothLookX * 0.06;
    const tapBodyPitch =
      this.tapLookRemaining > 0 ? -this.smoothLookY * 0.06 : -this.smoothLookY * 0.025;

    const pointBodyTurn = isActivelyPointing
      ? THREE.MathUtils.lerp(0.14, 0.26, this.smoothSidewaysBlend)
      : this.targetPose === 'lookLeft'
      ? 0.12
      : this.targetPose === 'lookRight'
      ? -0.12
      : this.state.gesture === 'listen'
      ? 0.06
      : 0.03;
    const baseYaw = -pointBodyTurn * this.facingSign;

    const pointPitch = isActivelyPointing
      ? THREE.MathUtils.clamp((0.56 - this.smoothTargetV) * 0.10, -0.06, 0.06)
      : 0;
    // Double-frequency natural heel-strike bounce synced strictly to walkPhase & walkBlend
    const walkBobY = this.walkBlend * Math.abs(Math.sin(this.walkPhase)) * 0.044;
    const walkForwardLean = this.walkBlend * 0.044 * this.scrollWalkDir;
    const speakPitchNod = reduced ? 0 : targetEnergy * Math.sin(t * 3.8) * 0.015;
    const idleWeightShift =
      !reduced && this.state.isIdle && !this.state.isSpeaking
        ? Math.sin(t * 0.28) * 0.042
        : Math.sin(t * 0.34) * 0.02;
    const waveTurn = wavePulse * 0.10;
    const walkShoulderRoll = this.walkBlend * Math.sin(this.walkPhase) * 0.024;

    this.holoRigGroup.position.y = THREE.MathUtils.damp(
      this.holoRigGroup.position.y,
      walkBobY,
      14.0,
      dt
    );
    this.holoRigGroup.rotation.y = THREE.MathUtils.damp(
      this.holoRigGroup.rotation.y,
      baseYaw + walkDirectionYaw + tapBodyYaw + (reduced ? 0 : idleWeightShift) + waveTurn,
      4.5,
      dt
    );
    this.holoRigGroup.rotation.x = THREE.MathUtils.damp(
      this.holoRigGroup.rotation.x,
      (isTouchingScreen ? 0.04 : 0) +
        walkForwardLean +
        tapBodyPitch +
        speakPitchNod +
        pointPitch -
        wavePulse * 0.028,
      6.0,
      dt
    );
    this.holoRigGroup.rotation.z = THREE.MathUtils.damp(
      this.holoRigGroup.rotation.z,
      walkShoulderRoll + (this.state.isListening ? Math.sin(t * 1.4) * 0.01 : 0),
      6.5,
      dt
    );

    // === 5. NATURAL SPRING-DAMPED HAIR BOUNCE & SWAY MATCHED TO EVERY MOVEMENT ===
    if (!reduced) {
      const safeDt = Math.max(dt, 0.004);
      const rigVelX = (this.smoothWorldX - this.prevWorldX) / safeDt;
      const rigVelY = (this.holoRigGroup.position.y - this.prevRigY) / safeDt;
      const rigYawVel = (this.holoRigGroup.rotation.y - this.prevRigYaw) / safeDt;
      const headLookVelX = (this.smoothLookX - this.prevHeadLookX) / safeDt;

      this.prevWorldX = this.smoothWorldX;
      this.prevRigY = this.holoRigGroup.position.y;
      this.prevRigYaw = this.holoRigGroup.rotation.y;
      this.prevHeadLookX = this.smoothLookX;

      // Inertial impulses: hair trails opposite to body/head lateral motion & bounces opposite to vertical footsteps!
      const impulseX =
        (-rigVelX * 0.55 - rigYawVel * 0.85 - headLookVelX * 0.42) * this.facingSign +
        this.walkBlend * Math.sin(this.walkPhase) * 0.35;
      // Footstep bounce + subtle speech nod + gentle scroll breeze
      const impulseY =
        -rigVelY * 3.8 -
        this.walkBlend * Math.cos(this.walkPhase * 2.0) * 0.85 -
        targetEnergy * Math.sin(t * 3.8) * 0.22;

      const stiffnessX = 52.0;
      const dampingX = 6.8;
      const stiffnessY = 64.0;
      const dampingY = 7.4;

      this.hairVelX += (impulseX * 14.0 - stiffnessX * this.hairPosX - dampingX * this.hairVelX) * safeDt;
      this.hairPosX = THREE.MathUtils.clamp(this.hairPosX + this.hairVelX * safeDt, -1.15, 1.15);

      this.hairVelY += (impulseY * 14.0 - stiffnessY * this.hairPosY - dampingY * this.hairVelY) * safeDt;
      this.hairPosY = THREE.MathUtils.clamp(this.hairPosY + this.hairVelY * safeDt, -1.15, 1.15);

      const targetFlutter = THREE.MathUtils.clamp(
        this.walkBlend * 0.85 +
          Math.abs(rigVelX) * 0.35 +
          Math.abs(rigYawVel) * 0.5 +
          Math.abs(headLookVelX) * 0.35 +
          targetEnergy * 0.25,
        0,
        1.25
      );
      this.hairFlutter = THREE.MathUtils.damp(this.hairFlutter, targetFlutter, 6.5, dt);

      this.holoMaterial.uniforms.uHairMotion.value.set(this.hairPosX, this.hairPosY);
      this.holoMaterial.uniforms.uHairFlutter.value = this.hairFlutter;
    } else {
      this.holoMaterial.uniforms.uHairMotion.value.set(0, 0);
      this.holoMaterial.uniforms.uHairFlutter.value = 0;
    }

    if (!reduced) {
      const ringBoost = 1 + this.smoothScrollSpeed * 1.4 + (this.state.isListening ? 0.8 : 0);
      this.floorOuterRing.rotation.z += dt * 0.28 * ringBoost * this.scrollWalkDir;
      this.floorMidRing.rotation.z -= dt * 0.62 * ringBoost;
      this.floorInnerRing.rotation.z += dt * 0.48 * ringBoost;

      const particleRiseSpeed = !wantVisible && this.arrivalProgress > 0.02 ? 0.68 : 0.19;
      const posAttr = this.particles.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const baseY = this.particleBasePositions[i + 1];
        arr[i] = this.particleBasePositions[i] + Math.sin(t * 0.8 + i) * 0.028;
        arr[i + 1] = (baseY + t * particleRiseSpeed) % 2.04;
        arr[i + 2] = this.particleBasePositions[i + 2] + Math.cos(t * 0.72 + i) * 0.028;
      }
      posAttr.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
  }

  private scheduleNextSoftwareFrame(): void {
    const gl = this.renderer.getContext();
    const isWebGL2 =
      typeof WebGL2RenderingContext !== 'undefined' &&
      gl instanceof WebGL2RenderingContext;

    const schedulePause = () => {
      if (this.disposed || this.contextLost) return;
      this.timeoutId = window.setTimeout(() => {
        if (this.disposed || this.contextLost) return;
        this.rafId = window.requestAnimationFrame(this.tick);
      }, 80);
    };

    if (isWebGL2) {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (sync) {
        gl.flush();
        const poll = () => {
          if (this.disposed || this.contextLost) {
            gl.deleteSync(sync);
            return;
          }
          const status = gl.clientWaitSync(sync, 0, 0);
          if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
            gl.deleteSync(sync);
            schedulePause();
          } else {
            this.timeoutId = window.setTimeout(poll, 16);
          }
        };
        poll();
        return;
      }
    }

    schedulePause();
  }

  private readonly tick = (timestamp: number): void => {
    if (this.disposed || this.contextLost) return;

    const dt =
      this.lastTimestamp === 0
        ? 0.016
        : Math.min((timestamp - this.lastTimestamp) / 1000, 0.08);
    this.lastTimestamp = timestamp;

    this.updateFrame(dt);

    if (this.isSoftwareGl) {
      this.scheduleNextSoftwareFrame();
    } else {
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  };

  private startLoop(): void {
    if (this.disposed || this.contextLost) return;
    this.lastTimestamp = 0;
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.timeoutId !== null) {
      window.clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopLoop();
    this.resizeObserver.disconnect();

    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.handleContextLostBound
    );
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestoredBound
    );

    Object.values(this.textures).forEach((tex) => tex.dispose());

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
