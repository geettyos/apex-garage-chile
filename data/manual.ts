/* =====================================================================
 * Manual técnico por arquitectura: diagramas con pines numerados,
 * tablas de torque y valores nominales, y procedimientos por sistema.
 * No revela la falla del caso: es el manual de taller del vehículo.
 * ===================================================================== */
import type { ArchId, Diagram, ManualSection, SpecRow } from '@/types/simulator';
import { ARCHS } from '@/data/vehicles';

const W = { red: '#ef4444', black: '#94a3b8', yellow: '#facc15', green: '#22c55e', blue: '#38bdf8', orange: '#FF5A1F', mech: '#64748b', violet: '#a78bfa', white: '#e2e8f0' };

export function diagramsFor(archId: ArchId): Diagram[] {
  const A = ARCHS[archId];
  const P = A.spec;
  const gas = A.fuel === 'bencina';
  const rearLabel = A.rearBrake === 'drum' ? 'Cilindro de rueda + balatas' : 'Cáliper trasero + despiche';
  const out: Diagram[] = [];

  out.push({
    id: 'brakes', system: 'Frenos', title: `Circuito hidráulico de frenos (diagonal + ABS) — ${A.short}`,
    nodes: [
      { id: 'pedal', label: 'Pedal de freno', x: 30, y: 30, w: 160, h: 56, kind: 'mech', pinsR: ['Varilla'], info: 'Relación de palanca ~4:1. Recorrido largo o esponjoso = aire o fuga.' },
      { id: 'servo', label: 'Servofreno', sub: 'Asistencia por vacío', x: 240, y: 30, w: 170, h: 56, kind: 'mech', pinsL: ['Varilla'], pinsR: ['Empuje'], info: gas ? 'Vacío del múltiple de admisión.' : 'Vacío de la bomba de vacío del alternador.' },
      { id: 'res', label: `Depósito DOT 4 (${P.reservoirMl} ml)`, sub: 'Marcas MIN – MAX', x: 240, y: 150, w: 170, h: 56, kind: 'hydraulic', pinsR: ['Salida'], partId: 'ENG.brakeRes', info: 'Si baja de MIN durante la purga la bomba aspira aire. El flotador enciende el testigo (!).' },
      { id: 'mc', label: 'Bomba de freno tándem', sub: 'Circuitos 1 y 2', x: 460, y: 60, w: 170, h: 120, kind: 'hydraulic', pinsL: ['Empuje', 'Depósito'], pinsR: ['Circuito 1', 'Circuito 2'], info: 'Dos pistones en serie: si un circuito falla, el otro sigue frenando (diagonal).' },
      { id: 'abs', label: 'Unidad ABS / HCU', x: 460, y: 240, w: 170, h: 150, kind: 'hydraulic', pinsL: ['C1', 'C2'], pinsR: ['1 Del. izq.', '2 Del. der.', '3 Tras. izq.', '4 Tras. der.'], info: 'Purga convencional con contacto OFF.' },
      { id: 'FL', label: 'Del. izq. (4° purga)', sub: 'Cáliper + flexible', x: 700, y: 200, w: 180, h: 40, kind: 'hydraulic', pinsL: ['Flexible'], partId: 'FL.caliper', info: `Despiche ${P.bleederSize} mm · ${P.bleederTorque} Nm. Flexible ${P.lineTorque} Nm.` },
      { id: 'FR', label: 'Del. der. (3° purga)', sub: 'Cáliper + flexible', x: 700, y: 255, w: 180, h: 40, kind: 'hydraulic', pinsL: ['Flexible'], partId: 'FR.caliper', info: 'Tercero en la secuencia de purga.' },
      { id: 'RL', label: 'Tras. izq. (2° purga)', sub: rearLabel, x: 700, y: 310, w: 180, h: 40, kind: 'hydraulic', pinsL: ['Flexible'], info: 'Segundo en la secuencia de purga.' },
      { id: 'RR', label: 'Tras. der. (1° purga)', sub: rearLabel, x: 700, y: 365, w: 180, h: 40, kind: 'hydraulic', pinsL: ['Flexible'], info: 'Primero: la rueda más lejana de la bomba.' },
    ],
    wires: [
      { from: ['pedal', 'R', 0], to: ['servo', 'L', 0], color: W.mech, label: 'Varilla' },
      { from: ['servo', 'R', 0], to: ['mc', 'L', 0], color: W.mech },
      { from: ['res', 'R', 0], to: ['mc', 'L', 1], color: W.yellow, label: 'DOT 4' },
      { from: ['mc', 'R', 0], to: ['abs', 'L', 0], color: W.orange },
      { from: ['mc', 'R', 1], to: ['abs', 'L', 1], color: W.orange },
      { from: ['abs', 'R', 0], to: ['FL', 'L', 0], color: W.orange },
      { from: ['abs', 'R', 1], to: ['FR', 'L', 0], color: W.orange },
      { from: ['abs', 'R', 2], to: ['RL', 'L', 0], color: W.orange },
      { from: ['abs', 'R', 3], to: ['RR', 'L', 0], color: W.orange },
    ],
  });

  out.push({
    id: 'frontend', system: 'Tren delantero', title: `Tren delantero y dirección — ${A.suspension}`,
    nodes: [
      { id: 'shock', label: 'Amortiguador + espiral', x: 30, y: 30, w: 180, h: 56, kind: 'mech', pinsR: ['Base'], info: `Pernos inferiores ${P.shockTorque} Nm. Aceite en el cuerpo = retén reventado.` },
      { id: 'knuckle', label: 'Mangueta / porta-masa', sub: 'Rodamiento de masa', x: 330, y: 150, w: 170, h: 130, kind: 'mech', pinsL: ['1 Brazo dirección', '2 Amortiguador', '3 Rótula'], pinsR: ['Punta de eje'], info: 'Une rótula, terminal y homocinética.' },
      { id: 'lower', label: 'Bandeja inferior', sub: 'Rótula', x: 300, y: 370, w: 190, h: 56, kind: 'mech', pinsR: ['Rótula'], info: `Pernos rótula–bandeja ${P.ballJointTorque} Nm. Juego en 12–6 = rótula.` },
      { id: 'tie', label: 'Terminal de dirección', x: 40, y: 160, w: 190, h: 56, kind: 'mech', pinsR: ['Rótula terminal'], info: `Tuerca castillo ${P.tieRodTorque} Nm + chaveta nueva. Juego en 3–9 = terminal o axial.` },
      { id: 'rack', label: 'Cremallera + axial', x: 40, y: 290, w: 190, h: 56, kind: 'mech', pinsR: ['Axial'], info: `Axial a cremallera ${P.innerTieRodTorque} Nm. Revisar fuelles de cremallera.` },
      { id: 'cv', label: 'Homocinética exterior', sub: 'Fuelle + abrazaderas', x: 580, y: 150, w: 170, h: 130, kind: 'mech', pinsL: ['Punta de eje'], pinsR: ['Semieje'], info: `Tuerca de punta de eje ${P.axleNutSize} mm · ${P.axleNutTorque} Nm. Clac-clac al doblar = jaula gastada.` },
      { id: 'box', label: A.body === 'pickup' ? 'Diferencial 4x4' : 'Caja de cambios', x: 790, y: 185, w: 100, h: 60, kind: 'mech', pinsL: ['Homo int.'], info: 'Lado transmisión del semieje.' },
    ],
    wires: [
      { from: ['shock', 'R', 0], to: ['knuckle', 'L', 1], color: W.mech },
      { from: ['tie', 'R', 0], to: ['knuckle', 'L', 0], color: W.violet },
      { from: ['rack', 'R', 0], to: ['tie', 'R', 0], color: W.violet, label: 'Axial' },
      { from: ['lower', 'R', 0], to: ['knuckle', 'L', 2], color: W.mech },
      { from: ['knuckle', 'R', 0], to: ['cv', 'L', 0], color: W.orange },
      { from: ['cv', 'R', 0], to: ['box', 'L', 0], color: W.orange, label: 'Semieje' },
    ],
  });

  out.push({
    id: 'charging', system: 'Eléctrico', title: 'Carga y arranque — batería, alternador, motor de partida y fusibles',
    nodes: [
      { id: 'batt', label: `Batería ${P.batteryAh} Ah / ${P.batteryCca} CCA`, sub: 'Bornes + abrazaderas', x: 20, y: 160, w: 190, h: 90, kind: 'power', pinsR: ['1 Borne +', '2 Borne −'], partId: 'ENG.battery', info: 'Reposo 12,4–12,8 V · Dando arranque > 9,6 V · Caída borne→abrazadera < 0,2 V.' },
      { id: 'box', label: 'Caja de fusibles motor', sub: 'F1 ECU 15 A · F18 bomba 20 A', x: 270, y: 30, w: 210, h: 120, kind: 'relay', pinsL: ['30 B+'], pinsR: ['F1 → ECU A5', 'F18 → relé R4', 'IGN → llave'], partId: 'ENG.fuseMain', info: 'Fusibles: medir continuidad retirados (< 0,5 Ω) o tensión a ambos lados con contacto ON.' },
      { id: 'key', label: 'Chapa de contacto', sub: 'ACC / ON / START', x: 290, y: 200, w: 170, h: 80, kind: 'mech', pinsL: ['IGN'], pinsR: ['50 START'], info: 'En START alimenta el terminal 50 del solenoide.' },
      { id: 'st', label: 'Motor de partida', sub: 'Solenoide 30 / 50', x: 560, y: 190, w: 170, h: 90, kind: 'actuator', pinsL: ['50 Señal', '30 B+'], partId: 'ENG.starter', info: 'Terminal 50 > 9,6 V en START. Si llega tensión y no gira: falla interna.' },
      { id: 'alt', label: `Alternador ${P.alternatorA} A`, sub: 'Regulador L / S', x: 560, y: 330, w: 170, h: 80, kind: 'actuator', pinsL: ['B+', 'L Testigo'], partId: 'ENG.alternator', info: 'Motor en marcha: 13,8 – 14,6 V en B+. Bajo 13 V = no carga (testigo encendido).' },
      { id: 'ecu', label: 'ECU', x: 790, y: 40, w: 100, h: 110, kind: 'ecu', pinsL: ['A5 +12 V', 'A1 Masa'], partId: 'ENG.ecu', info: 'Sin F1 la ECU no se comunica con el escáner.' },
      { id: 'gnd', label: 'Masa block / chasis', x: 270, y: 350, w: 190, h: 50, kind: 'ground', pinsL: ['G'], pinsR: ['G'], info: 'Caída en masa < 0,2 V dando arranque.' },
    ],
    wires: [
      { from: ['batt', 'R', 0], to: ['box', 'L', 0], color: W.red, label: 'RO 25 mm²' },
      { from: ['box', 'R', 0], to: ['ecu', 'L', 0], color: W.red, label: 'F1' },
      { from: ['box', 'R', 2], to: ['key', 'L', 0], color: W.red },
      { from: ['key', 'R', 0], to: ['st', 'L', 0], color: W.yellow, label: '50' },
      { from: ['batt', 'R', 0], to: ['st', 'L', 1], color: W.red, label: '30' },
      { from: ['alt', 'L', 0], to: ['batt', 'R', 0], color: W.red, label: 'B+' },
      { from: ['batt', 'R', 1], to: ['gnd', 'L', 0], color: W.black, label: 'NE' },
      { from: ['gnd', 'R', 0], to: ['ecu', 'L', 1], color: W.black },
    ],
  });

  out.push({
    id: 'ckp', system: 'Sensores', title: `Circuito sensor CKP ${A.ckpType === 'inductive' ? 'inductivo (60-2)' : 'efecto Hall (36-2)'} + CMP`,
    nodes: [
      { id: 'ckp', label: A.ckpType === 'inductive' ? 'Sensor CKP inductivo' : 'Sensor CKP Hall', sub: A.ckpType === 'inductive' ? 'Bobina + imán' : '3 hilos', x: 30, y: 110, w: 180, h: 100, kind: 'sensor', pinsR: A.ckpType === 'inductive' ? ['1 Señal +', '2 Señal −'] : ['1 +5 V ref', '2 Señal', '3 Masa'], partId: 'ENG.ckp', info: A.ckpType === 'inductive' ? `Bobinado ${P.ckpR?.[0]}–${P.ckpR?.[1]} Ω. Señal AC > 1,5 Vpp dando arranque.` : 'Alimentación 5 V de la ECU. Señal cuadrada 0–5 V con hueco de referencia.' },
      { id: 'conn', label: 'Enchufe C-23', sub: 'Terminales', x: 270, y: 110, w: 130, h: 100, kind: 'mech', pinsL: ['1', '2'], pinsR: ['1', '2'], partId: 'ENG.ckpConn', info: 'Revisar sulfato (polvo verde) y hembras abiertas. Limpiar con limpiacontactos.' },
      { id: 'harn', label: 'Ramal bajo el block', sub: 'Zona de roce', x: 460, y: 110, w: 140, h: 100, kind: 'mech', pinsL: ['1', '2'], pinsR: ['1', '2'], partId: 'ENG.ckpHarness', info: 'Continuidad < 1 Ω moviendo el ramal. Reparar con empalme + huincha (batería desconectada).' },
      { id: 'cmp', label: 'Sensor CMP Hall', sub: 'Árbol de levas', x: 30, y: 290, w: 180, h: 90, kind: 'sensor', pinsR: ['1 +5 V ref', '2 Señal', '3 Masa'], partId: 'ENG.cmp', info: 'Sin CMP: arranque prolongado (sincronización por descarte).' },
      { id: 'ecu', label: 'ECU / PCM', sub: 'Conector B', x: 670, y: 40, w: 210, h: 360, kind: 'ecu', pinsL: ['B37 CKP +', 'B38 CKP −', 'B40 CMP señal', 'B41 +5 V ref', 'B42 Masa sensores'], partId: 'ENG.ecu', info: 'Sin señal CKP la ECU no comanda inyección ni encendido: da arranque pero no parte.' },
    ],
    wires: [
      { from: ['ckp', 'R', 0], to: ['conn', 'L', 0], color: W.yellow, label: 'AM' },
      { from: ['ckp', 'R', 1], to: ['conn', 'L', 1], color: W.green, label: 'VE' },
      { from: ['conn', 'R', 0], to: ['harn', 'L', 0], color: W.yellow },
      { from: ['conn', 'R', 1], to: ['harn', 'L', 1], color: W.green },
      { from: ['harn', 'R', 0], to: ['ecu', 'L', 0], color: W.yellow, label: 'AM' },
      { from: ['harn', 'R', 1], to: ['ecu', 'L', 1], color: W.green, label: 'VE' },
      { from: ['cmp', 'R', 0], to: ['ecu', 'L', 3], color: W.red, label: '5 V' },
      { from: ['cmp', 'R', 1], to: ['ecu', 'L', 2], color: W.blue, label: 'AZ' },
      { from: ['cmp', 'R', 2], to: ['ecu', 'L', 4], color: W.black, label: 'NE' },
    ],
  });

  if (gas) {
    out.push({
      id: 'ign', system: 'Encendido', title: A.ignition === 'cop' ? 'Encendido COP + inyección multipunto' : 'Paquete de bobinas (chispa perdida) + inyección MPI',
      nodes: [
        { id: 'relay', label: 'Relé EFI + F20', sub: 'Contacto ON', x: 20, y: 180, w: 160, h: 80, kind: 'relay', pinsR: ['87 bobinas', '87 inyectores'], info: 'Alimenta pin 1 de bobinas e inyectores (12 V con contacto ON).' },
        A.ignition === 'cop'
          ? { id: 'coils', label: 'Bobinas COP 1–4', sub: 'Encendedor integrado', x: 300, y: 30, w: 190, h: 170, kind: 'actuator' as const, pinsL: ['Pin 1 +12 V'], pinsR: ['Pin 3 cil. 1', 'Pin 3 cil. 2', 'Pin 3 cil. 3', 'Pin 3 cil. 4'], info: `Secundario ${P.coilSecondaryR?.[0]}–${P.coilSecondaryR?.[1]} Ω (torre–pin 2). Primario: chispa ~300 V, quemado 1–2 ms.` }
          : { id: 'coils', label: 'Paquete de bobinas', sub: 'Torres 1-4 / 2-3', x: 300, y: 30, w: 190, h: 170, kind: 'actuator' as const, pinsL: ['Pin 3 +12 V'], pinsR: ['Pin 1 ctrl 1–4', 'Pin 2 ctrl 2–3'], info: `Primario ${P.coilPrimaryR?.[0]}–${P.coilPrimaryR?.[1]} Ω · Secundario ${P.coilSecondaryR?.[0]}–${P.coilSecondaryR?.[1]} Ω por par de torres.` },
        { id: 'injs', label: 'Inyectores 1–4', sub: 'Alta impedancia', x: 300, y: 250, w: 190, h: 170, kind: 'actuator', pinsL: ['Pin 1 +12 V'], pinsR: ['Pin 2 cil. 1', 'Pin 2 cil. 2', 'Pin 2 cil. 3', 'Pin 2 cil. 4'], info: `Resistencia ${P.injR[0]}–${P.injR[1]} Ω. Pulso 2,5–4 ms en ralentí con pico inductivo 60–70 V. Un inyector tapado mide bien: usar balance de cilindros.` },
        { id: 'ecu', label: 'ECU / PCM', x: 670, y: 30, w: 210, h: 390, kind: 'ecu', pinsL: A.ignition === 'cop' ? ['E1 Bobina 1', 'E2 Bobina 2', 'E3 Bobina 3', 'E4 Bobina 4', 'J1 Iny. 1', 'J2 Iny. 2', 'J3 Iny. 3', 'J4 Iny. 4'] : ['E1 Bobina 1–4', 'E2 Bobina 2–3', 'J1 Iny. 1', 'J2 Iny. 2', 'J3 Iny. 3', 'J4 Iny. 4'], partId: 'ENG.ecu', info: 'Comanda a masa. Detecta fallas de encendido por variación de velocidad del cigüeñal.' },
      ],
      wires: [
        { from: ['relay', 'R', 0], to: ['coils', 'L', 0], color: W.red, label: '+12 V' },
        { from: ['relay', 'R', 1], to: ['injs', 'L', 0], color: W.red, label: '+12 V' },
        ...(A.ignition === 'cop'
          ? [0, 1, 2, 3].map((i) => ({ from: ['coils', 'R', i] as [string, 'R', number], to: ['ecu', 'L', i] as [string, 'L', number], color: W.blue }))
          : [0, 1].map((i) => ({ from: ['coils', 'R', i] as [string, 'R', number], to: ['ecu', 'L', i] as [string, 'L', number], color: W.blue }))),
        ...[0, 1, 2, 3].map((i) => ({ from: ['injs', 'R', i] as [string, 'R', number], to: ['ecu', 'L', i + (A.ignition === 'cop' ? 4 : 2)] as [string, 'L', number], color: W.green })),
      ],
    });
    out.push({
      id: 'fuel', system: 'Inyección', title: 'Alimentación de combustible y admisión — bomba, relé, MAF, O2, cuerpo de aceleración',
      nodes: [
        { id: 'f18', label: 'Fusible F18 (20 A)', x: 20, y: 40, w: 150, h: 50, kind: 'power', pinsR: ['Salida'], partId: 'ENG.fusePump', info: 'Continuidad < 0,5 Ω retirado.' },
        { id: 'r4', label: 'Relé bomba R4', sub: '30 / 85 / 86 / 87', x: 220, y: 20, w: 170, h: 100, kind: 'relay', pinsL: ['30 B+'], pinsR: ['87 Salida', '86 Bobina'], partId: 'ENG.relayPump', info: 'Bobina 85–86: 65–95 Ω. Pin 87: 12 V los primeros 2 s con contacto ON.' },
        { id: 'pump', label: 'Bomba de combustible', sub: 'Módulo en estanque', x: 450, y: 20, w: 170, h: 100, kind: 'actuator', pinsL: ['1 +12 V', '4 Masa'], partId: 'ENG.fuelPump', info: `Motor 0,8–3 Ω. Presión de riel ${P.fuelBar?.[0]}–${P.fuelBar?.[1]} bar (manómetro en la Schrader).` },
        { id: 'maf', label: 'Sensor MAF', sub: 'Hilo caliente', x: 20, y: 200, w: 170, h: 100, kind: 'sensor', pinsR: ['1 +12 V', '2 Masa', '3 Señal'], partId: 'ENG.maf', info: `Señal 0,9–1,4 V en ralentí (${P.mafIdleGs?.[0]}–${P.mafIdleGs?.[1]} g/s). Contaminado = lee menos aire → mezcla pobre.` },
        { id: 'o2', label: 'Sonda lambda B1S1', sub: 'Con calefactor', x: 20, y: 330, w: 170, h: 100, kind: 'sensor', pinsR: ['1–2 Calefactor', '3 Masa', '4 Señal'], partId: 'ENG.o2', info: 'Calefactor 3–8 Ω. Señal oscila 0,1–0,9 V más de 6 veces en 10 s a 2.500 rpm.' },
        { id: 'tb', label: A.etc ? 'Cuerpo de aceleración ETC' : 'Cuerpo de aceleración + IAC', x: 250, y: 280, w: 190, h: 100, kind: 'actuator', pinsR: ['2 TPS 1', '3 +5 V ref'], partId: 'ENG.throttle', info: 'TPS 1 en reposo 0,45–0,95 V. Carbonilla en la mariposa = ralentí bajo (P0506).' },
        { id: 'ecu', label: 'ECU / PCM', x: 690, y: 40, w: 190, h: 390, kind: 'ecu', pinsL: ['C10 Relé bomba', 'C21 MAF señal', 'C22 O2 señal', 'C23 TPS 1', 'C24 +5 V ref'], partId: 'ENG.ecu', info: 'Corrige la mezcla con STFT / LTFT. Sobre +10 % sostenido = mezcla pobre.' },
      ],
      wires: [
        { from: ['f18', 'R', 0], to: ['r4', 'L', 0], color: W.red },
        { from: ['r4', 'R', 0], to: ['pump', 'L', 0], color: W.red, label: '87' },
        { from: ['r4', 'R', 1], to: ['ecu', 'L', 0], color: W.violet, label: '86' },
        { from: ['maf', 'R', 2], to: ['ecu', 'L', 1], color: W.yellow },
        { from: ['o2', 'R', 2], to: ['ecu', 'L', 2], color: W.white },
        { from: ['tb', 'R', 0], to: ['ecu', 'L', 3], color: W.blue },
        { from: ['tb', 'R', 1], to: ['ecu', 'L', 4], color: W.red, label: '5 V' },
      ],
    });
  } else {
    out.push({
      id: 'cr', system: 'Diésel', title: 'Sistema Common Rail + incandescencia — 2.8 CRDi',
      nodes: [
        { id: 'tank', label: 'Estanque', x: 20, y: 30, w: 120, h: 56, kind: 'hydraulic', pinsR: ['Salida'], info: 'Retorno de inyectores y bomba al estanque.' },
        { id: 'filter', label: 'Filtro + separador', sub: 'Bombín de cebado', x: 180, y: 30, w: 160, h: 56, kind: 'hydraulic', pinsL: ['Entrada'], pinsR: ['Salida'], partId: 'ENG.fuelFilter', info: `Depresión normal ${P.lowSideBar?.[0]} a ${P.lowSideBar?.[1]} bar. Más vacío = filtro tapado. Después de cambiarlo: cebar con el bombín.` },
        { id: 'pump', label: 'Bomba de alta', sub: 'Válvula SCV', x: 380, y: 20, w: 170, h: 80, kind: 'hydraulic', pinsL: ['Baja presión'], pinsR: ['Alta presión', 'SCV'], partId: 'ENG.scv', info: `SCV ${P.scvR?.[0]}–${P.scvR?.[1]} Ω, control PWM a masa.` },
        { id: 'rail', label: 'Riel común', sub: 'Sensor RPS', x: 600, y: 20, w: 150, h: 80, kind: 'hydraulic', pinsL: ['Entrada AP'], pinsR: ['Inyectores', 'Señal RPS'], partId: 'ENG.rps', info: `Ralentí ${P.railIdleMPa?.[0]}–${P.railIdleMPa?.[1]} MPa. Señal RPS 1,0–1,6 V en ralentí, rango 0,5–4,5 V.` },
        { id: 'inj', label: 'Inyectores 1–4', x: 790, y: 20, w: 100, h: 80, kind: 'actuator', pinsL: ['AP'], info: `Solenoide ${P.injR[0]}–${P.injR[1]} Ω.` },
        { id: 'batt', label: 'Batería 12 V', x: 20, y: 250, w: 140, h: 60, kind: 'power', pinsR: ['+'], partId: 'ENG.battery', info: 'Arranque en frío: > 9,6 V.' },
        { id: 'glowr', label: 'Módulo incandescentes', x: 220, y: 240, w: 170, h: 80, kind: 'relay', pinsL: ['30'], pinsR: ['Salida', 'Diag.'], info: 'Pre y post-calentamiento. Consumo 40–60 A en total.' },
        { id: 'glow', label: 'Bujías incandescentes 1–4', x: 220, y: 360, w: 170, h: 70, kind: 'actuator', pinsL: ['+'], info: `${P.glowR?.[0]}–${P.glowR?.[1]} Ω c/u. OL = filamento cortado. Torque ${P.glowTorque} Nm.` },
        { id: 'ecu', label: 'ECU diésel', x: 600, y: 200, w: 210, h: 230, kind: 'ecu', pinsL: ['SCV (PWM)', 'RPS señal', 'Incandescentes', 'CKP', 'CMP'], pinsR: ['Iny. 1–4'], partId: 'ENG.ecu', info: 'Compara presión deseada vs real. Diferencia sostenida → P0087 + modo emergencia.' },
      ],
      wires: [
        { from: ['tank', 'R', 0], to: ['filter', 'L', 0], color: W.blue, label: 'Baja' },
        { from: ['filter', 'R', 0], to: ['pump', 'L', 0], color: W.blue },
        { from: ['pump', 'R', 0], to: ['rail', 'L', 0], color: W.orange, label: 'AP' },
        { from: ['rail', 'R', 0], to: ['inj', 'L', 0], color: W.orange },
        { from: ['pump', 'R', 1], to: ['ecu', 'L', 0], color: W.violet, label: 'PWM' },
        { from: ['rail', 'R', 1], to: ['ecu', 'L', 1], color: W.yellow, label: 'RPS' },
        { from: ['batt', 'R', 0], to: ['glowr', 'L', 0], color: W.red },
        { from: ['glowr', 'R', 0], to: ['glow', 'L', 0], color: W.red, label: '+12 V' },
        { from: ['glowr', 'R', 1], to: ['ecu', 'L', 2], color: W.green, label: 'Diag' },
      ],
    });
  }
  return out;
}

export function torqueTable(archId: ArchId): SpecRow[] {
  const A = ARCHS[archId];
  const P = A.spec;
  const rows: SpecRow[] = [
    { item: `Tuercas de rueda (${P.lugCount} × ${P.lugSize} mm)`, value: `${P.lugTorque} Nm`, note: 'En cruz, con el vehículo en el piso' },
    { item: `Pernos guía cáliper del. (${P.caliperBoltSize} mm)`, value: `${P.caliperBoltTorque} Nm` },
    { item: 'Pernos porta-cáliper del. (17 mm)', value: `${P.bracketBoltTorque} Nm` },
  ];
  if (A.rearBrake === 'disc') rows.push({ item: 'Pernos guía cáliper tras.', value: `${P.rearCaliperBoltTorque} Nm` }, { item: 'Pernos porta-cáliper tras.', value: `${P.rearBracketBoltTorque} Nm` });
  else rows.push({ item: 'Cilindro de rueda al plato (10 mm)', value: `${P.wcylTorque} Nm` });
  rows.push(
    { item: `Despiche (${P.bleederSize} mm)`, value: `${P.bleederTorque} Nm`, note: 'No sobre-apretar' },
    { item: `Unión flexible de freno (${P.lineSize} mm)`, value: `${P.lineTorque} Nm` },
    { item: `Tuerca punta de eje (${P.axleNutSize} mm)`, value: `${P.axleNutTorque} Nm` },
    { item: 'Pernos rótula–bandeja (17 mm)', value: `${P.ballJointTorque} Nm` },
    { item: 'Tuerca terminal de dirección (17 mm)', value: `${P.tieRodTorque} Nm`, note: 'Chaveta nueva' },
    { item: 'Axial a cremallera (19 mm)', value: `${P.innerTieRodTorque} Nm` },
    { item: 'Pernos inferiores amortiguador', value: `${P.shockTorque} Nm` },
    { item: 'Pernos alternador (13 mm)', value: '45 Nm' },
    { item: 'Pernos motor de partida (14 mm)', value: '50 Nm' },
    { item: 'Sensores CKP / CMP (10 mm)', value: '10 Nm' },
  );
  if (A.fuel === 'bencina') rows.push({ item: 'Bujías (dado 16 mm)', value: `${P.plugTorque} Nm`, note: `Luz ${P.plugGap}` }, { item: 'Bobinas (10 mm)', value: '10 Nm' }, { item: 'Sonda lambda (22 mm)', value: '45 Nm' });
  else rows.push({ item: 'Bujías incandescentes (10 mm)', value: `${P.glowTorque} Nm` }, { item: 'Brida de inyector (12 mm)', value: '28 Nm' }, { item: 'Válvula SCV (8 mm)', value: '9 Nm' });
  return rows;
}

export function nominalTable(archId: ArchId): SpecRow[] {
  const A = ARCHS[archId];
  const P = A.spec;
  const rows: SpecRow[] = [
    { item: 'Pastillas delanteras', value: `${P.padNominal} mm`, note: `Mínimo ${P.padMin} mm` },
    { item: 'Disco delantero', value: `${P.frontDiscNominal} mm`, note: `Mínimo ${P.frontDiscMin} mm (grabado en el disco)` },
  ];
  if (A.rearBrake === 'disc') rows.push({ item: 'Pastillas traseras', value: `${P.rearPadNominal} mm`, note: `Mínimo ${P.padMin} mm` }, { item: 'Disco trasero', value: `${P.rearDiscNominal} mm`, note: `Mínimo ${P.rearDiscMin} mm` });
  else rows.push({ item: 'Diámetro de tambor', value: `${P.drumNominal} mm`, note: `Máximo ${P.drumMax} mm` }, { item: 'Forro de balata', value: `${P.shoeNominal} mm`, note: `Mínimo ${P.shoeMin} mm` });
  rows.push(
    { item: 'Batería en reposo', value: '12,4 – 12,8 V', note: `${P.batteryAh} Ah · ${P.batteryCca} CCA` },
    { item: 'Batería dando arranque', value: '> 9,6 V' },
    { item: 'Caída de tensión en bornes (arranque)', value: '< 0,2 V' },
    { item: 'Tensión de carga (motor en marcha)', value: '13,8 – 14,6 V', note: `Alternador ${P.alternatorA} A` },
    { item: 'Terminal 50 motor de partida (START)', value: '> 9,6 V' },
    { item: 'Fusible / masa (continuidad)', value: '< 0,5 Ω' },
    { item: 'Bobina de relé (85–86)', value: '65 – 95 Ω' },
    { item: 'Referencia de sensores', value: '4,8 – 5,2 V' },
  );
  if (A.ckpType === 'inductive') rows.push({ item: 'Sensor CKP inductivo', value: `${P.ckpR?.[0]} – ${P.ckpR?.[1]} Ω`, note: 'Señal > 1,5 Vpp en arranque' });
  else rows.push({ item: 'Sensor CKP Hall', value: 'Cuadrada 0 – 5 V', note: 'Rueda 36-2' });
  if (A.fuel === 'bencina') {
    rows.push(
      ...(P.coilPrimaryR ? [{ item: 'Bobina — primario', value: `${P.coilPrimaryR[0]} – ${P.coilPrimaryR[1]} Ω` }] : []),
      { item: 'Bobina — secundario', value: `${(P.coilSecondaryR?.[0] ?? 0) / 1000} – ${(P.coilSecondaryR?.[1] ?? 0) / 1000} kΩ` },
      { item: 'Inyector (bobina)', value: `${P.injR[0]} – ${P.injR[1]} Ω` },
      { item: 'Bomba de combustible (motor)', value: '0,8 – 3,0 Ω' },
      { item: 'Presión de combustible (riel)', value: `${P.fuelBar?.[0]} – ${P.fuelBar?.[1]} bar`, note: `${Math.round((P.fuelBar?.[0] ?? 3) * 14.5)} – ${Math.round((P.fuelBar?.[1] ?? 4) * 14.5)} PSI` },
      { item: 'Señal MAF en ralentí', value: '0,9 – 1,4 V', note: `${P.mafIdleGs?.[0]} – ${P.mafIdleGs?.[1]} g/s` },
      { item: 'Calefactor sonda lambda', value: '3 – 8 Ω' },
      { item: 'Señal sonda lambda', value: 'Oscila 0,1 – 0,9 V' },
      { item: 'TPS 1 en reposo', value: '0,45 – 0,95 V' },
    );
  } else {
    rows.push(
      { item: 'Inyector Common Rail', value: `${P.injR[0]} – ${P.injR[1]} Ω` },
      { item: 'Bujía incandescente', value: `${P.glowR?.[0]} – ${P.glowR?.[1]} Ω` },
      { item: 'Válvula SCV', value: `${P.scvR?.[0]} – ${P.scvR?.[1]} Ω` },
      { item: 'Presión de riel en ralentí', value: `${P.railIdleMPa?.[0]} – ${P.railIdleMPa?.[1]} MPa` },
      { item: 'Depresión antes de la bomba', value: `${P.lowSideBar?.[0]} a ${P.lowSideBar?.[1]} bar` },
    );
  }
  rows.push(
    { item: 'Compresión por cilindro', value: `${P.compNominal} ${P.compUnit}`, note: `Mínimo ${P.compMin} ${P.compUnit} · diferencia máx. 10 %` },
    { item: 'Aceite de motor', value: `${P.oilLiters} L`, note: P.oilSpec },
    { item: 'Ralentí', value: `${P.idleRpm} rpm` },
  );
  return rows;
}

export function procedures(archId: ArchId): ManualSection[] {
  const A = ARCHS[archId];
  const P = A.spec;
  const gas = A.fuel === 'bencina';
  const s: ManualSection[] = [
    {
      id: 'wheel', title: 'Desmontaje y montaje de rueda',
      procedure: [
        'Eleva el vehículo a media altura en el elevador de 2 columnas (tab Elevador & Chasis).',
        `Suelta las ${P.lugCount} tuercas con la llave de impacto y retira la rueda con la mano.`,
        'Al montar: aproxima las tuercas con la llave de impacto (quedan "snug").',
        `Apriete final en cruz con el torquímetro a ${P.lugTorque} Nm. La llave de impacto NO reemplaza el torque.`,
        'El elevador no baja si falta una rueda o si sus tuercas están sueltas.',
      ],
    },
    {
      id: 'brake', title: 'Frenos: pastillas, discos, balatas y purga',
      procedure: [
        'Retira la rueda → pernos guía del cáliper (chicharra) → cáliper → pastillas → porta-cáliper → disco.',
        'Mide con el pie de metro: pastillas, disco (con cáliper fuera) o tambor y balatas. Compara con el mínimo grabado.',
        'Repuestos de fricción se cambian por eje (ambos lados).',
        'Si abres el circuito (flexible, cáliper, cilindro) hay que purgar: orden RR → RL → FR → FL.',
        'Purga: kit de purga en el despiche → abre el despiche con la punta corona → "Ayudante: bombear freno" hasta que no salgan burbujas → cierra.',
        'Mantén el depósito sobre MIN con el bidón DOT 4: si se vacía, la bomba aspira aire a todo el circuito.',
      ],
      notes: ['Cáliper con fuga: llanta húmeda por dentro, nivel bajo, pedal largo.', 'Disco alabeado: vibración en el volante aunque el espesor esté sobre el mínimo.', 'Flexible obstruido: tira hacia un lado y la rueda queda caliente.'],
    },
    {
      id: 'frontend', title: 'Tren delantero: holguras y despiece',
      procedure: [
        'Con la rueda en el aire, revisa con la Mano: juego en 12–6 = rótula; juego en 3–9 = terminal o axial.',
        'Fuelle de homocinética: grasa salpicada en la llanta. Clac-clac al doblar = homocinética.',
        'Homocinética: rueda → cáliper → rótula → tuerca de punta de eje (impacto) → homocinética.',
        'Axial: primero se retira el terminal de dirección.',
        'Después de cambiar terminal o axial se recomienda alineación.',
      ],
    },
    {
      id: 'electric', title: 'Carga, arranque y fusibles',
      procedure: [
        'Multímetro en VDC sobre la batería: reposo 12,4–12,8 V.',
        'Pide a un ayudante dar arranque (cabina, llave en START) y mide: no debe caer bajo 9,6 V.',
        'Caída de tensión borne → abrazadera dando arranque: > 0,2 V = sulfato. Se limpia con limpiacontactos (batería desconectada).',
        'Motor en marcha: 13,8–14,6 V. Bajo 13 V el alternador no carga.',
        'Clic y no gira: medir terminal 50 en START. Si hay tensión, el motor de partida está malo.',
        'Fusibles y relés: retíralos con la Mano y mide continuidad / resistencia en el banco. También se mide tensión con contacto ON.',
      ],
    },
    {
      id: 'sensors', title: 'Sensores CKP / CMP y ramal',
      procedure: [
        'Escáner: lee DTC y revisa "RPM" dando arranque. Sin RPM = sin señal CKP.',
        'Osciloscopio en la señal CKP dando arranque: línea plana = circuito sin señal.',
        A.ckpType === 'inductive' ? `Desenchufa y mide la resistencia del sensor: ${P.ckpR?.[0]}–${P.ckpR?.[1]} Ω.` : 'Desenchufa y mide la referencia de 5 V con contacto ON (lado ramal).',
        'Mide continuidad del enchufe y del ramal hacia la ECU (contacto OFF).',
        'Terminales sulfatados → limpiacontactos. Cable cortado → empalme + huincha aisladora con la batería desconectada. No cambies el sensor si está bueno.',
      ],
    },
  ];
  if (gas) {
    s.push(
      {
        id: 'ign', title: 'Encendido e inyección (falla de cilindro)',
        procedure: [
          'Escáner: DTC P030X indica el cilindro. Revisa contadores de falla en datos en vivo.',
          'Test de actuadores "Balance de cilindros": el cilindro que no cambia las RPM al cortarse es el que falla.',
          A.ignition === 'cop' ? 'Intercambia o mide la bobina COP del cilindro: secundario torre–pin 2.' : 'Mide el paquete de bobinas: primario y ambos secundarios (torres 1-4 y 2-3).',
          'Saca la bujía (dado 16 mm) e inspecciónala: fisura, carbón, luz de electrodo.',
          'Inyector: resistencia y pulso en el osciloscopio. Un inyector tapado mide bien eléctricamente.',
          'Si todo lo eléctrico está bien: compresímetro en todos los cilindros (sacar bujías).',
        ],
      },
      {
        id: 'fuel', title: 'Alimentación de combustible y aire',
        procedure: [
          'Manómetro en la válvula Schrader del riel. Contacto ON: debe subir a la presión nominal.',
          '0 bar: revisa fusible F18 y relé R4 (pin 87 con contacto ON) y la alimentación en el enchufe de la bomba.',
          'Presión baja con alimentación correcta: bomba desgastada.',
          'MAF: señal en ralentí y g/s en datos en vivo. STFT sobre +10 % = mezcla pobre. Limpiar con limpiacontactos (desenchufado).',
          'Sonda lambda: en el osciloscopio debe oscilar 0,1–0,9 V. Plana en ~0,45 V = sonda lenta.',
          'Ralentí bajo con P0506: limpiar el cuerpo de aceleración con limpiacontactos.',
        ],
      },
    );
  } else {
    s.push({
      id: 'diesel', title: 'Diésel Common Rail',
      procedure: [
        'Compara presión de riel DESEADA vs REAL en el escáner (datos en vivo).',
        'Manómetro de vacío a la salida del filtro: más vacío que lo nominal = filtro tapado. Tras cambiarlo, ceba con el bombín.',
        'SCV: resistencia de bobina y señal PWM en el osciloscopio.',
        'RPS: señal 1,0–1,6 V en ralentí; picos erráticos en el osciloscopio = sensor malo.',
        'Bujías incandescentes: retira el terminal y mide cada una (OL = cortada). Escáner: test de incandescencia.',
      ],
    });
  }
  s.push({
    id: 'engine', title: 'Motor: compresión y aceite',
    procedure: [
      `Compresión: saca ${gas ? 'la bujía' : 'la bujía incandescente'} del cilindro, rosca el compresímetro y da arranque. Mide al menos dos cilindros para comparar.`,
      `Nominal ${P.compNominal} ${P.compUnit}, mínimo ${P.compMin} ${P.compUnit}. Un cilindro bajo = falla mecánica: derivar a rectificadora (no cambiar bobinas ni inyectores).`,
      `Aceite: revisa la varilla con la Mano. Rellena con el bidón de aceite (${P.oilSpec}, ${P.oilLiters} L de capacidad).`,
    ],
  });
  s.push({
    id: 'delivery', title: 'Protocolo de entrega',
    procedure: [
      'Todas las ruedas montadas y torqueadas a especificación.',
      'Si se abrió el circuito de freno: purgado y nivel DOT 4 entre MIN y MAX.',
      'Borra los DTC después de reparar y verifica que no vuelvan.',
      'Haz la prueba de ruta desde la cabina antes de entregar.',
      'Reemplazar piezas buenas se descuenta de la ganancia y de la nota.',
    ],
  });
  return s;
}
