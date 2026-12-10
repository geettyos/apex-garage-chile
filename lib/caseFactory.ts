/* =====================================================================
 * Generador procedural de casos: vehículo + 1 a 3 fallas combinables +
 * cliente chileno. Cada combinación es única (lado, cilindro, desgaste).
 * ===================================================================== */
import type { ArchId, CaseFault, Corner, Job, RequiredRepair, Urgency } from '@/types/simulator';
import { CORNERS } from '@/types/simulator';
import { ARCHS, ARCH_LIST, buildVehicleParts } from '@/data/vehicles';
import { FAULTS, SYSTEM_FILTERS, type FaultDef } from '@/data/faults';
import { CLIENT_NAMES, COLORS, COMUNAS, URGENCY_NOTES, initialsOf, pick, randInt, randomPhone, randomPlate, randomVin } from '@/data/clients';
import { resolveId, resolveText, uid, type CasePh } from '@/lib/format';
import { activeDtcs } from '@/lib/vehicleModel';

export interface CaseOptions {
  archId?: ArchId | 'any';
  system?: string;
  faultId?: string;
}

function makePh(def: FaultDef): CasePh {
  const S: 'L' | 'R' = Math.random() < 0.5 ? 'L' : 'R';
  const A: 'F' | 'R' = def.side === 'rear' ? 'R' : def.side === 'front' ? 'F' : Math.random() < 0.5 ? 'F' : 'R';
  const N = randInt(1, 4);
  let M = randInt(1, 4);
  while (M === N) M = randInt(1, 4);
  return { S, O: S === 'L' ? 'R' : 'L', A, N, M };
}

function partsOf(def: FaultDef, ph: CasePh): string[] {
  return [...def.faults.map((f) => resolveId(f.part, ph)), ...def.required.flatMap((r) => (r.parts ?? []).map((p) => resolveId(p, ph)))];
}

/** Elige 1–3 fallas compatibles para la arquitectura. */
function pickFaults(archId: ArchId, opts: CaseOptions): { def: FaultDef; ph: CasePh }[] {
  const pool = FAULTS.filter((f) => f.archs.includes(archId));
  const filter = SYSTEM_FILTERS.find((s) => s.id === opts.system);
  let primaryPool = filter && filter.systems.length ? pool.filter((f) => filter.systems.includes(f.system)) : pool;
  if (opts.faultId) primaryPool = pool.filter((f) => f.id === opts.faultId);
  if (!primaryPool.length) primaryPool = pool;
  const first = pick(primaryPool);
  const chosen = [{ def: first, ph: makePh(first) }];
  const r = Math.random();
  const extra = opts.faultId ? 0 : r < 0.5 ? 0 : r < 0.9 ? 1 : 2;
  let guard = 0;
  while (chosen.length < 1 + extra && guard++ < 40) {
    const cand = pick(pool);
    if (chosen.some((c) => c.def.id === cand.id)) continue;
    if (cand.group && chosen.some((c) => c.def.group === cand.group)) continue;
    // un solo sistema "sin arranque" o de alimentación por caso
    if (cand.group === 'noStart' && chosen.some((c) => c.def.group === 'fuelSupply' || c.def.group === 'misfire')) continue;
    if ((cand.group === 'fuelSupply' || cand.group === 'misfire') && chosen.some((c) => c.def.group === 'noStart')) continue;
    if (cand.system === chosen[0].def.system && Math.random() < 0.6) continue;
    const ph = makePh(cand);
    const used = new Set(chosen.flatMap((c) => partsOf(c.def, c.ph)));
    if (partsOf(cand, ph).some((p) => used.has(p))) continue;
    chosen.push({ def: cand, ph });
  }
  return chosen;
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function createJob(opts: CaseOptions = {}): Job {
  const archId: ArchId = opts.archId && opts.archId !== 'any' ? opts.archId : pick(ARCH_LIST);
  const A = ARCHS[archId];
  const chosen = pickFaults(archId, opts);
  const parts = buildVehicleParts(archId);

  const air: Record<Corner, number> = { FL: 0, FR: 0, RL: 0, RR: 0 };
  let reservoirPct = 72 + Math.random() * 10;
  let fluidDark = false;
  let batterySoc = 88 + Math.random() * 10;
  let oilPct = 55 + Math.random() * 18;
  const required: RequiredRepair[] = [];
  const acceptable: string[] = [];
  const faults: CaseFault[] = [];
  const symptoms: string[] = [];
  const history: string[] = [];
  let hours = 0;
  let minutes = 0;
  let budget = 0;
  let difficulty = 1;
  let needsScan = false;

  for (const { def, ph } of chosen) {
    for (const f of def.faults) {
      const p = parts[resolveId(f.part, ph)];
      if (!p) continue;
      if (f.faulty !== false) {
        p.faulty = true;
        p.faultMode = f.faultMode;
      }
      p.defects = Array.from(new Set([...p.defects.filter((d) => d !== 'rust' || !f.defects?.length), ...(f.defects ?? [])]));
      if (f.health != null) p.health = f.health;
      if (f.measureRel && p.measurement) {
        const [a, b] = f.measureRel;
        p.measurement.actual = Math.round((p.measurement.limit + a + Math.random() * (b - a)) * 100) / 100;
      }
    }
    if (def.brake?.air) {
      for (const [k, v] of Object.entries(def.brake.air)) {
        const c = resolveId(k, ph) as Corner;
        if (CORNERS.includes(c)) air[c] = Math.max(air[c], v);
      }
    }
    if (def.brake?.reservoirPct != null) reservoirPct = Math.min(reservoirPct, def.brake.reservoirPct);
    if (def.brake?.fluidDark) fluidDark = true;
    if (def.engine?.batterySoc != null) batterySoc = Math.min(batterySoc, def.engine.batterySoc);
    if (def.engine?.oilPct != null) oilPct = def.engine.oilPct;
    // Reparaciones (una sola purga / relleno aunque haya dos fallas hidráulicas)
    for (const r of def.required) {
      const label = resolveText(r.label, ph);
      if ((r.type === 'bleed' || r.type === 'refill') && required.some((x) => x.type === r.type)) continue;
      required.push({ ...r, label, parts: r.parts?.map((p) => resolveId(p, ph)) });
    }
    acceptable.push(...(def.acceptable ?? []).map((a) => resolveId(a, ph)));
    faults.push({
      defId: def.id,
      title: resolveText(def.title, ph),
      system: def.system,
      rootCause: resolveText(def.rootCause, ph),
      parts: def.faults.filter((f) => f.faulty !== false).map((f) => resolveId(f.part, ph)),
      repairs: def.required.map((r) => resolveText(r.label, ph)),
    });
    symptoms.push(...def.symptoms.map((s) => resolveText(s, ph)));
    history.push(...(def.history ?? []));
    hours += def.hours;
    minutes += def.minutes;
    budget += def.budget[0] + Math.random() * (def.budget[1] - def.budget[0]);
    difficulty = Math.max(difficulty, def.difficulty);
    if (def.needsScan) needsScan = true;
  }

  const [first, ...rest] = chosen;
  let story = resolveText(pick(first.def.stories), first.ph);
  for (const r of rest) story += ` Además, ${lowerFirst(resolveText(pick(r.def.stories), r.ph))}`;

  const km = Math.round(randInt(A.kmRange[0], A.kmRange[1]) / 100) * 100;
  history.unshift(`${Math.round(km / 10000) * 10000 - 10000 > 0 ? (Math.round(km / 10000) * 10000 - 10000).toLocaleString('es-CL') : '10.000'} km: mantención con cambio de aceite y filtros`);

  const who = pick(CLIENT_NAMES);
  const urgency: Urgency = pick(['baja', 'media', 'media', 'alta']);
  const color = pick(COLORS);
  const now = Date.now();
  const code = `OT-${String(randInt(1000, 9999))}`;

  const job: Job = {
    id: uid(),
    archId,
    case: {
      code,
      title: first.def.complaint,
      faults,
      required,
      acceptable,
      focus: first.def.focus,
      flatRateHours: Math.round(hours * 10) / 10,
      targetMinutes: minutes,
      difficulty: Math.min(3, difficulty + (chosen.length > 1 ? 1 : 0)) as 1 | 2 | 3,
      needsScan,
    },
    startedAt: now,
    lastWorkAt: now,
    lastRoadTestAt: null,
    client: {
      name: who.name,
      occupation: who.occupation,
      comuna: pick(COMUNAS),
      phone: randomPhone(),
      urgency,
      urgencyNote: pick(URGENCY_NOTES[urgency]),
      budget: Math.round(budget / 5000) * 5000,
      initials: initialsOf(who.name),
    },
    vehicle: {
      model: `${A.short} · ${pick(A.models)}`,
      year: randInt(A.yearRange[0], A.yearRange[1]),
      km,
      color: color.name,
      colorHex: color.hex,
      plate: randomPlate(),
      vin: randomVin(),
    },
    story,
    symptoms: Array.from(new Set(symptoms)),
    history: Array.from(new Set(history)),
    parts,
    brake: {
      reservoirPct,
      minPct: 30,
      maxPct: 90,
      air,
      lastFlow: { FL: null, FR: null, RL: null, RR: null },
      bleedSequence: [],
      pedalTravel: 0.3,
      pumps: 0,
      fluidDark,
      lastPumpAt: 0,
    },
    lift: 0,
    key: 'OFF',
    engine: {
      running: false,
      cranking: false,
      crankMs: 0,
      runMs: 0,
      rpm: 0,
      throttle: 0,
      coolantC: randInt(9, 16),
      fuelPrimed: true,
      primePumps: 0,
      misfireCounts: [0, 0, 0, 0],
      noStartLogged: false,
      cutCylinder: null,
      cutUntil: 0,
      batterySoc,
      oilPct,
      crankAttempts: 0,
    },
    handbrake: true,
    dtcStored: [],
    dtcRead: false,
    dtcClearedAt: null,
    inventory: { 'INS-DOT4': 500, 'INS-OIL': 2 },
    orders: [],
    partsCost: 0,
    consumablesUsed: {},
    findings: [],
    roadTests: [],
    compression: { cyl: null, readings: {} },
    fuelGauge: null,
    penalties: [],
    spills: 0,
  };
  job.dtcStored = activeDtcs(job, 'static');
  return job;
}
