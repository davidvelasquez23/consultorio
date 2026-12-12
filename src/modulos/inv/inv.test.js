import { describe, expect, it } from "vitest";
import {
  aCantidad,
  aCantidadCompra,
  aMonto,
  costoUnitarioDeLinea,
  erroresDeCompra,
  fecha,
  limpiarMonto,
  lineaDeCompra,
  lineasDeCompraParaEnviar,
  totalDeCompra,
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

// ---------- Compras (Fase 5B) ----------

const lineaCompra = (cantidad, total) => ({
  ...lineaDeCompra({ articuloId: 7, nombre: "Gasas", existencia: 3, costoPromedio: 2 }),
  cantidad,
  total,
});
const encabezado = { proveedorId: "4", numeroFactura: "F-1", fecha: "2026-12-06", hoy: "2026-12-07" };

describe("montos y cantidades de compra", () => {
  it("el total es 0 o más con hasta 2 decimales", () => {
    expect(aMonto("125.5")).toBe(125.5);
    expect(aMonto("1,234.56")).toBe(1234.56);
    expect(aMonto("0")).toBe(0);
    expect(aMonto("1.234")).toBeNull();
    expect(aMonto("-1")).toBeNull();
    expect(aMonto("100000000")).toBeNull();
    expect(aMonto("")).toBeNull();
    expect(limpiarMonto("L 1,2a3.5")).toBe("1,23.5");
  });

  it("la cantidad es un entero de 1 a 999999", () => {
    expect(aCantidadCompra("12")).toBe(12);
    expect(aCantidadCompra("0")).toBeNull();
    expect(aCantidadCompra("-2")).toBeNull();
    expect(aCantidadCompra("1000000")).toBeNull();
  });

  it("calcula el costo unitario y el total en centavos exactos", () => {
    expect(costoUnitarioDeLinea(lineaCompra("4", "46"))).toBe(11.5);
    expect(costoUnitarioDeLinea(lineaCompra("", "46"))).toBeNull();
    expect(totalDeCompra([lineaCompra("1", "0.1"), lineaCompra("1", "0.2")])).toBe(0.3);
    expect(totalDeCompra([lineaCompra("1", "x")])).toBe(0);
  });

  it("muestra la fecha de la factura", () => {
    expect(fecha("2026-12-06")).toBe("06/12/2026");
  });
});

describe("erroresDeCompra", () => {
  it("pide proveedor, factura, fecha y al menos un artículo", () => {
    const errores = erroresDeCompra({ proveedorId: "", numeroFactura: "  ", fecha: "", hoy: "2026-12-07" }, []);
    expect(errores.map((e) => e.campo ?? "general")).toEqual(["proveedor", "factura", "fecha", "general"]);
  });

  it("la fecha de la factura no es futura y la factura tiene hasta 30 caracteres", () => {
    expect(erroresDeCompra({ ...encabezado, fecha: "2026-12-08" }, [lineaCompra("1", "1")])[0].mensaje).toBe(
      "La fecha de la factura no puede ser futura."
    );
    expect(erroresDeCompra({ ...encabezado, fecha: "2026-12-07" }, [lineaCompra("1", "1")])).toEqual([]);
    expect(erroresDeCompra({ ...encabezado, numeroFactura: "9".repeat(31) }, [lineaCompra("1", "1")])).toHaveLength(1);
  });

  it("una factura de un mes cerrado no se registra", () => {
    expect(
      erroresDeCompra({ ...encabezado, fecha: "2026-11-30", ultimoMesCerrado: "2026-11" }, [lineaCompra("1", "1")])
    ).toEqual([{ campo: "fecha", mensaje: "El mes 11/2026 está cerrado: no se registran compras con fecha en ese mes." }]);
    expect(erroresDeCompra({ ...encabezado, ultimoMesCerrado: "2026-11" }, [lineaCompra("1", "1")])).toEqual([]);
  });

  it("valida cantidad y total por línea; un total de 0 (muestras) se permite", () => {
    expect(erroresDeCompra(encabezado, [lineaCompra("0", "1")])[0]).toEqual({
      indice: 0,
      mensaje: "La cantidad es un entero de 1 a 999999.",
    });
    expect(erroresDeCompra(encabezado, [lineaCompra("2", "")])[0].indice).toBe(0);
    expect(erroresDeCompra(encabezado, [lineaCompra("2", "0")])).toEqual([]);
  });

  it("manda artículo, cantidad y total", () => {
    expect(lineasDeCompraParaEnviar([lineaCompra("4", "1,046.50")])).toEqual([{ articuloId: 7, cantidad: 4, total: 1046.5 }]);
  });
});
