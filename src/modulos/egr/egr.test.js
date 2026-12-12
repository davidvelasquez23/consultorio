import { describe, expect, it } from "vitest";
import {
  aCantidadConsumo,
  aMontoGasto,
  categoriasElegibles,
  datosDeGasto,
  edicionDeGasto,
  esDeCaja,
  errorDeComprobante,
  erroresDeConsumo,
  erroresDeGasto,
  gastoParaEnviar,
  limpiarCantidadConsumo,
  lineaDeConsumo,
  lineasDeConsumoParaEnviar,
  numeroConsumo,
  valorDeConsumo,
} from "./egr.js";

const HOY = "2026-12-08";
const valido = {
  categoriaGastoId: "4",
  fecha: "2026-12-05",
  monto: "1,500.50",
  proveedorId: "",
  numeroDocumento: "",
  descripcion: "Pago de energía",
};

describe("EGR-01 · gasto manual", () => {
  it("el monto es mayor que 0, con hasta 2 decimales", () => {
    expect(aMontoGasto("1,500.50")).toBe(1500.5);
    expect(aMontoGasto("0.01")).toBe(0.01);
    expect(aMontoGasto("0")).toBeNull();
    expect(aMontoGasto("1.234")).toBeNull();
    expect(aMontoGasto("-5")).toBeNull();
    expect(aMontoGasto("")).toBeNull();
  });

  it("un gasto válido no tiene errores", () => {
    expect(erroresDeGasto(valido, HOY)).toEqual({});
  });

  it("valida categoría, fecha no futura, monto, descripción y número con proveedor", () => {
    const e = erroresDeGasto(
      { categoriaGastoId: "", fecha: "2026-12-09", monto: "0", proveedorId: "", numeroDocumento: "F-1", descripcion: "  " },
      HOY
    );
    expect(Object.keys(e).sort()).toEqual(["categoria", "descripcion", "fecha", "monto", "numero"]);
    expect(e.fecha).toBe("La fecha del gasto no puede ser futura.");
    expect(e.numero).toBe("Para registrar el número de documento, elija el proveedor.");
    expect(erroresDeGasto({ ...valido, fecha: "" }, HOY).fecha).toBe("Indique la fecha del gasto.");
    expect(erroresDeGasto({ ...valido, proveedorId: "3", numeroDocumento: "x".repeat(31) }, HOY).numero).toMatch(/30/);
    expect(erroresDeGasto({ ...valido, descripcion: "x".repeat(501) }, HOY).descripcion).toMatch(/500/);
    // Un gasto de un mes pasado se puede registrar (la base revisa que el mes esté abierto)
    expect(erroresDeGasto({ ...valido, fecha: "2026-11-30" }, HOY)).toEqual({});
  });

  it("un gasto de un mes cerrado no se registra", () => {
    expect(erroresDeGasto({ ...valido, fecha: "2026-11-30" }, HOY, null, "2026-11").fecha).toBe(
      "El mes 11/2026 está cerrado: no se registran gastos con fecha en ese mes."
    );
    expect(erroresDeGasto(valido, HOY, null, "2026-11")).toEqual({});
  });

  it("al editar, la fecha nueva debe ser del mes en curso; sin fecha y monto editables no se revisan", () => {
    const enCurso = { datos: true, fechaMonto: true, descripcion: true, comprobante: true };
    expect(erroresDeGasto({ ...valido, fecha: "2026-11-30" }, HOY, enCurso).fecha).toBe(
      "Al editar, la fecha debe ser del mes en curso."
    );
    const mesPasado = { ...enCurso, fechaMonto: false };
    expect(erroresDeGasto({ ...valido, fecha: "2026-11-30", monto: "x" }, HOY, mesPasado)).toEqual({});
  });

  it("qué se edita según el origen, el estado y el mes", () => {
    const base = { origen: "MANUAL", estado: "VIGENTE", mesCerrado: false, editableFechaMonto: true };
    expect(edicionDeGasto(base)).toEqual({ datos: true, fechaMonto: true, descripcion: true, comprobante: true });
    expect(edicionDeGasto({ ...base, editableFechaMonto: false })).toEqual({
      datos: true,
      fechaMonto: false,
      descripcion: true,
      comprobante: true,
    });
    expect(edicionDeGasto({ ...base, mesCerrado: true, editableFechaMonto: false })).toEqual({
      datos: false,
      fechaMonto: false,
      descripcion: true,
      comprobante: true,
    });
    const nada = { datos: false, fechaMonto: false, descripcion: false, comprobante: false };
    expect(edicionDeGasto({ ...base, origen: "COMPRA" })).toEqual(nada);
    expect(edicionDeGasto({ ...base, estado: "ANULADO" })).toEqual(nada);
    expect(edicionDeGasto(null)).toEqual(nada);
  });

  it("en el formulario no se eligen categorías de sistema ni inactivas, salvo la del gasto", () => {
    const categorias = [
      { categoriaGastoId: 1, nombre: "Compras", esSistema: true, activo: true },
      { categoriaGastoId: 2, nombre: "Energía", esSistema: false, activo: true },
      { categoriaGastoId: 3, nombre: "Vieja", esSistema: false, activo: false },
    ];
    expect(categoriasElegibles(categorias).map((c) => c.categoriaGastoId)).toEqual([2]);
    expect(categoriasElegibles(categorias, 3).map((c) => c.categoriaGastoId)).toEqual([2, 3]);
  });

  it("arma los datos del formulario y lo que se envía", () => {
    expect(datosDeGasto(null, HOY)).toMatchObject({ fecha: HOY, monto: "", categoriaGastoId: "" });
    const g = { categoriaGastoId: 4, fecha: "2026-12-01", monto: 80, proveedorId: 7, numeroDocumento: "R-1", descripcion: "Agua" };
    expect(datosDeGasto(g, HOY)).toEqual({
      categoriaGastoId: "4",
      fecha: "2026-12-01",
      monto: "80",
      proveedorId: "7",
      numeroDocumento: "R-1",
      descripcion: "Agua",
    });
    expect(gastoParaEnviar({ ...valido, numeroDocumento: "  ", descripcion: "  Luz  " })).toEqual({
      categoriaGastoId: 4,
      fecha: "2026-12-05",
      monto: 1500.5,
      proveedorId: null,
      numeroDocumento: null,
      descripcion: "Luz",
    });
  });

  it("el comprobante es PDF, JPG o PNG de hasta 10 MB", () => {
    expect(errorDeComprobante({ name: "luz.pdf", size: 100 })).toBeNull();
    expect(errorDeComprobante({ name: "foto.PNG", size: 100 })).toBeNull();
    expect(errorDeComprobante({ name: "hoja.xlsx", size: 100 })).toBe("El archivo debe ser PDF, JPG o PNG.");
    expect(errorDeComprobante({ name: "luz.pdf", size: 10 * 1024 * 1024 + 1 })).toBe("El archivo no puede pesar más de 10 MB.");
  });
});

describe("EGR-02 · consumo interno", () => {
  const linea = (existencia, cantidad, costoPromedio = 2.5) => ({
    ...lineaDeConsumo({ articuloId: 9, nombre: "Gasas", existencia, costoPromedio }),
    cantidad,
  });

  it("se identifica por su número", () => {
    expect(numeroConsumo(15)).toBe("Consumo N.º 15");
  });

  it("la cantidad es un entero de 1 a 9999", () => {
    expect(aCantidadConsumo("1")).toBe(1);
    expect(aCantidadConsumo("9999")).toBe(9999);
    expect(aCantidadConsumo("0")).toBeNull();
    expect(aCantidadConsumo("10000")).toBeNull();
    expect(aCantidadConsumo("1.5")).toBeNull();
    expect(limpiarCantidadConsumo("12a34567")).toBe("1234");
  });

  it("sin existencia suficiente se rechaza; hasta 100 artículos y observación de 500", () => {
    expect(erroresDeConsumo([linea(5, "5")])).toEqual([]);
    expect(erroresDeConsumo([linea(5, "6")])).toEqual([{ indice: 0, mensaje: "Solo hay 5 en esta sucursal." }]);
    expect(erroresDeConsumo([linea(-2, "1")])[0].mensaje).toBe("Solo hay 0 en esta sucursal.");
    expect(erroresDeConsumo([linea(5, "")])[0].mensaje).toMatch(/entero de 1 a 9999/);
    expect(erroresDeConsumo([])).toEqual([{ indice: null, mensaje: "Agregue al menos un artículo." }]);
    const muchas = Array.from({ length: 101 }, () => linea(5, "1"));
    expect(erroresDeConsumo(muchas)).toContainEqual({ indice: null, mensaje: "Un consumo admite hasta 100 artículos." });
    expect(erroresDeConsumo([linea(5, "1")], "x".repeat(501))[0].mensaje).toMatch(/500/);
  });

  it("valor estimado al costo, redondeado por línea, y líneas para enviar", () => {
    expect(valorDeConsumo([linea(10, "4", 2.5), { ...linea(10, "3", 1.333333), articuloId: 10 }])).toBe(14);
    expect(valorDeConsumo([linea(10, "2", 0)])).toBe(0);
    expect(lineasDeConsumoParaEnviar([linea(10, "4")])).toEqual([{ articuloId: 9, cantidad: 4 }]);
  });
});

describe("gasto de una salida de caja (Fase 9B)", () => {
  it("se reconoce por la referencia de su origen", () => {
    expect(esDeCaja({ origen: "MANUAL", origenReferencia: "Salida de caja N.º 12" })).toBe(true);
    expect(esDeCaja({ origen: "MANUAL", origenReferencia: null })).toBe(false);
    expect(esDeCaja({ origen: "COMPRA", origenReferencia: "Compra 5" })).toBe(false);
  });
});
