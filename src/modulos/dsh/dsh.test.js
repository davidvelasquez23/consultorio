import { describe, expect, it } from "vitest";
import {
  bloquesVisibles,
  comparar,
  etiquetaEje,
  etiquetaPunto,
  hayBloques,
  hayDatos,
  notaDeHoy,
  panelVisible,
  rango,
  resumenCitas,
  resumenExistencias,
  rutaCai,
  tipoCai,
} from "./dsh.js";

// puede(pantalla, accion) a partir de una lista "PANTALLA:ACCION"
const permisos = (...lista) => (pantalla, accion) => lista.includes(`${pantalla}:${accion}`);

describe("DSH-01: bloques según los permisos del rol", () => {
  it("cada bloque con su permiso, sin exigir DSH-01", () => {
    expect(bloquesVisibles(permisos("PAC-02:VER"))).toEqual({ citas: true, existencias: false, cai: false });
    expect(bloquesVisibles(permisos("INV-05:VER"))).toEqual({ citas: false, existencias: true, cai: false });
    expect(bloquesVisibles(permisos("FAC-01:VER")).cai).toBe(true);
    expect(bloquesVisibles(permisos("CFG-02:VER")).cai).toBe(true);
    expect(hayBloques(bloquesVisibles(permisos("DSH-01:VER")))).toBe(false);
    expect(hayBloques(bloquesVisibles(permisos("INV-05:IMPRIMIR")))).toBe(false);
    expect(hayBloques(bloquesVisibles(permisos("INV-05:VER")))).toBe(true);
  });

  it("el CAI lleva a CFG-02 si se puede; si no, a facturación", () => {
    expect(rutaCai(permisos("CFG-02:VER", "FAC-01:VER"))).toBe("/cfg/CFG-02");
    expect(rutaCai(permisos("FAC-01:VER"))).toBe("/fac/FAC-01");
  });
});

describe("DSH-01: textos", () => {
  it("resume las citas y las existencias en singular y plural", () => {
    expect(resumenCitas({ programadas: 2, atendidas: 1, canceladas: 0 })).toBe("2 programadas · 1 atendida · 0 canceladas");
    expect(resumenExistencias({ agotados: 1, bajoMinimo: 3 })).toBe("1 agotado · 3 bajo mínimo");
  });

  it("el tipo de alerta del CAI sigue su estado", () => {
    expect(tipoCai({ tieneCai: false })).toBe("aviso");
    expect(tipoCai({ tieneCai: true, estado: "VENCIDO" })).toBe("error");
    expect(tipoCai({ tieneCai: true, estado: "POR_VENCER" })).toBe("aviso");
    expect(tipoCai({ tieneCai: true, estado: "ACTIVO" })).toBe("exito");
  });
});

describe("DSH-01: indicadores y gráficas", () => {
  it("cada uno con su permiso", () => {
    const nada = { pacientes: false, ingresos: false, utilidad: false };
    expect(panelVisible(permisos("PAC-01:VER"))).toEqual({ ...nada, pacientes: true });
    expect(panelVisible(permisos("CLI-05:VER"))).toEqual({ ...nada, pacientes: true });
    expect(panelVisible(permisos("REP-01:VER"))).toEqual({ ...nada, ingresos: true });
    expect(panelVisible(permisos("REP-03:VER"))).toEqual({ ...nada, utilidad: true });
    expect(panelVisible(permisos("DSH-01:VER", "REP-01:IMPRIMIR"))).toEqual(nada);
  });

  it("compara contra el período anterior con flecha y porcentaje", () => {
    expect(comparar({ actual: 150, anterior: 100 })).toEqual({ direccion: "sube", favorable: true, texto: "50 %" });
    expect(comparar({ actual: 2, anterior: 3 })).toEqual({ direccion: "baja", favorable: false, texto: "33.3 %" });
    expect(comparar({ actual: 5, anterior: 5 })).toEqual({ direccion: "igual", favorable: null, texto: "0 %" });
  });

  it("en gastos, subir es desfavorable", () => {
    expect(comparar({ actual: 150, anterior: 100 }, false).favorable).toBe(false);
    expect(comparar({ actual: 50, anterior: 100 }, false).favorable).toBe(true);
  });

  it("sin período anterior no hay comparación", () => {
    expect(comparar({ actual: 10, anterior: 0 })).toBeNull();
    expect(comparar({ actual: 0, anterior: 0 })).toBeNull();
  });

  it("una utilidad que pasa de negativa a positiva sube", () => {
    expect(comparar({ actual: 100, anterior: -50 })).toEqual({ direccion: "sube", favorable: true, texto: "300 %" });
    expect(comparar({ actual: -100, anterior: -50 })).toEqual({ direccion: "baja", favorable: false, texto: "100 %" });
  });

  it("la nota de hoy dice hasta qué hora se compara; los gastos, con ayer completo", () => {
    expect(notaDeHoy("ingresos", "10:05")).toBe("Hoy se compara con ayer hasta las 10:05.");
    expect(notaDeHoy("gastos", "10:05")).toContain("ayer completo");
    expect(notaDeHoy("utilidad", "10:05")).toMatch(/10:05.*ayer completo/);
  });

  it("etiqueta los períodos sin correr la fecha por la zona", () => {
    expect(etiquetaEje("DIA", "2026-12-01")).toBe("1 dic");
    expect(etiquetaEje("MES", "2026-01-01")).toBe("ene 2026");
    expect(rango("2026-12-01", "2026-12-01")).toBe("01/12/2026");
    expect(etiquetaPunto("SEMANA", { desde: "2026-12-07", hasta: "2026-12-12" })).toBe("07/12/2026 al 12/12/2026");
    expect(etiquetaPunto("MES", { desde: "2026-12-01", hasta: "2026-12-12" })).toBe("diciembre de 2026");
  });

  it("reconoce una gráfica sin datos", () => {
    const series = [{ clave: "ingresos" }, { clave: "utilidad" }];
    expect(hayDatos([{ ingresos: 0, utilidad: 0 }], series)).toBe(false);
    expect(hayDatos([{ ingresos: 0, utilidad: -5 }], series)).toBe(true);
  });
});
