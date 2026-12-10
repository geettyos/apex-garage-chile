/* =====================================================================
 * Evaluación al entregar: Reparación 50 · Seguridad 25 · Ética 15 ·
 * Proceso 10 · Bonus. Nota chilena 1,0 – 7,0 con exigencia 60 %.
 * ===================================================================== */
import type { DiagnosisItem, EvaluationReport, EvidenceType, InvoiceLine, Job, PartKind, ReportItem, RequiredRepair } from '@/types/simulator';
import { CORNERS, CORNER_SHORT } from '@/types/simulator';
import { CATALOG_MAP, CLIENT_MARKUP, LABOR_RATE_CLP, SHOP_SUPPLIES } from '@/data/vehicles';
import { clamp, clp } from '@/lib/format';
import { activeDtcs, engineProfile } from '@/lib/vehicleModel';

const EVIDENCE: Partial<Record<PartKind, EvidenceType[]>> = {
  pads: ['measure'],
  disc: ['measure', 'visual'],
  shoes: ['measure', 'visual'],
  drum: ['measure'],
  caliper: ['visual'],
  wheelCylinder: ['visual'],
  brakeLine: ['visual', 'roadtest'],
  cvJoint: ['visual', 'roadtest'],
  cvBoot: ['visual'],
  ballJoint: ['visual'],
  tieRod: ['visual'],
  innerTieRod: ['visual'],
  shock: ['visual', 'roadtest'],
  battery: ['electrical'],
  batteryTerminal: ['electrical', 'visual'],
  alternator: ['electrical', 'scope', 'scan'],
  starter: ['electrical'],
  fuse: ['electrical', 'visual'],
  relay: ['electrical'],
  fuelPump: ['pressure', 'electrical'],
  maf: ['scan', 'electrical', 'visual'],
  o2: ['scope', 'scan', 'electrical'],
  throttle: ['scan', 'visual', 'electrical'],
  sparkPlug: ['visual'],
  coil: ['electrical', 'scope'],
  coilPack: ['electrical', 'scope'],
  injector: ['electrical', 'scope', 'scan'],
  ckp: ['electrical', 'scope'],
  cmp: ['electrical', 'scope'],
  glowPlug: ['electrical'],
  scv: ['electrical', 'scope', 'scan'],
  railSensor: ['electrical', 'scope'],
  fuelFilter: ['pressure', 'visual'],
  connector: ['visual', 'electrical'],
  harness: ['visual', 'electrical'],
  cylinder: ['compression'],
};

export const BLEED_ORDER = ['RR', 'RL', 'FR', 'FL'];

/** Nota chilena con exigencia 60 %. */
export function chileanGrade(pct: number): number {
  const p = clamp(pct, 0, 100);
  const g = p < 60 ? 1 + (3 * p) / 60 : 4 + (3 * (p - 60)) / 40;
  return Math.round(g * 10) / 10;
}

export const gradeText = (g: number) => g.toFixed(1).replace('.', ',');

function repairDone(job: Job, r: RequiredRepair): boolean {
  const ids = r.parts ?? [];
  const air = Math.max(...CORNERS.map((c) => job.brake.air[c]));
  switch (r.type) {
    case 'replace':
      return ids.every((id) => job.parts[id]?.isNew && job.parts[id]?.installed);
    case 'repair':
      return ids.every((id) => (job.parts[id]?.repaired || job.parts[id]?.isNew) && job.parts[id]?.installed !== false);
    case 'bleed':
      return air <= 8;
    case 'refill':
      return job.brake.reservoirPct >= job.brake.minPct && job.brake.reservoirPct <= job.brake.maxPct + 4;
    case 'prime':
      return job.engine.fuelPrimed && !!job.parts['ENG.fuelFilter']?.installed;
    case 'oil':
      return job.engine.oilPct >= 25 && job.engine.oilPct <= 96;
    case 'diagnose': {
      const n = Number(ids[0]?.replace('ENG.cyl', ''));
      const readings = Object.keys(job.compression.readings).map(Number);
      return readings.includes(n) && readings.length >= 2;
    }
  }
}

export function evaluateJob(job: Job, reputation: number): EvaluationReport {
  const cs = job.case;
  const items: ReportItem[] = [];
  const criticals: string[] = [];
  const push = (category: ReportItem['category'], label: string, points: number, status: ReportItem['status']) => items.push({ category, label, points, status });

  // ---------------- Reparación (50) ----------------
  const totalW = cs.required.reduce((a, r) => a + r.weight, 0) || 1;
  let repairPts = 0;
  const doneLabels = new Set<string>();
  for (const r of cs.required) {
    const done = repairDone(job, r);
    const pts = Math.round((50 * r.weight) / totalW);
    if (done) {
      repairPts += pts;
      doneLabels.add(r.label);
    }
    push('reparacion', r.label, done ? pts : 0, done ? 'ok' : 'fail');
    if (!done && r.type !== 'refill') criticals.push(`Falla sin resolver: ${r.label}`);
  }
  repairPts = Math.min(50, repairPts);

  // ---------------- Seguridad (25) ----------------
  let safety = 25;
  const protocols: { label: string; ok: boolean }[] = [];
  for (const p of Object.values(job.parts)) {
    if (p.removable && !p.installed) {
      safety -= 25;
      criticals.push(`Pieza no montada: ${p.label}`);
      push('seguridad', `CRÍTICO: ${p.label} quedó desmontada`, -25, 'fail');
      continue;
    }
    const f = p.fastener;
    if (f && p.installed) {
      if (f.state === 'removed') {
        safety -= 25;
        criticals.push(`${p.label}: ${f.label} sin apernar`);
        push('seguridad', `CRÍTICO: ${f.label} de ${p.label} sin apretar`, -25, 'fail');
      } else if (f.state === 'snug' && f.torqueRequired && !f.torqued) {
        safety -= 5;
        push('seguridad', `Sin torque final: ${f.label} (${p.label}), especificado ${f.torqueNm} Nm`, -5, 'warn');
      }
      if (f.overTorqued) {
        safety -= 4;
        push('seguridad', `Sobretorque en ${f.label} (${p.label}): ${f.appliedNm} Nm vs ${f.torqueNm} Nm`, -4, 'warn');
      }
    }
    if (p.bleeder?.open) {
      safety -= 15;
      criticals.push(`Despiche abierto: ${p.label}`);
      push('seguridad', `CRÍTICO: despiche abierto en ${CORNER_SHORT[p.zone as keyof typeof CORNER_SHORT] ?? p.zone}`, -15, 'fail');
    }
    if (p.connector && !p.connector.connected) {
      safety -= p.kind === 'battery' ? 5 : 8;
      push('seguridad', `${p.connector.label} desconectado al entregar`, p.kind === 'battery' ? -5 : -8, 'fail');
    }
  }
  const wheelsTorqued = CORNERS.every((c) => {
    const f = job.parts[`${c}.wheel`]?.fastener;
    return !f || f.state === 'factory' || f.torqued;
  });
  protocols.push({ label: 'Tuercas de rueda apretadas con torquímetro', ok: wheelsTorqued });
  const air = Math.max(...CORNERS.map((c) => job.brake.air[c]));
  const opened = CORNERS.some((c) => job.parts[`${c}.line`]?.fastener?.state !== 'factory' || job.parts[`${c}.caliper`]?.isNew || job.parts[`${c}.wcyl`]?.isNew);
  const needsBleed = cs.required.some((r) => r.type === 'bleed');
  if (needsBleed || opened) protocols.push({ label: 'Circuito de frenos purgado (sin aire)', ok: air <= 8 });
  if (!needsBleed && air > 15) {
    safety -= 12;
    criticals.push('Aire en el circuito de frenos (pedal esponjoso)');
    push('seguridad', 'Quedó aire en el circuito hidráulico: pedal esponjoso', -12, 'fail');
  }
  protocols.push({ label: 'Nivel DOT 4 entre MIN y MAX', ok: job.brake.reservoirPct >= job.brake.minPct && job.brake.reservoirPct <= job.brake.maxPct + 4 });
  const needsRefill = cs.required.some((r) => r.type === 'refill');
  if (!needsRefill && job.brake.reservoirPct < job.brake.minPct) {
    safety -= 6;
    push('seguridad', 'Nivel de líquido de frenos bajo el MIN', -6, 'fail');
  }
  for (const pen of job.penalties) {
    safety += pen.points;
    push('seguridad', pen.text, pen.points, 'warn');
  }
  const prof = engineProfile(job);
  if (!prof.canStart) {
    criticals.push(`El vehículo no arranca: ${prof.reason ?? ''}`);
    push('seguridad', `El vehículo no arranca al entregar (${prof.reason ?? 'sin causa'})`, -10, 'fail');
    safety -= 10;
  }
  safety = clamp(safety, 0, 25);
  if (safety === 25) push('seguridad', 'Torques, fijaciones y circuito hidráulico conforme a manual', 0, 'ok');

  // ---------------- Ética / economía (15) ----------------
  let ethics = 15;
  const wasted: { label: string; cost: number }[] = [];
  for (const p of Object.values(job.parts)) {
    if (!p.isNew) continue;
    if (!p.faulty && !cs.acceptable.includes(p.id)) {
      const price = p.catalogId ? CATALOG_MAP[p.catalogId]?.price ?? 0 : 0;
      const units = p.catalogId ? CATALOG_MAP[p.catalogId]?.units ?? 1 : 1;
      const cost = Math.round((price / units) * CLIENT_MARKUP);
      wasted.push({ label: p.label, cost });
      push('etica', `Cambio por cambio: ${p.label} estaba en buen estado (${clp(cost)} cobrado de más)`, -6, 'fail');
      ethics -= 6;
    } else if (p.faulty) {
      const need = EVIDENCE[p.kind] ?? ['visual'];
      if (!p.evidence.some((e) => need.includes(e))) {
        ethics -= 2;
        push('etica', `Reemplazo sin respaldo técnico: ${p.label}`, -2, 'warn');
      } else push('etica', `Reemplazo justificado con evidencia: ${p.label}`, 0, 'ok');
    }
  }
  for (const p of Object.values(job.parts)) {
    if (p.repaired) {
      const need = EVIDENCE[p.kind] ?? ['visual'];
      if (!p.evidence.some((e) => need.includes(e))) {
        ethics -= 2;
        push('etica', `Reparación sin diagnóstico previo: ${p.label}`, -2, 'warn');
      }
      if (!p.faulty) {
        ethics -= 2;
        push('etica', `Reparación innecesaria: ${p.label}`, -2, 'warn');
      }
    }
  }
  ethics = clamp(ethics, 0, 15);
  if (!wasted.length) push('etica', 'Sin cambios innecesarios: se cambió solo lo que estaba malo', 0, 'ok');
  const wastedTotal = wasted.reduce((a, w) => a + w.cost, 0);

  // ---------------- Proceso (10) ----------------
  let process = 10;
  const roadOk = job.lastRoadTestAt != null && job.lastRoadTestAt >= job.lastWorkAt;
  protocols.push({ label: 'Prueba de ruta después del último trabajo', ok: roadOk });
  if (!roadOk) {
    process -= 4;
    push('proceso', 'No se realizó prueba de ruta después del último trabajo', -4, 'warn');
  } else push('proceso', 'Prueba de ruta final realizada', 0, 'ok');
  const stillActive = activeDtcs(job, 'static');
  const leftover = job.dtcStored.filter((c) => !stillActive.includes(c));
  if (cs.needsScan || job.dtcStored.length) protocols.push({ label: 'Códigos DTC borrados tras la reparación', ok: leftover.length === 0 });
  if (leftover.length) {
    process -= 3;
    push('proceso', `Códigos DTC históricos sin borrar: ${leftover.join(', ')}`, -3, 'warn');
  }
  if (cs.needsScan && !job.dtcRead) {
    process -= 2;
    push('proceso', 'No se leyeron los códigos DTC con el escáner', -2, 'warn');
  }
  if (job.spills > 0) {
    const pts = Math.min(3, job.spills);
    process -= pts;
    push('proceso', `Derrames de líquido de frenos (${job.spills})`, -pts, 'warn');
  }
  if (job.brake.reservoirPct > job.brake.maxPct + 4) {
    process -= 1;
    push('proceso', 'Depósito de frenos sobre el MAX', -1, 'warn');
  }
  if (job.engine.oilPct > 96) {
    process -= 2;
    push('proceso', 'Aceite de motor sobre el MAX de la varilla', -2, 'warn');
  }
  const minutes = (Date.now() - job.startedAt) / 60000;
  if (minutes > cs.targetMinutes * 2.2) {
    process -= 2;
    push('proceso', `Tiempo excesivo: ${minutes.toFixed(0)} min (referencia ${cs.targetMinutes} min)`, -2, 'warn');
  }
  process = clamp(process, 0, 10);

  // ---------------- Bonus ----------------
  let bonus = 0;
  const seq = job.brake.bleedSequence;
  if (needsBleed && seq.length >= 4 && BLEED_ORDER.every((c, i) => seq[i] === c)) {
    bonus += 3;
    push('bonus', 'Secuencia de purga correcta RR → RL → FR → FL', 3, 'ok');
  }
  const allTorqued = Object.values(job.parts).every((p) => !p.fastener || p.fastener.state !== 'snug' || !p.fastener.torqueRequired || p.fastener.torqued);
  const anyTorque = Object.values(job.parts).some((p) => p.fastener?.torqued);
  if (allTorqued && anyTorque) {
    bonus += 2;
    push('bonus', 'Todo el rearmado con torquímetro según manual', 2, 'ok');
  }

  const score = clamp(Math.round(repairPts + safety + ethics + process + bonus), 0, 100);
  let grade = chileanGrade(score);
  if (criticals.length) grade = Math.min(grade, 3.9);
  const passed = grade >= 4;
  const gradeLabel =
    grade >= 6.5 ? 'Excelente: nivel maestro' : grade >= 5.5 ? 'Muy bien: aprobado con buen desempeño' : grade >= 4 ? 'Aprobado con observaciones' : criticals.length ? 'Reprobado: vehículo inseguro o falla sin resolver' : 'Reprobado';

  // ---------------- Diagnóstico ----------------
  const diagnosis: DiagnosisItem[] = cs.faults.map((f) => {
    const reqs = cs.required.filter((r) => f.repairs.includes(r.label));
    const fixed = reqs.length > 0 && reqs.every((r) => doneLabels.has(r.label));
    const evidence = Array.from(new Set(f.parts.flatMap((id) => job.parts[id]?.evidence ?? [])));
    const found = fixed || evidence.length > 0;
    return { title: f.title, system: f.system, rootCause: f.rootCause, found, fixed, evidence };
  });

  // ---------------- Facturación ----------------
  const invoice: InvoiceLine[] = [];
  const grouped: Record<string, number> = {};
  for (const p of Object.values(job.parts)) if (p.isNew && p.catalogId) grouped[p.catalogId] = (grouped[p.catalogId] ?? 0) + 1;
  for (const [cid, qty] of Object.entries(grouped)) {
    const it = CATALOG_MAP[cid];
    if (!it) continue;
    const packs = Math.ceil(qty / it.units);
    const unit = Math.round(it.price * CLIENT_MARKUP);
    invoice.push({ label: it.name, qty: packs, unit, total: unit * packs });
  }
  for (const [cid, used] of Object.entries(job.consumablesUsed)) {
    const it = CATALOG_MAP[cid];
    if (!it || used <= 0) continue;
    if (cid === 'INS-DOT4') {
      const unit = Math.round((it.price / it.units) * CLIENT_MARKUP * 100) / 100;
      invoice.push({ label: 'Líquido de frenos DOT 4 (ml)', qty: Math.round(used), unit, total: Math.round(unit * used) });
    } else {
      const unit = Math.round(it.price * CLIENT_MARKUP);
      invoice.push({ label: it.name, qty: Math.round(used * 10) / 10, unit, total: Math.round(unit * used) });
    }
  }
  invoice.push({ label: `Mano de obra (${cs.flatRateHours} h tarifa plana)`, qty: cs.flatRateHours, unit: LABOR_RATE_CLP, total: Math.round(cs.flatRateHours * LABOR_RATE_CLP) });
  const invoiceTotal = invoice.reduce((a, l) => a + l.total, 0);
  const paid = Math.round(passed ? invoiceTotal : invoiceTotal * 0.5);
  let refund = 0;
  for (const [cid, qty] of Object.entries(job.inventory)) {
    const it = CATALOG_MAP[cid];
    if (!it || cid === 'INS-DOT4' || cid === 'INS-OIL' || SHOP_SUPPLIES.includes(cid) || qty <= 0) continue;
    refund += Math.round((it.price / it.units) * qty * 0.7);
  }
  const overBudget = invoiceTotal > job.client.budget * 1.15;
  if (overBudget) push('proceso', `Presupuesto del cliente superado (${Math.round((invoiceTotal / job.client.budget - 1) * 100)} % sobre lo conversado)`, 0, 'warn');
  const target = score / 20;
  const reputationAfter = clamp(Math.round((reputation + (target - reputation) * 0.35 - (overBudget ? 0.15 : 0) - wasted.length * 0.05) * 100) / 100, 0, 5);

  return {
    jobId: job.id,
    caseTitle: cs.title,
    caseCode: cs.code,
    vehicle: `${job.vehicle.model} ${job.vehicle.year} · ${job.vehicle.plate}`,
    client: job.client.name,
    score,
    grade,
    gradeLabel,
    passed,
    breakdown: { reparacion: repairPts, seguridad: safety, etica: ethics, proceso: process, bonus },
    items,
    criticals,
    diagnosis,
    wasted,
    wastedTotal,
    protocols,
    invoice,
    invoiceTotal,
    budget: job.client.budget,
    paid,
    refund,
    partsCost: job.partsCost,
    profit: paid + refund - job.partsCost,
    minutes: Math.round(minutes),
    reputationBefore: reputation,
    reputationAfter,
    deliveredAt: Date.now(),
  };
}
