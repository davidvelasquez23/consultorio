import { describe, expect, it } from "vitest";
import {
  aCantidad,
  cantidadConSigno,
  costo,
  erroresDeAjuste,
  existenciaResultante,
  fechaHora,
  limpiarCantidad,
  lineaDeArticulo,
  lineasParaEnviar,
  numeroAjuste,
  rutaImpresion,
  valor,
  valorDeLineas,
} from "./inv.js";

const linea = (existencia, cantidad, costoPromedio = 10) => ({
  ...lineaDeArticulo({ articuloId: 7, nombre: "Acetaminofén", existencia, costoPromedio }),
  cantidad,
});

describe("cantidades", () => {
  it("acepta enteros con signo y nada más", () => {
    expect(aCantidad("5")).toBe(5);
    expect(aCantidad("+5")).toBe(5);
    expect(aCantidad("-3")).toBe(-3);
    expect(aCantidad(" −3 ")).toBe(-3);
    expect(aCantidad("1.5")).toBeNull();
    expect(aCantidad("")).toBeNull();
    expect(aCantidad("abc")).toBeNull();
  });

  it("limpia lo que no es número ni signo", () => {
    expect(limpiarCantidad("-1a2.5")).toBe("-125");
  });

  it("muestra el signo y los montos", () => {
    expect(cantidadConSigno(1200)).toBe("+1,200");
    expect(cantidadConSigno(-3)).toBe("−3");
    expect(costo(12.5)).toBe("L 12.50");
    expect(costo(0.123456)).toBe("L 0.1235");
    expect(valor(-31.5)).toBe("−L 31.50");
    expect(numeroAjuste(12)).toBe("N.º 000012");
    expect(fechaHora("2026-12-07T10:15:00")).toBe("07/12/2026 10:15");
  });

  it("calcula la existencia que queda y el valor", () => {
    expect(existenciaResultante(linea(5, "-2"))).toBe(3);
    expect(existenciaResultante(linea(5, "x"))).toBeNull();
    expect(valorDeLineas([linea(5, "-2", 2.5), linea(0, "4", 1)])).toBe(-1);
  });
});

describe("erroresDeAjuste", () => {
  it("pide motivo y al menos un artículo", () => {
    expect(erroresDeAjuste("", []).map((e) => e.mensaje)).toEqual([
      "Elija el motivo del ajuste.",
      "Agregue al menos un artículo.",
    ]);
  });

  it("la cantidad es un entero distinto de 0", () => {
    expect(erroresDeAjuste("OTRO", [linea(5, "0")])).toHaveLength(1);
    expect(erroresDeAjuste("OTRO", [linea(5, "1000000")])).toHaveLength(1);
    expect(erroresDeAjuste("OTRO", [linea(5, "2")])).toEqual([]);
  });

  it("ninguna línea que resta deja la existencia en negativo", () => {
    expect(erroresDeAjuste("MERMA_VENCIMIENTO", [linea(5, "-5")])).toEqual([]);
    expect(erroresDeAjuste("MERMA_VENCIMIENTO", [linea(5, "-6")])[0]).toEqual({
      indice: 0,
      mensaje: "Solo hay 5: no puede quedar en negativo.",
    });
    // Sumar a una existencia negativa sí se permite
    expect(erroresDeAjuste("CONTEO_FISICO", [linea(-3, "2")])).toEqual([]);
  });

  it("el inventario inicial solo suma", () => {
    expect(erroresDeAjuste("INVENTARIO_INICIAL", [linea(0, "-1")])[0].mensaje).toBe("El inventario inicial solo suma.");
  });
});

describe("envío e impresión", () => {
  it("manda solo artículo y cantidad", () => {
    expect(lineasParaEnviar([linea(5, "−2")])).toEqual([{ articuloId: 7, cantidad: -2 }]);
  });

  it("arma la ruta de la impresión", () => {
    expect(rutaImpresion("ajuste", 4)).toBe("/imprimir/inv/ajuste/4");
    expect(rutaImpresion("kardex", 9, { desde: "2026-12-01", hasta: "2026-12-07" })).toBe(
      "/imprimir/inv/kardex/9?desde=2026-12-01&hasta=2026-12-07"
    );
  });
});
