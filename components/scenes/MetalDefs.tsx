/* Gradientes metálicos, gomas y sombras compartidos por todas las escenas SVG. */
export function MetalDefs() {
  return (
    <defs>
      <linearGradient id="chrome" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#f8fafc" />
        <stop offset="35%" stopColor="#94a3b8" />
        <stop offset="55%" stopColor="#e2e8f0" />
        <stop offset="100%" stopColor="#475569" />
      </linearGradient>
      <linearGradient id="steel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#cbd5e1" />
        <stop offset="45%" stopColor="#64748b" />
        <stop offset="100%" stopColor="#334155" />
      </linearGradient>
      <linearGradient id="darkSteel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#475569" />
        <stop offset="100%" stopColor="#111827" />
      </linearGradient>
      <radialGradient id="rubber" cx="50%" cy="45%" r="55%">
        <stop offset="70%" stopColor="#1f2937" />
        <stop offset="92%" stopColor="#0b0f17" />
        <stop offset="100%" stopColor="#030508" />
      </radialGradient>
      <radialGradient id="rim" cx="40%" cy="35%" r="70%">
        <stop offset="0%" stopColor="#f1f5f9" />
        <stop offset="55%" stopColor="#94a3b8" />
        <stop offset="100%" stopColor="#334155" />
      </radialGradient>
      <radialGradient id="discMetal" cx="45%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#e5e7eb" />
        <stop offset="60%" stopColor="#9ca3af" />
        <stop offset="100%" stopColor="#4b5563" />
      </radialGradient>
      <radialGradient id="discBlue" cx="45%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#c7d2fe" />
        <stop offset="45%" stopColor="#6366f1" stopOpacity={0.6} />
        <stop offset="100%" stopColor="#374151" />
      </radialGradient>
      <radialGradient id="rust" cx="50%" cy="50%" r="50%">
        <stop offset="60%" stopColor="#92400e" stopOpacity={0} />
        <stop offset="100%" stopColor="#92400e" stopOpacity={0.75} />
      </radialGradient>
      <linearGradient id="copperG" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fdba74" />
        <stop offset="50%" stopColor="#c2410c" />
        <stop offset="100%" stopColor="#7c2d12" />
      </linearGradient>
      <linearGradient id="caliperRed" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#f87171" />
        <stop offset="55%" stopColor="#b91c1c" />
        <stop offset="100%" stopColor="#450a0a" />
      </linearGradient>
      <linearGradient id="plastic" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="100%" stopColor="#0f172a" />
      </linearGradient>
      <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#7dd3fc" stopOpacity={0.55} />
        <stop offset="100%" stopColor="#0c4a6e" stopOpacity={0.85} />
      </linearGradient>
      <linearGradient id="fluidAmber" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fde68a" />
        <stop offset="100%" stopColor="#d97706" />
      </linearGradient>
      <linearGradient id="fluidDark" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#92400e" />
        <stop offset="100%" stopColor="#3f1d06" />
      </linearGradient>
      <filter id="softShadow" x="-20%" y="-20%" width="140%" height="160%">
        <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000" floodOpacity="0.55" />
      </filter>
      <filter id="innerShadow">
        <feOffset dx="0" dy="2" />
        <feGaussianBlur stdDeviation="2" result="b" />
        <feComposite operator="out" in="SourceGraphic" in2="b" result="inv" />
        <feFlood floodColor="#000" floodOpacity="0.6" />
        <feComposite operator="in" in2="inv" />
        <feComposite operator="over" in2="SourceGraphic" />
      </filter>
      <pattern id="scoreLines" width="6" height="6" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="2.6" fill="none" stroke="#1f2937" strokeWidth="0.6" opacity="0.7" />
      </pattern>
      <radialGradient id="lamp" cx="50%" cy="0%" r="80%">
        <stop offset="0%" stopColor="#f8fafc" stopOpacity={0.18} />
        <stop offset="100%" stopColor="#f8fafc" stopOpacity={0} />
      </radialGradient>
    </defs>
  );
}

/** Fondo de taller: muro, piso con reflejo y focos cenitales. */
export function GarageBackdrop({ w, h, floorY }: { w: number; h: number; floorY: number }) {
  return (
    <g>
      <defs>
        <linearGradient id="wallG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0b1120" />
          <stop offset="100%" stopColor="#16203a" />
        </linearGradient>
        <linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0b1120" />
        </linearGradient>
      </defs>
      <rect width={w} height={floorY} fill="url(#wallG)" />
      {Array.from({ length: Math.ceil(w / 120) }).map((_, i) => (
        <rect key={i} x={i * 120} y={0} width={118} height={floorY} fill="#ffffff" opacity={0.012} />
      ))}
      <rect y={floorY} width={w} height={h - floorY} fill="url(#floorG)" />
      <path d={`M0 ${floorY} H${w}`} stroke="#FACC15" strokeWidth={3} strokeDasharray="30 18" opacity={0.35} />
      {[0.22, 0.5, 0.78].map((f) => (
        <g key={f}>
          <rect x={w * f - 70} y={0} width={140} height={8} rx={3} fill="#e2e8f0" opacity={0.6} />
          <ellipse cx={w * f} cy={10} rx={260} ry={floorY} fill="url(#lamp)" />
        </g>
      ))}
    </g>
  );
}
