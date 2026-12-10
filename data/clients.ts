/* Clientes chilenos, comunas y utilidades de generación de casos. */
import type { Urgency } from '@/types/simulator';

export const CLIENT_NAMES: { name: string; occupation: string }[] = [
  { name: 'Don Patricio Muñoz', occupation: 'Fletero independiente' },
  { name: 'Sra. Carolina Fuentes', occupation: 'Profesora de básica' },
  { name: 'Javiera Rojas', occupation: 'Conductora de app' },
  { name: 'Don Luis Contreras', occupation: 'Maestro de la construcción' },
  { name: 'Sebastián Araya', occupation: 'Ingeniero en terreno (faena)' },
  { name: 'Marcela Soto', occupation: 'Enfermera de turno' },
  { name: 'Don Hernán Vergara', occupation: 'Jubilado' },
  { name: 'Camila Pizarro', occupation: 'Estudiante universitaria' },
  { name: 'Francisco Tapia', occupation: 'Vendedor en terreno' },
  { name: 'Valentina Morales', occupation: 'Dueña de almacén' },
  { name: 'Don Jorge Sepúlveda', occupation: 'Agricultor' },
  { name: 'Constanza Reyes', occupation: 'Kinesióloga' },
];

export const COMUNAS = ['Maipú', 'La Florida', 'Puente Alto', 'Ñuñoa', 'Quilicura', 'San Bernardo', 'Viña del Mar', 'Concepción', 'Temuco', 'Antofagasta', 'Rancagua', 'Talca', 'La Serena', 'Peñalolén'];

export const COLORS = ['Gris plata', 'Blanco perla', 'Negro', 'Rojo', 'Azul marino', 'Gris grafito', 'Champagne'];

export const URGENCY_NOTES: Record<Urgency, string[]> = {
  baja: ['Lo puedo venir a buscar el fin de semana, sin apuro.', 'Tengo otro auto, así que tranquilo maestro.'],
  media: ['Ojalá me lo tenga para mañana en la tarde.', 'Lo necesito para el viernes, voy a la playa con la familia.'],
  alta: ['Lo necesito pa\' trabajar mañana a primera hora, porfa.', 'Es mi herramienta de trabajo, cada día parado es plata perdida.'],
};

const CONSONANTS = 'BCDFGHJKLPRSTVWXYZ';
export const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
export const randInt = (a: number, b: number) => Math.floor(a + Math.random() * (b - a + 1));

/** Patente chilena formato 2007+: 4 consonantes + 2 dígitos (BBBB·10). */
export function randomPlate(): string {
  let s = '';
  for (let i = 0; i < 4; i++) s += CONSONANTS[Math.floor(Math.random() * CONSONANTS.length)];
  return `${s}·${randInt(10, 99)}`;
}

export function randomVin(): string {
  const chars = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';
  let v = '';
  for (let i = 0; i < 17; i++) v += chars[Math.floor(Math.random() * chars.length)];
  return v;
}

export function randomPhone(): string {
  return `+56 9 ${randInt(4000, 9999)} ${randInt(1000, 9999)}`;
}

export const initialsOf = (name: string) =>
  name
    .replace(/^(Don|Sra\.)\s+/, '')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('');
