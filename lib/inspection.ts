/* Textos de inspección visual / táctil (herramienta Mano). */
import type { DefectTag, Job, VehiclePart, WaveType } from '@/types/simulator';
import { isBad, partBad } from '@/lib/vehicleModel';

export const DEFECT_TEXT: Record<DefectTag, string> = {
  worn: 'material de fricción muy delgado (medir con pie de metro)',
  scored: 'superficie con surcos profundos',
  bluish: 'manchas azuladas por sobrecalentamiento',
  lip: 'ceja marcada en el borde exterior',
  leak: 'fuga activa de líquido de frenos',
  wet: 'zona húmeda y con tierra pegada',
  contaminated: 'forro contaminado con líquido (cristalizado y oscuro)',
  torn: 'goma rajada / rota',
  greaseThrown: 'grasa salpicada en el interior de la llanta y componentes',
  play: 'juego excesivo al moverla con la mano',
  sulfated: 'terminales sulfatados (polvo verde/blanco) y humedad',
  chafed: 'cable pelado y cortado por roce con el block',
  cracked: 'aislador cerámico fisurado',
  carbonTrack: 'huella de carbón (fuga de chispa a masa)',
  clogged: 'elemento saturado, agua y sedimento en el vaso',
  rust: 'óxido superficial en la zona sin contacto (normal)',
  dust: 'polvo de freno acumulado (normal)',
  seized: 'pasadores secos y agripados',
  darkFluid: 'líquido oscuro (humedad absorbida)',
  carbon: 'depósitos de carbonilla negra y seca',
  oilLeak: 'cuerpo empapado en aceite (retén reventado)',
  burnt: 'marcas de quemado / olor a recalentado',
  dirty: 'suciedad aceitosa acumulada',
  swollen: 'deformado / hinchado',
  kinked: 'doblado o estrangulado',
};

export function inspectionText(job: Job, p: VehiclePart): { text: string; alert: boolean } {
  if (p.isNew) return { text: 'Repuesto nuevo, correctamente presentado.', alert: false };
  if (p.repaired) return { text: p.repairTool === 'tape' ? 'Empalme estañado y aislado con huincha: continuidad restablecida.' : 'Limpieza realizada con limpiacontactos: superficie limpia.', alert: false };
  const c = p.zone;
  const notes: string[] = [];
  let alert = p.defects.some((d) => d !== 'rust' && d !== 'dust');

  switch (p.kind) {
    case 'wheel': {
      if (c === 'FL' || c === 'FR') {
        if (isBad(job, `${c}.balljoint`)) notes.push('al mover la rueda en 12–6 hay juego (rótula)');
        if (isBad(job, `${c}.tierod`)) notes.push('al mover la rueda en 3–9 hay juego (terminal/axial)');
        if (isBad(job, `${c}.cv`)) notes.push('al girar la rueda se siente un golpeteo seco en la homocinética');
        if (isBad(job, `${c}.boot`)) notes.push('por detrás de la llanta se ve grasa salpicada');
      }
      if (isBad(job, `${c}.caliper`) || isBad(job, `${c}.wcyl`)) notes.push('cara interna de la llanta húmeda con líquido');
      if (notes.length) alert = true;
      else notes.push('neumático y llanta sin daños; sin juego en 12–6 ni 3–9');
      break;
    }
    case 'brakeReservoir': {
      const b = job.brake;
      const lvl = b.reservoirPct < b.minPct ? 'BAJO EL MIN' : b.reservoirPct > b.maxPct ? 'SOBRE EL MAX' : 'entre MIN y MAX';
      notes.push(`nivel ${lvl} (${Math.round(b.reservoirPct)} %)`);
      notes.push(b.fluidDark ? 'líquido oscuro: absorbió humedad' : 'líquido ámbar claro');
      alert = b.reservoirPct < b.minPct || b.fluidDark;
      break;
    }
    case 'bleeder': {
      const bl = p.bleeder!;
      notes.push(bl.open ? 'despiche ABIERTO' : 'despiche cerrado', bl.hose ? 'manguera de purga conectada' : 'sin manguera');
      break;
    }
    case 'brakeLine':
      notes.push(p.fastener?.state === 'removed' ? 'flexible DESCONECTADO: circuito abierto' : 'flexible conectado, sin fugas ni grietas');
      alert = p.fastener?.state === 'removed';
      break;
    case 'battery':
      notes.push(p.connector?.connected ? 'borne negativo conectado' : 'borne negativo DESCONECTADO');
      if (job.engine.batterySoc < 50) notes.push('indicador de carga (ojo mágico) oscuro');
      break;
    case 'primer':
      notes.push(job.engine.fuelPrimed ? 'bombín firme: sistema de baja cebado' : 'bombín blando: hay aire en el sistema de baja');
      alert = !job.engine.fuelPrimed;
      break;
    case 'caliper':
      if (p.hanging) notes.push('colgado con alambre, flexible sin tensión');
      break;
    case 'ecu':
      notes.push('conectores asegurados, sin humedad');
      break;
    case 'oilLevel': {
      const o = job.engine.oilPct;
      notes.push(`varilla: nivel ${o < 25 ? 'BAJO EL MÍNIMO' : o > 95 ? 'SOBRE EL MÁXIMO' : 'entre MIN y MAX'} (${Math.round(o)} %)`);
      alert = o < 25 || o > 95;
      break;
    }
    case 'batteryTerminal':
      if (!p.defects.length) notes.push('abrazaderas firmes, sin sulfato');
      break;
    case 'fuse':
      notes.push(p.installed ? 'fusible en su zócalo: para verlo bien, retíralo' : partBad(p) ? 'filamento CORTADO (fusible quemado)' : 'filamento entero');
      alert = !p.installed && partBad(p);
      break;
    case 'relay':
      notes.push(p.installed ? 'relé en la caja: retíralo para medir bobina y contactos' : 'carcasa sin daños visibles; hay que medirlo');
      break;
    case 'alternator':
    case 'starter':
      notes.push('fijaciones y conexiones firmes; la falla eléctrica se confirma midiendo');
      break;
    case 'sparkPlug':
      if (p.installed && !p.isNew) notes.push('bujía montada: retírala (chicharra, dado 16 mm) para inspeccionar el electrodo');
      break;
    case 'maf':
    case 'throttle':
      if (!p.defects.length) notes.push('limpio, sin depósitos');
      break;
    case 'cylinder':
      notes.push('no se ve desde afuera: se diagnostica con el compresímetro');
      alert = false;
      break;
    case 'shock':
      if (!p.defects.length) notes.push('vástago seco, sin fugas');
      break;
    case 'radiator':
      notes.push('nivel de refrigerante OK; electroventilador libre');
      break;
    case 'turbo':
      notes.push('sin juego axial excesivo en el eje; mangueras de intercooler firmes');
      break;
    case 'fuelRail':
      notes.push('sin fugas; válvula Schrader con tapa');
      break;
  }

  const defects = p.defects.map((d) => DEFECT_TEXT[d]);
  const all = [...defects, ...notes];
  if (!all.length) return { text: 'Sin anomalías visibles.', alert: false };
  return { text: all.join('; ') + '.', alert };
}

/** Lo que el técnico VE en la pantalla del osciloscopio. */
export function scopeObservation(wave: WaveType | undefined, fault: string | null): string {
  if (!fault) return 'forma de onda correcta y estable';
  if (fault === 'unplugged') return 'sin señal';
  switch (wave) {
    case 'ckpInductive':
      if (fault === 'open') return 'línea plana: sin señal alterna del sensor';
      if (fault === 'sulfated') return 'amplitud muy baja con cortes intermitentes';
      if (fault === 'chafed') return 'señal que aparece y desaparece (cortes)';
      return 'señal anormal';
    case 'ckpHall':
    case 'cmpHall':
      return 'sin pulsos: línea fija';
    case 'injectorGas':
    case 'injectorDiesel':
      return 'sin pulso de inyección ni pico inductivo (circuito abierto)';
    case 'ignitionPrimary':
      return 'pico de chispa muy alto sin línea de quemado (secundario abierto)';
    case 'railSensor':
      return 'señal errática con picos';
    case 'pwm':
      return 'sin conmutación PWM (bobina abierta)';
    case 'o2':
      return 'señal casi plana en ~0,45 V: la sonda no oscila (lenta)';
    case 'alternator':
      return 'tensión media ~12,2 V con rizado irregular: el alternador no carga';
    default:
      return 'señal anormal';
  }
}
