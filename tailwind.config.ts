import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        apex: {
          bg: '#090D16',
          panel: '#0E1422',
          orange: '#F97316',
          cyan: '#06B6D4',
          ok: '#10B981',
          crit: '#EF4444',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      keyframes: {
        bubble: {
          '0%': { transform: 'translateY(0)', opacity: '0' },
          '15%': { opacity: '1' },
          '100%': { transform: 'translateY(-60px)', opacity: '0' },
        },
        blink: { '0%,100%': { opacity: '1' }, '50%': { opacity: '0.15' } },
        roadDash: { '0%': { strokeDashoffset: '0' }, '100%': { strokeDashoffset: '-80' } },
      },
      animation: {
        bubble: 'bubble 1.1s ease-out infinite',
        blink: 'blink 0.6s steps(2) infinite',
        roadDash: 'roadDash 0.35s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
