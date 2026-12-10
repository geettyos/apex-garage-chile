# APEX GARAGE CHILE

Simulador web de diagnóstico automotriz, mecánica de patio y autotrónica. Corre 100 % en el navegador (sin backend): el progreso, el saldo y la reputación del taller quedan guardados en `localStorage`.

**Stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS · Zustand (persist + immer) · Framer Motion · Lucide React. Todos los gráficos son SVG/Canvas propios y el sonido se sintetiza con Web Audio API (no usa archivos de audio).

## Correr en local

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # build de producción
npm run typecheck  # verificación de tipos
```

## Deploy en Vercel (gratis)

1. Sube el proyecto a un repositorio de GitHub:
   ```bash
   git init
   git add .
   git commit -m "APEX GARAGE CHILE"
   git branch -M main
   git remote add origin https://github.com/<tu-usuario>/apex-garage-chile.git
   git push -u origin main
   ```
2. En vercel.com entra a **Add New → Project**, importa el repositorio y presiona **Deploy**. Vercel detecta Next.js solo, así que no hay variables de entorno que configurar.

## Estructura

```
app/                 layout (fuentes Inter + JetBrains Mono), page (carga el simulador sin SSR), globals.css
components/
  Simulator.tsx      cockpit zero-scroll: HUD + estaciones + lienzo + herramientas + paneles
  hud/               TopHud (taller, reputación, saldo CLP, cronómetro, manual, repuestos, sonido, entregar)
  nav/               StationNav (4 estaciones + resumen de la OT)
  stations/          Recepción/OT, Cabina (tablero, llave, pedales, purga, prueba de ruta), Vano Motor,
                     Elevador + CornerView (rueda, frenos, tambor, suspensión, despiche)
  tools/             Caja de herramientas, scanner OBD2, multímetro, osciloscopio 2 canales, pie de metro,
                     compresímetro, manómetro de combustible
  panels/            Inspector de pieza, telemetría (bitácora)
  modals/            Manual técnico + diagrama interactivo, Casa de Repuestos, Informe de entrega, Nuevo trabajo
types/simulator.ts   modelo de dominio completo
data/                vehicles.ts (3 arquitecturas, specs, catálogo CLP, DTC), scenarios.ts (6 casos), clients.ts
lib/                 vehicleModel (verdad física/eléctrica), evaluation, jobFactory, waveforms, audio, inspection, format
store/               useWorkshopStore.ts (Zustand: lógica, física de aire, tick 10 Hz, persistencia)
```

## Casos clínicos

| Código | Vehículo | Falla (variantes aleatorias) |
|---|---|---|
| OT-FR-01 | SUV 2.0 | Cáliper con fuga + pastillas (± discos bajo mínimo) + purga 4 ruedas |
| OT-FR-02 | Citycar 1.4 | Cilindro de rueda con fuga + balatas (± tambor sobremedida) |
| OT-TD-03 | Camioneta 2.8 | Homocinética + fuelle (± rótula) |
| OT-EL-04 | Citycar 1.4 | No parte: sensor CKP abierto / enchufe sulfatado / ramal pelado |
| OT-EL-05 | SUV 2.0 | Falla de encendido en el cilindro N: bobina COP / inyector / bujía |
| OT-DI-06 | Camioneta 2.8 | Common Rail: filtro tapado + cebado / válvula SCV / bujías incandescentes |

## Evaluación

La nota tiene cuatro partes: reparación 50, seguridad 25, ética comercial 15 y proceso 10, más un bonus. Cualquier falla crítica (pernos sin torque, despiche abierto, aire en el circuito, rueda suelta…) limita la nota a 59. Cambiar piezas sanas sin evidencia ("cambiar por cambiar") resta puntos de ética y de reputación.
