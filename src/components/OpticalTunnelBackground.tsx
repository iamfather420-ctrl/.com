import { useEffect, useRef } from 'react';

const TUNNEL_BG_ONE = '/assets/aistudio/tunnel-outer.webp';
const TUNNEL_BG_TWO = '/assets/aistudio/tunnel-inner.webp';

const LAYER_CONFIGS = [
  { id: 'outer-base', src: TUNNEL_BG_ONE, alt: 'Metallic diamond tunnel outer depth layer', phaseOffset: 0.0, isSecondary: false },
  { id: 'ring-1', src: TUNNEL_BG_TWO, alt: 'Illuminated corridor depth layer one', phaseOffset: 0.25, isSecondary: true },
  { id: 'ring-2', src: TUNNEL_BG_ONE, alt: 'Metallic diamond tunnel depth layer two', phaseOffset: 0.5, isSecondary: false },
  { id: 'ring-3', src: TUNNEL_BG_TWO, alt: 'Illuminated corridor depth layer three', phaseOffset: 0.75, isSecondary: true },
  { id: 'ring-4', src: TUNNEL_BG_ONE, alt: 'Metallic diamond tunnel inner depth layer', phaseOffset: 0.125, isSecondary: false },
] as const;

export function OpticalTunnelBackground() {
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const baseBackdropRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;

    const applyFrame = () => {
      rafId = 0;
      const scrollY = window.scrollY || 0;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const scrollProgress = Math.min(1, Math.max(0, scrollY / maxScroll));

      // Continuous sinusoidal in-and-out breathing pulse driven directly by scroll position
      // Cycles smoothly in -> out -> in -> out every ~420px of scrolling
      const primaryWave = Math.sin(scrollY * 0.0075);
      const counterWave = Math.cos(scrollY * 0.0075);

      if (baseBackdropRef.current) {
        const baseScale = reducedMotionQuery.matches
          ? 1.04
          : 1.08 + primaryWave * 0.08;
        baseBackdropRef.current.style.transform = `translate3d(0, 0, 0) scale(${baseScale.toFixed(4)})`;
      }

      LAYER_CONFIGS.forEach((layer, idx) => {
        const el = layerRefs.current[idx];
        if (!el) return;

        if (reducedMotionQuery.matches) {
          const staticScale = 1.0 - idx * 0.09;
          el.style.transform = `translate3d(0, 0, 0) scale(${staticScale.toFixed(3)})`;
          el.style.opacity = idx === 0 ? '0.68' : '0.28';
          return;
        }

        // Repeating ping-pong in-and-out depth cycle for each stacked tunnel layer
        const cycleSpeed = 0.00165;
        const rawPhase = (scrollY * cycleSpeed + layer.phaseOffset) % 1;
        // Triangle ping-pong wave 0 -> 1 -> 0 so layers expand outward and pull back inward continuously
        const pingPong = rawPhase < 0.5 ? rawPhase * 2 : (1 - rawPhase) * 2;
        const smoothInOut = 0.5 - 0.5 * Math.cos(pingPong * Math.PI);

        // Alternate in-and-out scale opposition between even/odd layers for strong optical illusion depth
        const directionBias = idx % 2 === 0 ? primaryWave : -counterWave;
        const scale = 0.64 + smoothInOut * 0.78 + directionBias * 0.07;

        // Smooth opacity envelope that peaks mid-depth and alternates between Image 1 & Image 2 down the page
        const depthBell = Math.sin(pingPong * Math.PI);
        const sectionMix = layer.isSecondary
          ? 0.34 + 0.36 * (0.5 - 0.5 * Math.cos(scrollProgress * Math.PI * 3))
          : 0.36 + 0.34 * (0.5 + 0.5 * Math.cos(scrollProgress * Math.PI * 3));

        const opacity = Math.max(0.12, Math.min(0.76, depthBell * sectionMix + 0.14));

        el.style.transform = `translate3d(0, 0, 0) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
      });
    };

    const scheduleFrame = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyFrame);
      }
    };

    applyFrame();
    window.addEventListener('scroll', scheduleFrame, { passive: true });
    window.addEventListener('resize', scheduleFrame, { passive: true });
    reducedMotionQuery.addEventListener('change', scheduleFrame);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleFrame);
      window.removeEventListener('resize', scheduleFrame);
      reducedMotionQuery.removeEventListener('change', scheduleFrame);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#050608]"
    >
      {/* Full-viewport base corridor wall that breathes opposite to the inner recursive layers */}
      <div
        ref={baseBackdropRef}
        className="absolute inset-0 will-change-transform"
        style={{ transform: 'translate3d(0, 0, 0) scale(1.08)' }}
      >
        <img
          src={TUNNEL_BG_ONE}
          alt=""
          referrerPolicy="no-referrer"
          decoding="async"
          fetchPriority="high"
          className="h-full w-full object-cover object-center opacity-70"
        />
      </div>

      {/* Repeating stacked concentric tunnel layers pulsing in and out as you scroll */}
      {LAYER_CONFIGS.map((layer, idx) => (
        <div
          key={layer.id}
          ref={(node) => {
            layerRefs.current[idx] = node;
          }}
          className="absolute inset-0 will-change-transform"
          style={{
            maskImage:
              idx === 0
                ? 'none'
                : 'radial-gradient(ellipse 78% 78% at center, black 46%, transparent 96%)',
            WebkitMaskImage:
              idx === 0
                ? 'none'
                : 'radial-gradient(ellipse 78% 78% at center, black 46%, transparent 96%)',
          }}
        >
          <img
            src={layer.src}
            alt=""
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
            className="h-full w-full object-cover object-center"
          />
        </div>
      ))}

      {/* Calibrated dark atmospheric veil keeping text crisp while preserving strong tunnel visibility */}
      <div className="absolute inset-0 bg-[#050608]/34" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(5,6,8,0.18)_0%,rgba(5,6,8,0.52)_100%)]" />
    </div>
  );
}
