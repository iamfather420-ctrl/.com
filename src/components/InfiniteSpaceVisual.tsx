export function InfiniteSpaceVisual() {
  return (
    <div
      className="relative mx-auto flex aspect-square w-full max-w-[220px] items-center justify-center select-none"
      aria-hidden="true"
    >
      {/* Subtle radial depth behind geometric rings */}
      <div className="pointer-events-none absolute inset-6 rounded-full bg-[radial-gradient(circle_at_center,rgba(37,99,235,0.18)_0%,rgba(6,182,212,0.06)_45%,transparent_72%)]" />

      <svg
        viewBox="0 0 420 420"
        className="relative h-full w-full overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="solvex-ring-blue" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#06B6D4" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#1E293B" stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id="solvex-ring-cyan" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.8" />
            <stop offset="55%" stopColor="#2563EB" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0.1" />
          </linearGradient>
        </defs>

        {/* Outer coordinate crosshair */}
        <line x1="210" y1="14" x2="210" y2="406" stroke="rgba(148,163,184,0.14)" strokeWidth="1" />
        <line x1="14" y1="210" x2="406" y2="210" stroke="rgba(148,163,184,0.14)" strokeWidth="1" />

        {/* Static precision framing circles */}
        <circle cx="210" cy="210" r="186" stroke="rgba(148,163,184,0.16)" strokeWidth="1" />
        <circle cx="210" cy="210" r="142" stroke="rgba(148,163,184,0.12)" strokeWidth="1" strokeDasharray="3 7" />

        {/* Slow orbital ring 1 */}
        <g className="origin-center animate-orbit-slow" style={{ transformOrigin: '210px 210px' }}>
          <ellipse
            cx="210"
            cy="210"
            rx="172"
            ry="104"
            transform="rotate(-24 210 210)"
            stroke="url(#solvex-ring-blue)"
            strokeWidth="1.25"
          />
          <circle cx="364" cy="142" r="3.5" fill="#22D3EE" />
          <circle cx="56" cy="278" r="2.5" fill="#3B82F6" />
        </g>

        {/* Reverse orbital ring 2 */}
        <g className="origin-center animate-orbit-reverse" style={{ transformOrigin: '210px 210px' }}>
          <ellipse
            cx="210"
            cy="210"
            rx="156"
            ry="88"
            transform="rotate(36 210 210)"
            stroke="url(#solvex-ring-cyan)"
            strokeWidth="1.25"
          />
          <circle cx="336" cy="302" r="3" fill="#3B82F6" />
        </g>

        {/* Recursive nested geometric prisms */}
        <polygon
          points="210,74 328,142 328,278 210,346 92,278 92,142"
          stroke="rgba(148,163,184,0.22)"
          strokeWidth="1"
          fill="rgba(10,13,18,0.35)"
        />
        <polygon
          points="210,114 293,162 293,258 210,306 127,258 127,162"
          stroke="rgba(34,211,238,0.45)"
          strokeWidth="1.2"
          fill="rgba(15,23,42,0.4)"
        />
        <polygon
          points="210,152 260,210 210,268 160,210"
          stroke="#3B82F6"
          strokeWidth="1.5"
          fill="rgba(37,99,235,0.12)"
        />

        {/* Structural connecting vectors */}
        <line x1="210" y1="74" x2="210" y2="152" stroke="rgba(34,211,238,0.28)" strokeWidth="1" />
        <line x1="210" y1="268" x2="210" y2="346" stroke="rgba(34,211,238,0.28)" strokeWidth="1" />
        <line x1="92" y1="142" x2="160" y2="210" stroke="rgba(59,130,246,0.25)" strokeWidth="1" />
        <line x1="328" y1="278" x2="260" y2="210" stroke="rgba(59,130,246,0.25)" strokeWidth="1" />

        {/* Central focal origin */}
        <circle cx="210" cy="210" r="14" stroke="rgba(34,211,238,0.6)" strokeWidth="1.25" fill="#050608" />
        <circle cx="210" cy="210" r="4" fill="#F8FAFC" />
      </svg>
    </div>
  );
}
