// Dashboard (Fase 8B): funciones puras (se prueban en dsh.test.js). La API vuelve a decidir cada bloque.
import { ESTADOS_CAI } from "../cfg/cfg.js";
import { fecha } from "../inv/inv.js";
import { nombreMes } from "../rep/rep.js";

export { ESTADOS_CAI };
export { ESTADOS_CITA, horaDe } from "../pac/pac.js";
export { ESTADOS_EXISTENCIA } from "../inv/inv.js";
export { cantidad, valor } from "../inv/inv.js";

// Permiso de cada bloque (decisión del usuario): citas con PAC-02 · VER, existencias con
// INV-05 · VER (agotados: solo los que tuvieron movimientos en la sucursal) y CAI con FAC-01 · VER o CFG-02 · VER.
// En Inicio los bloques no exigen DSH-01.
export function bloquesVisibles(puede) {
  return {
    citas: puede("PAC-02", "VER"),
    existencias: puede("INV-05", "VER"),
    cai: puede("FAC-01", "VER") || puede("CFG-02", "VER"),
  };
}

export const hayBloques = (b) => Object.values(b).some(Boolean);

// Indicadores y gráficas (decisión del usuario): pacientes con PAC-01 o CLI-05, ingresos con REP-01, y gastos y utilidad
// con REP-03.
export function panelVisible(puede) {
  return {
    pacientes: puede("PAC-01", "VER") || puede("CLI-05", "VER"),
    ingresos: puede("REP-01", "VER"),
    utilidad: puede("REP-03", "VER"),
  };
}

// ---------- Indicadores ----------

export const PERIODOS_INDICADOR = [
  { codigo: "dia", texto: "Hoy" },
  { codigo: "semana", texto: "Esta semana" },
  { codigo: "mes", texto: "Este mes" },
];

const PORCENTAJE = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

// Cambio contra el período anterior. Si el anterior fue cero no hay porcentaje: null ("Sin comparación"). El cambio se
// mide sobre el valor absoluto del anterior, para que una utilidad que pasa de negativa a positiva salga hacia arriba.
// subirEsBueno: false en gastos.
export function comparar({ actual, anterior }, subirEsBueno = true) {
  if (!anterior) return null;
  const cambio = ((actual - anterior) / Math.abs(anterior)) * 100;
  const texto = `${PORCENTAJE.format(Math.abs(cambio))} %`;
  if (actual === anterior) return { direccion: "igual", favorable: null, texto };
  const sube = actual > anterior;
  return { direccion: sube ? "sube" : "baja", favorable: sube === subirEsBueno, texto };
}

// "01/11/2026 al 12/11/2026" o un solo día
export const rango = (desde, hasta) => (desde === hasta ? fecha(desde) : `${fecha(desde)} al ${fecha(hasta)}`);

// La nota de "Hoy": se compara hasta la misma hora, menos los gastos, que no guardan hora.
export const notaDeHoy = (indicador, hora) =>
  ({
    gastos: "Hoy se compara con ayer completo: los gastos no guardan hora.",
    utilidad: `Hoy se compara con los ingresos de ayer hasta las ${hora} menos los gastos de ayer completo.`,
  })[indicador] ?? `Hoy se compara con ayer hasta las ${hora}.`;

// ---------- Gráficas ----------

export const PERIODOS_GRAFICA = [
  { codigo: "DIA", texto: "Día", alcance: "Últimos 30 días" },
  { codigo: "SEMANA", texto: "Semana", alcance: "Últimas 12 semanas, de lunes a domingo" },
  { codigo: "MES", texto: "Mes", alcance: "Últimos 12 meses" },
];

const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

// Etiqueta del eje: "12 dic" (el día, o el lunes de la semana) o "dic 2026"
export function etiquetaEje(periodo, desde) {
  const [anio, mes, dia] = desde.split("-").map(Number);
  return periodo === "MES" ? `${MESES_CORTOS[mes - 1]} ${anio}` : `${dia} ${MESES_CORTOS[mes - 1]}`;
}

// Título del globo: "12/12/2026", "07/12/2026 al 12/12/2026" o "diciembre de 2026"
export function etiquetaPunto(periodo, { desde, hasta }) {
  if (periodo === "MES") return nombreMes(Number(desde.slice(0, 4)), Number(desde.slice(5, 7)));
  return rango(desde, hasta);
}

// ¿Hay algo que dibujar en esas series?
export const hayDatos = (items, series) => items.some((i) => series.some((s) => Number(i[s.clave]) !== 0));

// A dónde lleva el bloque del CAI: a CFG-02 si se puede (ahí se registra uno nuevo); si no, a FAC-01.
export const rutaCai = (puede) => (puede("CFG-02", "VER") ? "/cfg/CFG-02" : "/fac/FAC-01");

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// "2 programadas · 1 atendida · 0 canceladas"
export const resumenCitas = (c) =>
  [plural(c.programadas, "programada", "programadas"), plural(c.atendidas, "atendida", "atendidas"),
    plural(c.canceladas, "cancelada", "canceladas")].join(" · ");

// "3 agotados · 1 bajo mínimo"
export const resumenExistencias = (e) =>
  `${plural(e.agotados, "agotado", "agotados")} · ${plural(e.bajoMinimo, "bajo mínimo", "bajo mínimo")}`;

// Tipo de la alerta del CAI: sin CAI, aviso; si no, el del estado (vencido o agotado = error).
export function tipoCai(cai) {
  if (!cai.tieneCai) return "aviso";
  return ESTADOS_CAI[cai.estado]?.tipo ?? "neutra";
}
