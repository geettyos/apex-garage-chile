/* =====================================================================
 * Sistema de evaluación detallado al entregar el vehículo.
 * Reparación 50 · Seguridad 25 · Ética/economía 15 · Proceso 10 · Bonus
 * ===================================================================== */
import type { EvaluationReport, EvidenceType, InvoiceLine, Job, PartKind, ReportItem, ScenarioDef, ScenarioVariant } from '@/types/simulator';
import { CORNERS, CORNER_SHORT } from '@/types/simulator';
import { CATALOG_MAP, CLIENT_MARKUP, LABOR_RATE_CLP } from '@/data/vehicles';
import { clamp, resolvePh, resolveText } from '@/lib/format';
import { activeDtcs, engineProfile } from '@/lib/vehicleModel';

const EVIDENCE: Partial<Record<PartKind, EvidenceType[]>> = {
  pads: ['measure'],
  disc: ['measure'],
  shoes: ['measure', 'visual'],
  drum: ['measure'],
  caliper: ['visual'],
  wheelCylinder: ['visual'],
  cvJoint: ['visual', 'roadtest'],
  cvBoot: ['visual'],
  ballJoint: ['visual'],
  tieRod: ['visual'],
  shock: ['visual'],
  sparkPlug: ['visual'],
  coil: ['electrical', 'scope'],
  coilPack: ['electrical', 'scope'],
  injector: ['electrical', 'scope'],
  ckp: ['electrical', 'scope'],
  cmp: ['electrical', 'scope'],
  glowPlug: ['electrical'],
  scv: ['electrical', 'scope', 'scan'],
  railSensor: ['electrical', 'scope'],
  fuelFilter: ['pressure', 'visual'],
  connector: ['visual', 'electrical'],
  harness: ['visual', 'electrical'],
};

export const BLEED_ORDER = ['RR', 'RL', 'FR', 'FL'];

export function evaluateJob(job: Job, scenario: ScenarioDef, variant: ScenarioVariant, reputation: number): EvaluationReport {
  const ph = job.placeholders;
  const items: ReportItem[] = [];
  const criticals: string[] = [];
  const push = (category: ReportItem['category'], label: string, points: number, status: ReportItem['status']) => items.push({ category, label, points, status });

  // ---------------- Reparación (50) ----------------
  const totalW = variant.required.reduce((a, r) => a + r.weight, 0) || 1;
  let repairPts = 0;
  const air = CORNERS.map((c) => job.brake.air[c]);
  for (const r of variant.required) {
    const ids = (r.parts ?? []).map((p) => resolvePh(p, ph));
    let done = false;
    switch (r.type) {
      case 'replace':
        done = ids.every((id) => job.parts[id]?.isNew && job.parts[id]?.installed);
        break;
      case 'repair':
        done = ids.every((id) => job.parts[id]?.repaired || job.parts[id]?.isNew);
        break;
      case 'bleed':
        done = Math.max(...air) <= 8;
        break;
      case 'refill':
        done = job.brake.reservoirPct >= job.brake.minPct && job.brake.reservoirPct <= job.brake.maxPct + 4;
        break;
      case 'prime':
        done = job.engine.fuelPrimed && !!job.parts['ENG.fuelFilter']?.installed;
        break;
    }
    const pts = Math.round((50 * r.weight) / totalW);
    if (done) repairPts += pts;
    push('reparacion', resolveText(r.label, ph), done ? pts : 0, done ? 'ok' : 'fail');
    if (!done && r.type !== 'refill') criticals.push(`Falla sin resolver: ${resolveText(r.label, ph)}`);
  }

  // ---------------- Seguridad (25) ----------------
  let safety = 25;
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
        push('seguridad', `Sin torque final: ${f.label} (${p.label}) — especificado ${f.torqueNm} Nm`, -5, 'warn');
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
  const needsBleed = variant.required.some((r) => r.type === 'bleed');
  if (!needsBleed && Math.max(...air) > 15) {
    safety -= 12;
    criticals.push('Aire en el circuito de frenos (pedal esponjoso)');
    push('seguridad', 'Abriste el circuito hidráulico y quedó aire: pedal esponjoso', -12, 'fail');
  }
  const needsRefill = variant.required.some((r) => r.type === 'refill');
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
  const acceptable = (variant.acceptable ?? []).map((a) => resolvePh(a, ph));
  let unnecessary = 0;
  for (const p of Object.values(job.parts)) {
    if (!p.isNew) continue;
    if (!p.faulty && !acceptable.includes(p.id)) {
      unnecessary++;
      const price = p.catalogId ? CATALOG_MAP[p.catalogId]?.price ?? 0 : 0;
      push('etica', `Cambio por cambio: ${p.label} estaba en buen estado (${'$' + Math.round(price * CLIENT_MARKUP).toLocaleString('es-CL')} cobrado de más)`, -6, 'fail');
      ethics -= 6;
    } else if (p.faulty) {
      const need = EVIDENCE[p.kind] ?? ['visual'];
      const has = p.evidence.some((e) => need.includes(e));
      if (!has) {
        ethics -= 2;
        push('etica', `Reemplazo sin respaldo técnico: ${p.label} (faltó ${need.join(' / ')})`, -2, 'warn');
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
    }
  }
  ethics = clamp(ethics, 0, 15);
  if (unnecessary === 0) push('etica', 'Sin cambios innecesarios ("cambiar por cambiar")', 0, 'ok');

  // ---------------- Proceso (10) ----------------
  let process = 10;
  const roadOk = job.lastRoadTestAt != null && job.lastRoadTestAt >= job.lastWorkAt;
  if (!roadOk) {
    process -= 4;
    push('proceso', 'No se realizó prueba de ruta después del último trabajo', -4, 'warn');
  } else push('proceso', 'Prueba de ruta final realizada', 0, 'ok');
  const stillActive = activeDtcs(job, 'static');
  const leftover = job.dtcStored.filter((c) => !stillActive.includes(c));
  if (leftover.length) {
    process -= 3;
    push('proceso', `Códigos DTC históricos sin borrar: ${leftover.join(', ')}`, -3, 'warn');
  }
  if (scenario.focus === 'engine' && !job.dtcRead) {
    process -= 2;
    push('proceso', 'No se leyeron los códigos DTC con el escáner', -2, 'warn');
  }
  if (job.spills > 0) {
    const pts = Math.min(3, job.spills);
    process -= pts;
    push('proceso', `Derrames de líquido de frenos (${job.spills}) — pintura y orden del taller`, -pts, 'warn');
  }
  if (job.brake.reservoirPct > job.brake.maxPct + 4) {
    process -= 1;
    push('proceso', 'Depósito de frenos sobre el MAX', -1, 'warn');
  }
  const minutes = (Date.now() - job.startedAt) / 60000;
  if (minutes > scenario.targetMinutes * 2) {
    process -= 2;
    push('proceso', `Tiempo excesivo: ${minutes.toFixed(0)} min (referencia ${scenario.targetMinutes} min)`, -2, 'warn');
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
  const crit = criticals.length > 0;
  const finalScore = crit ? Math.min(score, 59) : score;
  const grade = finalScore >= 90 ? 'A' : finalScore >= 75 ? 'B' : finalScore >= 60 ? 'C' : 'D';
  const gradeLabel = { A: 'Excelente — nivel maestro', B: 'Aprobado con buen desempeño', C: 'Aprobado con observaciones', D: 'Reprobado — vehículo inseguro o falla sin resolver' }[grade];

  // ---------------- Facturación ----------------
  const invoice: InvoiceLine[] = [];
  const newParts = Object.values(job.parts).filter((p) => p.isNew && p.catalogId);
  const grouped: Record<string, number> = {};
  for (const p of newParts) grouped[p.catalogId!] = (grouped[p.catalogId!] ?? 0) + 1;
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
      invoice.push({ label: `${it.name.replace(' (500 ml)', '')} (ml)`, qty: Math.round(used), unit, total: Math.round(unit * used) });
    } else {
      const unit = Math.round(it.price * CLIENT_MARKUP);
      invoice.push({ label: it.name, qty: used, unit, total: unit * used });
    }
  }
  invoice.push({ label: `Mano de obra (${scenario.flatRateHours} h tarifa plana)`, qty: scenario.flatRateHours, unit: LABOR_RATE_CLP, total: Math.round(scenario.flatRateHours * LABOR_RATE_CLP) });
  const invoiceTotal = invoice.reduce((a, l) => a + l.total, 0);
  const paid = Math.round(finalScore >= 60 ? invoiceTotal : invoiceTotal * 0.5);
  let refund = 0;
  for (const [cid, qty] of Object.entries(job.inventory)) {
    const it = CATALOG_MAP[cid];
    if (!it || cid === 'INS-DOT4' || qty <= 0) continue;
    refund += Math.round((it.price / it.units) * qty * 0.7);
  }
  const overBudget = invoiceTotal > job.client.budget * 1.15;
  if (overBudget) push('proceso', `Presupuesto del cliente superado (${Math.round((invoiceTotal / job.client.budget - 1) * 100)} % sobre lo conversado)`, 0, 'warn');
  const target = finalScore / 20;
  const reputationAfter = clamp(Math.round((reputation + (target - reputation) * 0.35 - (overBudget ? 0.15 : 0) - unnecessary * 0.05) * 100) / 100, 0, 5);

  return {
    jobId: job.id,
    scenarioTitle: scenario.title,
    variantLabel: resolveText(variant.label, ph),
    rootCause: resolveText(variant.rootCause, ph),
    vehicle: `${job.vehicle.model} ${job.vehicle.year} · ${job.vehicle.plate}`,
    client: job.client.name,
    score: finalScore,
    grade,
    gradeLabel,
    breakdown: { reparacion: repairPts, seguridad: safety, etica: ethics, proceso: process, bonus },
    items,
    criticals,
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
