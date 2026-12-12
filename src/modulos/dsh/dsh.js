// Dashboard (Fase 8B): funciones puras (se prueban en dsh.test.js). La API vuelve a decidir cada bloque.
import { ESTADOS_CAI } from "../cfg/cfg.js";

export { ESTADOS_CAI };
export { ESTADOS_CITA, horaDe } from "../pac/pac.js";
export { ESTADOS_EXISTENCIA } from "../inv/inv.js";
export { cantidad, valor } from "../inv/inv.js";

// Permiso de cada bloque (decisión del usuario): ingresos con REP-01 · VER, citas con PAC-02 · VER, existencias con
// INV-05 · VER (agotados: solo los que tuvieron movimientos en la sucursal) y CAI con FAC-01 · VER o CFG-02 · VER.
// En Inicio los bloques no exigen DSH-01.
export function bloquesVisibles(puede) {
  return {
    ingresos: puede("REP-01", "VER"),
    citas: puede("PAC-02", "VER"),
    existencias: puede("INV-05", "VER"),
    cai: puede("FAC-01", "VER") || puede("CFG-02", "VER"),
  };
}

export const hayBloques = (b) => Object.values(b).some(Boolean);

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
