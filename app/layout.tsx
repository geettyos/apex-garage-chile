import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

export const metadata: Metadata = {
  title: 'APEX GARAGE CHILE — Simulador de diagnóstico y autotrónica',
  description:
    'Simulador web de mecánica de patio, frenos, tren delantero y autotrónica con terminología chilena. Escáner OBD2, multímetro, osciloscopio y evaluación técnica.',
};

export const viewport: Viewport = {
  themeColor: '#090D16',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL" className={`${inter.variable} ${mono.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
