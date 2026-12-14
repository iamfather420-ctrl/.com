import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  HologramHumanScene,
  HologramSceneState,
  isWebGLAvailable,
  PointTarget,
  VocalFeatures,
} from '../hologram/HologramHuman3D';
import welcomeImgUrl from '../assets/images/daisy_avatar_welcome_1797262046733.jpg';
import pointImgUrl from '../assets/images/daisy_avatar_point_1797262071271.jpg';
import pointLookImgUrl from '../assets/images/daisy_point_look_1797269435692.jpg';
import sidewaysPointImgUrl from '../assets/images/daisy_sideways_point_1797269434692.jpg';
import touchImgUrl from '../assets/images/daisy_avatar_touch_1797262072733.jpg';
import walkImgUrl from '../assets/images/daisy_avatar_walk_1797262075476.jpg';
import presentImgUrl from '../assets/images/daisy_avatar_present_1797262075768.jpg';
import listenImgUrl from '../assets/images/daisy_avatar_listen_1797262075387.jpg';

export interface HologramCanvasHandle {
  triggerTouchRipple: (overrideUv?: { u: number; v: number }) => void;
  lookAtScreenTap: (screenU: number, screenV: number) => void;
  setVocalFeatures: (features: VocalFeatures) => void;
  setPointTarget: (target: PointTarget) => void;
  setAvatarScale: (scale: number) => void;
  setAvatarScreenX: (screenX: number) => void;
  setDragging: (dragging: boolean) => void;
  setFacingRight: (facingRight: boolean) => void;
  triggerWelcomeWave: () => void;
  getAvatarCenterUv: () => { u: number; v: number };
  hitTestAvatar: (screenU: number, screenV: number) => boolean;
}

interface HologramCanvasProps {
  state: HologramSceneState;
  ecoMode: boolean;
  onFallbackReason?: (reason: string | null) => void;
}

function selectFallbackPoseUrl(state: HologramSceneState): string {
  if (state.isWalking || state.gesture === 'walk') return walkImgUrl;
  if (state.isListening || state.gesture === 'listen' || state.gesture === 'converse') {
    return listenImgUrl;
  }
  if (state.gesture === 'present') return presentImgUrl;
  if (state.gesture === 'touchScreen' || state.gesture === 'touchPanel') {
    return touchImgUrl;
  }
  if (state.gesture === 'pointLeft') {
    if (state.pointLookStyle === 'sidewaysLook') return sidewaysPointImgUrl;
    if (state.pointLookStyle === 'headTurn') return pointLookImgUrl;
    return pointImgUrl;
  }
  return welcomeImgUrl;
}

/**
 * Full-viewport frameless transparent WebGL stage for Daisy's animated hologram.
 * Exposes tap-to-look, touch-ripple, live DOM pointing, avatar hit-testing,
 * 2-finger pinch-to-scale, drag repositioning, welcome wave, and 60fps vocal lip-sync
 * while remaining pointer-events-none so the SOLVEX page stays 100% interactive beneath her.
 */
export const HologramCanvas = forwardRef<HologramCanvasHandle, HologramCanvasProps>(
  function HologramCanvas({ state, ecoMode, onFallbackReason }, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const sceneRef = useRef<HologramHumanScene | null>(null);
    const stateRef = useRef<HologramSceneState>(state);
    const [webglStatus, setWebglStatus] = useState<'ready' | 'unavailable' | 'lost'>(
      () => (isWebGLAvailable() ? 'ready' : 'unavailable')
    );

    stateRef.current = state;

    const use2DFallback = ecoMode || webglStatus !== 'ready';

    useImperativeHandle(
      ref,
      () => ({
        triggerTouchRipple: (overrideUv) => {
          sceneRef.current?.triggerScreenTouchRipple(overrideUv);
        },
        lookAtScreenTap: (screenU, screenV) => {
          sceneRef.current?.lookAtScreenTap(screenU, screenV);
        },
        setVocalFeatures: (features) => {
          sceneRef.current?.setVocalFeatures(features);
        },
        setPointTarget: (target) => {
          sceneRef.current?.setPointTarget(target);
        },
        setAvatarScale: (scale) => {
          sceneRef.current?.setAvatarScale(scale);
        },
        setAvatarScreenX: (screenX) => {
          sceneRef.current?.setAvatarScreenX(screenX);
        },
        setDragging: (dragging) => {
          sceneRef.current?.setDragging(dragging);
        },
        setFacingRight: (facingRight) => {
          sceneRef.current?.setFacingRight(facingRight);
        },
        triggerWelcomeWave: () => {
          sceneRef.current?.triggerWelcomeWave();
        },
        getAvatarCenterUv: () => {
          if (sceneRef.current) {
            return sceneRef.current.getAvatarCenterUv();
          }
          return { u: stateRef.current.targetScreenX, v: 0.45 };
        },
        hitTestAvatar: (screenU, screenV) => {
          if (sceneRef.current) {
            return sceneRef.current.hitTestAvatar(screenU, screenV);
          }
          const scale = stateRef.current.avatarScale ?? 1.0;
          return (
            Math.abs(screenU - stateRef.current.targetScreenX) <= 0.12 * scale &&
            screenV >= 0.04 &&
            screenV <= Math.min(0.96, 0.86 * scale)
          );
        },
      }),
      []
    );

    useEffect(() => {
      if (ecoMode) {
        onFallbackReason?.('2D Eco Mode');
        return;
      }
      if (webglStatus === 'unavailable') {
        onFallbackReason?.('WebGL unavailable (2D holographic mode)');
        return;
      }
      if (webglStatus === 'lost') {
        onFallbackReason?.('WebGL paused (2D holographic mode)');
        return;
      }
      onFallbackReason?.(null);
    }, [ecoMode, webglStatus, onFallbackReason]);

    useEffect(() => {
      if (use2DFallback || !mountRef.current) {
        return;
      }

      let instance: HologramHumanScene | null = null;
      try {
        instance = new HologramHumanScene(mountRef.current, {
          onContextLost: () => setWebglStatus('lost'),
          onContextRestored: () => setWebglStatus('ready'),
        });
        instance.setState(stateRef.current);
        sceneRef.current = instance;
      } catch {
        setWebglStatus('unavailable');
      }

      return () => {
        if (instance) {
          instance.dispose();
        }
        sceneRef.current = null;
      };
    }, [use2DFallback]);

    useEffect(() => {
      sceneRef.current?.setState(state);
    }, [state]);

    if (use2DFallback) {
      const poseUrl = selectFallbackPoseUrl(state);
      const horizontalPercent = Math.round(state.targetScreenX * 100);
      const userScale = state.avatarScale ?? 1.0;
      const isHidden = state.visible === false;
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
        >
          <img
            src={poseUrl}
            alt=""
            className="absolute bottom-4 h-[62vh] w-auto -translate-x-1/2 object-contain mix-blend-screen select-none transition-all duration-700 sm:bottom-6 sm:h-[80vh]"
            style={{
              left: `${horizontalPercent}%`,
              opacity: isHidden ? 0 : 0.75,
              transform: `translateX(-50%) scaleX(${state.facingRight ? -1 : 1}) scale(${userScale}) ${
                state.isWalking
                  ? 'translateY(-8px) scale(1.02)'
                  : state.gesture === 'touchScreen'
                  ? 'scale(1.06)'
                  : 'scale(1)'
              }`,
            }}
          />
        </div>
      );
    }

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
      >
        <div ref={mountRef} className="h-full w-full" />
      </div>
    );
  }
);
