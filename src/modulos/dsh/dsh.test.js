import { describe, expect, it } from "vitest";
import { bloquesVisibles, hayBloques, resumenCitas, resumenExistencias, rutaCai, tipoCai } from "./dsh.js";

// puede(pantalla, accion) a partir de una lista "PANTALLA:ACCION"
const permisos = (...lista) => (pantalla, accion) => lista.includes(`${pantalla}:${accion}`);

describe("DSH-01: bloques según los permisos del rol", () => {
  it("cada bloque con su permiso, sin exigir DSH-01", () => {
    expect(bloquesVisibles(permisos("REP-01:VER"))).toEqual({ ingresos: true, citas: false, existencias: false, cai: false });
    expect(bloquesVisibles(permisos("PAC-02:VER"))).toEqual({ ingresos: false, citas: true, existencias: false, cai: false });
    expect(bloquesVisibles(permisos("INV-05:VER"))).toEqual({ ingresos: false, citas: false, existencias: true, cai: false });
    expect(bloquesVisibles(permisos("FAC-01:VER")).cai).toBe(true);
    expect(bloquesVisibles(permisos("CFG-02:VER")).cai).toBe(true);
    expect(hayBloques(bloquesVisibles(permisos("DSH-01:VER")))).toBe(false);
    expect(hayBloques(bloquesVisibles(permisos("REP-01:IMPRIMIR")))).toBe(false);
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
