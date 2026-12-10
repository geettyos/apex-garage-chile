'use client';

import dynamic from 'next/dynamic';

// El simulador usa localStorage, Web Audio y canvas: se renderiza sólo en el navegador.
const Simulator = dynamic(() => import('@/components/Simulator'), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen items-center justify-center font-mono text-sm text-cyan-400">
      INICIALIZANDO TELEMETRÍA…
    </div>
  ),
});

export default function Page() {
  return <Simulator />;
}
