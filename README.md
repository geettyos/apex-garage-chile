# APEX GARAGE CHILE — Garage Telemetry Studio

Simulador web de diagnóstico automotriz, mecánica de patio y autotrónica. Corre 100 % en el navegador (sin backend): el saldo, la reputación y el historial del taller quedan guardados en `localStorage`.

Al abrirlo ya hay un auto en el elevador. No hay formularios previos: tomas herramientas del dock, trabajas sobre las piezas y entregas el vehículo para recibir la nota.

**Stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS · Zustand (persist + immer) · Framer Motion · Lucide React. Los gráficos son SVG/Canvas propios y el sonido se sintetiza con Web Audio API, sin archivos de audio.

## Correr en local

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # build de producción
npm run typecheck  # verificación de tipos
```

## Deploy

El repositorio está conectado a Vercel: cada `git push origin main` publica la versión nueva. Vercel detecta Next.js solo y no hay variables de entorno.

## Interfaz

- **Visor a pantalla completa** con 4 pestañas (atajos de teclado 1–4):
  - Elevador & Chasis.
  - Rueda, Frenos & Tren.
  - Vano Motor & Autotrónica.
  - Cabina & Tablero.
- **Tarjeta OT flotante y plegable:**
  - Cliente chileno, vehículo, relato y síntomas.
  - Presupuesto y cronómetro.
  - **Bitácora automática** de inspecciones y mediciones (V, Ω, mm, bar/PSI).
  - Botón **Nuevo Cliente / Otro Auto**.
- **Dock inferior** con dos categorías:
  - *Mecánica e insumos:* mano, impacto, chicharra con dados 8–19 mm, punta corona, torquímetro, pie de metro, kit de purga, DOT 4, aceite, limpiacontactos, huincha.
  - *Diagnóstico electrónico:* escáner OBD2, multímetro, osciloscopio 2 canales, compresímetro, manómetro.
- **Instrumentos flotantes arrastrables:**
  - Multímetro con LCD, perilla y puntas roja/negra.
  - Osciloscopio con canales A/B, V/div y base de tiempo.
  - Escáner con DTC, cuadro congelado, datos en vivo y pruebas de actuadores.
  - Manómetro y compresímetro.
- **Ficha de pieza:** estado, fijación, conector, medición y acciones.
- **En el teléfono:**
  - La barra superior se compacta.
  - El dock se desplaza horizontalmente.
  - Los instrumentos pasan a una hoja inferior que no tapa la pieza que estás tocando.

## Simulación

- **Casos procedurales infinitos:**
  - 4 vehículos: Citycar 1.4, Sedán Turbo 1.6, SUV 2.0 y Camioneta Diésel 2.8 CR.
  - 40 fallas combinables (1 a 3 por caso) en frenos, tren delantero, suspensión, carga/arranque, fusibles y relés, encendido, inyección, sensores, motor y diésel Common Rail.
  - Clientes, patentes y relatos aleatorios.
- **Desgaste visible:**
  - Frenos: pastillas y balatas finas, discos rayados o azulados, fugas en cáliper y cilindro de rueda.
  - Tren delantero: fuelles rotos con grasa.
  - Eléctrico: bornes sulfatados, ramal pelado.
  - Encendido: bujías carbonizadas.
- **Animaciones y sonido:**
  - Tuercas que salen girando y elevador que sube.
  - Burbujas en la manguera de purga con el botón *Ayudante: Bombear Freno*.
  - Agujas que vibran al dar arranque y forma de onda en tiempo real.
  - Audio sintetizado de impacto, chicharra, pitido de continuidad, arranque normal / lento / sin partida y burbujeo.
- **Bloqueos físicos:**
  - El cáliper solo sale con la rueda desmontada.
  - El elevador no baja sin ruedas apretadas.
  - No se entrega sin torque ni purga.
  - Las medidas de llave y dado tienen que coincidir.
- **Manual interactivo:**
  - Diagramas con pines numerados (ECU B37–B42, fusibles F1/F18, relé R4).
  - Tablas de valores nominales y torques.
  - Procedimientos y códigos DTC.

## Evaluación

El informe de entrega muestra:
- Nota de **1,0 a 7,0** (escala chilena, exigencia 60 %).
- Si el diagnóstico fue acertado, falla por falla y con la evidencia.
- Protocolos del taller.
- Gasto innecesario ("cambiar por cambiar").
- Factura al cliente y ganancia en CLP.

Cualquier falla crítica deja la nota en 3,9 como máximo: pernos sin torque, despiche abierto, aire en el circuito o una falla sin resolver.

## Estructura

```
app/                 layout (Inter + JetBrains Mono), page (simulador sin SSR), globals.css
components/
  Simulator.tsx      layout: barra superior, visor, tarjeta OT, ventanas flotantes, dock
  hud/               TopBar, OtCard, Toasts, PartPanel
  dock/              Dock con categorías y barra de contexto (medidas, torque)
  scenes/            LiftScene, WheelScene, EngineScene, CabinScene, RoadTestOverlay, MetalDefs
  instruments/       Multímetro, Osciloscopio, Escáner, Manómetro/compresímetro, selector de puntas
  modals/            Manual técnico, Casa de Repuestos, Informe de entrega, Nuevo cliente
  ui/                FloatingWindow, Modal, ToolIcon, useIsMobile
data/                vehicles (4 arquitecturas, catálogo CLP, DTC), faults (40 fallas), manual, clients
lib/                 caseFactory, vehicleModel, evaluation, inspection, waveforms, audio, format
store/               useWorkshopStore (lógica + tick 10 Hz + persistencia), useUiStore
```
