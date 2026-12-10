/* Generador de casos únicos: escenario + variante + lado/cilindro + cliente. */
import type { Corner, Job, Placeholders, Urgency } from '@/types/simulator';
import { CORNERS } from '@/types/simulator';
import { ARCHS, buildVehicleParts } from '@/data/vehicles';
import { SCENARIOS, SCENARIO_MAP } from '@/data/scenarios';
import { CLIENT_NAMES, COLORS, COMUNAS, URGENCY_NOTES, initialsOf, pick, randInt, randomPhone, randomPlate, randomVin } from '@/data/clients';
import { resolvePh, resolveText, uid } from '@/lib/format';
import { activeDtcs } from '@/lib/vehicleModel';

export interface JobOffer {
  scenarioId: string;
  clientName: string;
  plate: string;
  story: string;
}

export function createJob(scenarioId?: string, variantId?: string): Job {
  const scenario = (scenarioId && SCENARIO_MAP[scenarioId]) || pick(SCENARIOS);
  const variant = (variantId && scenario.variants.find((v) => v.id === variantId)) || pick(scenario.variants);
  const A = ARCHS[scenario.archId];
  const S: 'L' | 'R' = Math.random() < 0.5 ? 'L' : 'R';
  const N = randInt(1, 4);
  let M = randInt(1, 4);
  while (M === N) M = randInt(1, 4);
  const ph: Placeholders = { S, O: S === 'L' ? 'R' : 'L', N, M };

  const parts = buildVehicleParts(scenario.archId);
  for (const f of variant.faults) {
    const id = resolvePh(f.part, ph);
    const p = parts[id];
    if (!p) continue;
    const faulty = f.faulty !== false;
    if (faulty) {
      p.faulty = true;
      p.faultMode = f.faultMode;
    }
    p.defects = Array.from(new Set([...p.defects, ...(f.defects ?? [])]));
    if (f.health != null) p.health = f.health;
    if (f.measure && p.measurement) {
      const [a, b] = f.measure;
      p.measurement.actual = Math.round((a + Math.random() * (b - a)) * 100) / 100;
    }
  }

  const air: Record<Corner, number> = { FL: 0, FR: 0, RL: 0, RR: 0 };
  if (variant.brake?.air) {
    for (const [k, v] of Object.entries(variant.brake.air)) {
      const c = resolvePh(k, ph) as Corner;
      if (CORNERS.includes(c)) air[c] = v;
    }
  }

  const who = pick(CLIENT_NAMES);
  const urgency: Urgency = pick(['baja', 'media', 'media', 'alta']);
  const [bMin, bMax] = scenario.budgetRange;
  const budget = Math.round((bMin + Math.random() * (bMax - bMin)) / 5000) * 5000;
  const now = Date.now();
  const stories = scenario.stories;

  const job: Job = {
    id: uid(),
    scenarioId: scenario.id,
    variantId: variant.id,
    archId: scenario.archId,
    startedAt: now,
    lastWorkAt: now,
    lastRoadTestAt: null,
    placeholders: ph,
    client: {
      name: who.name,
      occupation: who.occupation,
      comuna: pick(COMUNAS),
      phone: randomPhone(),
      urgency,
      urgencyNote: pick(URGENCY_NOTES[urgency]),
      budget,
      initials: initialsOf(who.name),
    },
    vehicle: {
      model: `${A.short} · ${pick(A.models)}`,
      year: randInt(A.yearRange[0], A.yearRange[1]),
      km: Math.round(randInt(A.kmRange[0], A.kmRange[1]) / 100) * 100,
      color: pick(COLORS),
      plate: randomPlate(),
      vin: randomVin(),
    },
    story: resolveText(variant.stories?.length ? pick(variant.stories) : pick(stories), ph),
    symptoms: scenario.symptoms.map((s) => resolveText(s, ph)),
    history: scenario.history,
    parts,
    brake: {
      reservoirPct: variant.brake?.reservoirPct ?? 78,
      minPct: 30,
      maxPct: 90,
      air,
      lastFlow: { FL: null, FR: null, RL: null, RR: null },
      bleedSequence: [],
      pedalTravel: 0.3,
      pumps: 0,
      fluidDark: !!variant.brake?.fluidDark,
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
    },
    dtcStored: [],
    dtcRead: false,
    dtcClearedAt: null,
    inventory: { 'INS-DOT4': 500 },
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

export function makeOffers(count = 3): JobOffer[] {
  const pool = [...SCENARIOS].sort(() => Math.random() - 0.5).slice(0, count);
  return pool.map((s) => ({
    scenarioId: s.id,
    clientName: pick(CLIENT_NAMES).name,
    plate: randomPlate(),
    story: pick(s.stories),
  }));
}
