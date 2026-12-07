import { describe, expect, it } from "vitest";
import {
  agruparParametros,
  caiValido,
  errorDeImagen,
  alternarMultiple,
  errorDeParametro,
  fechaCorta,
  normalizarColor,
  numeroRecibo,
  numeroSar,
  parametrosCambiados,
  porcentajeUso,
  TAMANO_MAXIMO_IMAGEN,
  errorDeCodigoSucursal,
  errorDeEstablecimiento,
  limpiarCodigoSucursal,
  limpiarEstablecimiento,
} from "./cfg.js";

describe("colores", () => {
  it.each([
    ["#1f5f8b", "#1F5F8B"],
    ["2A9D8F", "#2A9D8F"],
    ["  #abcdef ", "#ABCDEF"],
    ["#12345", null],
    ["#GGGGGG", null],
    ["azul", null],
    ["", null],
  ])("%s → %s", (texto, esperado) => {
    expect(normalizarColor(texto)).toBe(esperado);
  });
});

describe("imágenes", () => {
  it("solo PNG o JPEG de hasta 512 KB", () => {
    expect(errorDeImagen({ type: "image/png", size: 1000 })).toBeNull();
    expect(errorDeImagen({ type: "image/jpeg", size: TAMANO_MAXIMO_IMAGEN })).toBeNull();
    expect(errorDeImagen({ type: "image/gif", size: 1000 })).toMatch(/PNG o JPEG/);
    expect(errorDeImagen({ type: "image/png", size: TAMANO_MAXIMO_IMAGEN + 1 })).toMatch(/512 KB/);
    expect(errorDeImagen(null)).toMatch(/Seleccione/);
  });
});

describe("numeración", () => {
  it("factura SAR y recibo interno", () => {
    expect(numeroSar("000", "001", "01", 1)).toBe("000-001-01-00000001");
    expect(numeroSar("001", "002", "01", 12345678)).toBe("001-002-01-12345678");
    expect(numeroRecibo("RI-", 1)).toBe("RI-000001");
    expect(numeroRecibo("RX-", 42)).toBe("RX-000042");
  });

  it("formato del CAI (hexadecimal, sin importar mayúsculas)", () => {
    expect(caiValido("ABCDEF-123456-ABCDEF-123456-ABCDEF-12")).toBe(true);
    expect(caiValido("abcdef-123456-abcdef-123456-abcdef-12")).toBe(true);
    expect(caiValido("ABCDEF-123456-ABCDEF-123456-ABCDEF")).toBe(false);
    expect(caiValido("GGGGGG-123456-ABCDEF-123456-ABCDEF-12")).toBe(false);
  });

  it("porcentaje del rango usado", () => {
    expect(porcentajeUso({ rangoInicial: 1, rangoFinal: 100, numeroSiguiente: 1 })).toBe(0);
    expect(porcentajeUso({ rangoInicial: 1, rangoFinal: 100, numeroSiguiente: 51 })).toBe(50);
    expect(porcentajeUso({ rangoInicial: 1, rangoFinal: 100, numeroSiguiente: 101 })).toBe(100);
  });

  it("fecha corta sin correr por la zona", () => {
    expect(fechaCorta("2027-01-31")).toBe("31/01/2027");
    expect(fechaCorta(null)).toBe("");
  });
});

describe("parámetros", () => {
  const ENTERO = { codigo: "CITA_DURACION_MINUTOS", tipo: "ENTERO", minimo: 5, maximo: 240 };
  const OPCION = { codigo: "CAJA_OBLIGATORIA", tipo: "OPCION", opciones: ["SI", "NO"] };
  const HORA = { codigo: "AGENDA_HORA_INICIO", tipo: "HORA" };

  it("valida según el tipo", () => {
    expect(errorDeParametro(ENTERO, "30")).toBeNull();
    expect(errorDeParametro(ENTERO, "500")).toBe("Debe estar entre 5 y 240.");
    expect(errorDeParametro(ENTERO, "3.5")).toBe("Debe ser un número entero.");
    expect(errorDeParametro(OPCION, "si")).toBeNull();
    expect(errorDeParametro(OPCION, "QUIZA")).toBe("Elija SI o NO.");
    expect(errorDeParametro(HORA, "08:00")).toBeNull();
    expect(errorDeParametro(HORA, "24:00")).toBe("Debe ser una hora HH:MM.");
  });

  it("valida y arma la selección múltiple de los días", () => {
    const DIAS = { codigo: "AGENDA_DIAS", tipo: "OPCION", multiple: true, opciones: ["LU", "MA", "MI", "JU", "VI", "SA", "DO"] };
    expect(errorDeParametro(DIAS, "LU,MA,SA")).toBeNull();
    expect(errorDeParametro(DIAS, "")).toBe("Elija al menos uno.");
    expect(errorDeParametro(DIAS, "LU,XX")).toBe("Solo se admiten LU, MA, MI, JU, VI, SA, DO.");
    expect(alternarMultiple(DIAS, "SA,LU", "DO", true)).toBe("LU,SA,DO");
    expect(alternarMultiple(DIAS, "LU,SA,DO", "SA", false)).toBe("LU,DO");
  });

  it("agrupa en orden y detecta lo que cambió", () => {
    const lista = [
      { ...OPCION, grupo: "Facturación", valor: "NO" },
      { ...ENTERO, grupo: "Agenda", valor: "30" },
      { ...HORA, grupo: "Agenda", valor: "08:00" },
    ];
    expect(agruparParametros(lista).map((g) => [g.nombre, g.parametros.length])).toEqual([
      ["Facturación", 1],
      ["Agenda", 2],
    ]);
    expect(parametrosCambiados(lista, { CAJA_OBLIGATORIA: "NO", CITA_DURACION_MINUTOS: "45", AGENDA_HORA_INICIO: "08:00" })).toEqual([
      { codigo: "CITA_DURACION_MINUTOS", valor: "45" },
    ]);
  });
});

describe("sucursales (CFG-06)", () => {
  it("el código va en mayúsculas, sin espacios ni símbolos, de 2 a 10", () => {
    expect(limpiarCodigoSucursal(" no-r te ")).toBe("NORTE");
    expect(limpiarCodigoSucursal("abcdefghijkl")).toBe("ABCDEFGHIJ");
    expect(errorDeCodigoSucursal("PRI")).toBeNull();
    expect(errorDeCodigoSucursal("P")).not.toBeNull();
    expect(errorDeCodigoSucursal("")).not.toBeNull();
  });

  it("el establecimiento SAR lleva 3 dígitos", () => {
    expect(limpiarEstablecimiento("0a0-1")).toBe("001");
    expect(errorDeEstablecimiento("000")).toBeNull();
    expect(errorDeEstablecimiento("01")).not.toBeNull();
  });
});
