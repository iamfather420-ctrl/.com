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
import welcomeImgUrl from '../assets/images/hologram_welcome_1797238716073.jpg';
import pointImgUrl from '../assets/images/hologram_point_1797238781729.jpg';
import touchImgUrl from '../assets/images/hologram_touch_1797238749291.jpg';
import walkImgUrl from '../assets/images/hologram_walk_1797238748851.jpg';

export interface HologramCanvasHandle {
  triggerTouchRipple: (overrideUv?: { u: number; v: number }) => void;
  lookAtScreenTap: (screenU: number, screenV: number) => void;
  setVocalFeatures: (features: VocalFeatures) => void;
  setPointTarget: (target: PointTarget) => void;
  hitTestAvatar: (screenU: number, screenV: number) => boolean;
}

interface HologramCanvasProps {
  state: HologramSceneState;
  ecoMode: boolean;
  onFallbackReason?: (reason: string | null) => void;
}

function selectFallbackPoseUrl(state: HologramSceneState): string {
  if (state.isWalking || state.gesture === 'walk') return walkImgUrl;
  if (state.gesture === 'touchScreen' || state.gesture === 'touchPanel') {
    return touchImgUrl;
  }
  if (state.gesture === 'pointLeft') return pointImgUrl;
  return welcomeImgUrl;
}

/**
 * Full-viewport frameless transparent WebGL stage for Daisy's animated hologram.
 * Exposes tap-to-look, touch-ripple, live DOM pointing, avatar hit-testing, and real-time 60fps vocal lip-sync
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
        hitTestAvatar: (screenU, screenV) => {
          if (sceneRef.current) {
            return sceneRef.current.hitTestAvatar(screenU, screenV);
          }
          // 2D fallback hit box centered on targetScreenX
          return (
            Math.abs(screenU - stateRef.current.targetScreenX) <= 0.12 &&
            screenV >= 0.04 &&
            screenV <= 0.86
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
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
        >
          <img
            src={poseUrl}
            alt=""
            className="absolute bottom-4 h-[62vh] w-auto -translate-x-1/2 object-contain opacity-75 mix-blend-screen select-none transition-all duration-1000 sm:bottom-6 sm:h-[80vh]"
            style={{
              left: `${horizontalPercent}%`,
              transform: `translateX(-50%) ${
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
