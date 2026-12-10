'use client';

/* Íconos técnicos propios (SVG) para cada herramienta: sin dependencias externas. */
import type { ToolId } from '@/types/simulator';

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export function ToolIcon({ id, size = 22 }: { id: ToolId; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24' };
  switch (id) {
    case 'hand':
      return (
        <svg {...common} {...S}>
          <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12" />
          <path d="M11 11.5V4a1.5 1.5 0 0 1 3 0v7.5" />
          <path d="M14 11.5V5.5a1.5 1.5 0 0 1 3 0V13" />
          <path d="M17 9.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.5a6 6 0 0 1-4.6-2.2L4.6 15.8a1.5 1.5 0 0 1 2.3-1.9L8 15" />
        </svg>
      );
    case 'impact':
      return (
        <svg {...common} {...S}>
          <rect x="3" y="6" width="11" height="7" rx="2" />
          <path d="M14 8h3v3h-3M17 9.5h3" />
          <path d="M6 13l-1.5 7h5L11 13" />
          <path d="M20 7.5l1.5-1M20 11.5l1.5 1" />
        </svg>
      );
    case 'ratchet':
      return (
        <svg {...common} {...S}>
          <circle cx="7" cy="7" r="4" />
          <circle cx="7" cy="7" r="1.6" />
          <path d="M10 10l10 10" />
          <path d="M18.5 21.5l3-3" />
        </svg>
      );
    case 'wrench':
      return (
        <svg {...common} {...S}>
          <path d="M4 7.5a3.5 3.5 0 1 0 5-3l-1.5 2.2-1.8-.2-.5-1.7" />
          <path d="M8.5 9.5l7 7" />
          <circle cx="17.5" cy="18.5" r="3" />
          <circle cx="17.5" cy="18.5" r="1.2" />
        </svg>
      );
    case 'torque':
      return (
        <svg {...common} {...S}>
          <circle cx="6" cy="18" r="3" />
          <path d="M8 16L19 5" />
          <path d="M14 8.5l2.5 2.5" />
          <path d="M17 3l4 4" />
          <path d="M11 5.5a4 4 0 0 1 2-1" />
        </svg>
      );
    case 'vernier':
      return (
        <svg {...common} {...S}>
          <path d="M3 4h18v4H3z" />
          <path d="M6 8v12M10 8v8" />
          <path d="M5 4v2M8 4v2M11 4v2M14 4v2M17 4v2" />
          <rect x="13" y="8" width="6" height="5" rx="1" />
        </svg>
      );
    case 'bleedKit':
      return (
        <svg {...common} {...S}>
          <path d="M5 3v5c0 3 4 3 4 6v1" />
          <rect x="6" y="15" width="10" height="7" rx="2" />
          <path d="M8 18h6" />
          <circle cx="12" cy="11" r="0.8" />
          <circle cx="14" cy="9" r="0.6" />
        </svg>
      );
    case 'dot4':
      return (
        <svg {...common} {...S}>
          <path d="M8 3h6v3l3 3v12H5V9l3-3z" />
          <path d="M8 14h6M8 17h4" />
        </svg>
      );
    case 'oil':
      return (
        <svg {...common} {...S}>
          <path d="M4 9h9l3-3h3v3l-3 2v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
          <path d="M7 6h4v3H7z" />
          <path d="M9 13c-1 1.4-1.5 2.3-1.5 3a1.5 1.5 0 0 0 3 0c0-.7-.5-1.6-1.5-3z" />
        </svg>
      );
    case 'cleaner':
      return (
        <svg {...common} {...S}>
          <rect x="7" y="9" width="8" height="12" rx="2" />
          <path d="M9 9V6h4v3" />
          <path d="M13 6h3l1 1.5" />
          <path d="M19 4.5l2-1M19.5 7h2.2M19 9.5l2 1" />
        </svg>
      );
    case 'tape':
      return (
        <svg {...common} {...S}>
          <circle cx="10" cy="12" r="7" />
          <circle cx="10" cy="12" r="2.8" />
          <path d="M17 12h5v4h-5" />
        </svg>
      );
    case 'scanner':
      return (
        <svg {...common} {...S}>
          <rect x="4" y="2" width="16" height="20" rx="3" />
          <rect x="7" y="5" width="10" height="7" rx="1" />
          <path d="M8 16h2M14 16h2M8 19h8" />
        </svg>
      );
    case 'multimeter':
      return (
        <svg {...common} {...S}>
          <rect x="5" y="2" width="14" height="20" rx="3" />
          <rect x="8" y="5" width="8" height="4" rx="1" />
          <circle cx="12" cy="14" r="3" />
          <path d="M12 14l1.8-1.6" />
          <path d="M9 19.5h.01M15 19.5h.01" />
        </svg>
      );
    case 'scope':
      return (
        <svg {...common} {...S}>
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="M4 14h3l2-6 3 9 2-5 2 2h4" />
        </svg>
      );
    case 'compression':
      return (
        <svg {...common} {...S}>
          <circle cx="9" cy="9" r="6" />
          <path d="M9 9l3-2.5" />
          <path d="M13.5 13.5l6.5 6.5" />
          <path d="M18 22l4-4" />
        </svg>
      );
    case 'fuelGauge':
      return (
        <svg {...common} {...S}>
          <path d="M4 16a8 8 0 1 1 16 0" />
          <path d="M12 16l3.5-5" />
          <path d="M12 16v5" />
          <path d="M9 21h6" />
        </svg>
      );
  }
}
