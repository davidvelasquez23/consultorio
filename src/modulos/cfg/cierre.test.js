import { describe, expect, it } from "vitest";
import {
  avisoMesCerrado,
  avisoReporteEnVivo,
  cantidadDeAvisos,
  mensajeCierre,
  mensajeReapertura,
  mesCerrado,
  textoMes,
  textoMesDeFecha,
  tituloFoto,
} from "./cierre.js";

describe("mesCerrado", () => {
  it("sin meses cerrados, ninguno lo está", () => {
    expect(mesCerrado("2026-03-15", null)).toBe(false);
  });

  it("el último mes cerrado y los anteriores están cerrados; el siguiente no", () => {
    expect(mesCerrado("2026-03-31", "2026-03")).toBe(true);
    expect(mesCerrado("2025-11-02T08:00:00", "2026-03")).toBe(true);
    expect(mesCerrado("2026-04-01", "2026-03")).toBe(false);
  });

  it("sin fecha no hay aviso", () => {
    expect(mesCerrado("", "2026-03")).toBe(false);
    expect(mesCerrado(null, "2026-03")).toBe(false);
  });
});

describe("textos del cierre", () => {
  it("muestra el mes como MM/yyyy", () => {
    expect(textoMes(2026, 3)).toBe("03/2026");
    expect(textoMesDeFecha("2026-11-30")).toBe("11/2026");
    expect(textoMesDeFecha("2026-11")).toBe("11/2026");
  });

  it("arma el aviso y los mensajes de resultado", () => {
    expect(avisoMesCerrado("2026-03-15", "la compra no se puede anular.")).toBe(
      "El mes 03/2026 está cerrado: la compra no se puede anular."
    );
    expect(mensajeCierre({ anio: 2026, mes: 3 })).toBe("Mes 03/2026 cerrado.");
    expect(mensajeReapertura({ anio: 2026, mes: 3 })).toBe("Mes 03/2026 reabierto.");
    expect(tituloFoto({ anio: 2026, mes: 3, version: 2 })).toBe("Foto del cierre de 03/2026 · versión 2");
  });

  it("cuenta los avisos que no impiden cerrar", () => {
    expect(cantidadDeAvisos(null)).toBe(0);
    expect(cantidadDeAvisos({ cajasAbiertas: [{}], existenciasNegativas: [{}, {}] })).toBe(3);
  });
});

describe("avisoReporteEnVivo", () => {
  it("avisa solo si el rango empieza en un mes cerrado", () => {
    expect(avisoReporteEnVivo("2026-04-01", "2026-03")).toBeNull();
    expect(avisoReporteEnVivo("2026-01-01", null)).toBeNull();
    expect(avisoReporteEnVivo("2026-01-01", "2026-03")).toMatch(/^Los meses hasta 03\/2026 están cerrados\..*CFG-05/);
  });
});
