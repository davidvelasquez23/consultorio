import { describe, expect, it } from "vitest";
import {
  AGRUPAR_CONSUMO,
  claseCantidad,
  consulta,
  errorDeMeses,
  errorDePeriodo,
  errorDeRango,
  etiquetaGrupoEgreso,
  filtrosAplicados,
  inicioDeMes,
  mesCorto,
  mesDe,
  nombreArticulo,
  nombreExcel,
  nombreMes,
  nombreOrigen,
  opcionesDeSucursal,
  parametrosDeImpresion,
  parametrosDeSucursal,
  rangoDelMes,
  rutaImpresion,
  textoCambio,
  textoSalto,
  TITULOS,
  TODAS,
  TOP_POR_DEFECTO,
  TOPS,
} from "./rep.js";

const PRI = { sucursalId: 1, codigo: "PRI", nombre: "Principal" };

describe("fechas y períodos", () => {
  it("el rango por omisión es el mes en curso hasta hoy", () => {
    expect(rangoDelMes("2026-12-08")).toEqual({ desde: "2026-12-01", hasta: "2026-12-08" });
    expect(mesDe("2026-02-28")).toEqual({ anio: 2026, mes: 2 });
    expect(inicioDeMes("2026-07")).toBe("2026-07-01");
    expect(inicioDeMes("")).toBe("");
  });

  it("nombra los meses en español", () => {
    expect(nombreMes(2026, 12)).toBe("diciembre de 2026");
    expect(mesCorto(2026, 1)).toBe("Ene. 2026");
  });

  it("valida el rango de fechas", () => {
    expect(errorDeRango("2026-12-01", "2026-12-08")).toBeNull();
    expect(errorDeRango("2026-12-08", "2026-12-08")).toBeNull();
    expect(errorDeRango("2026-12-09", "2026-12-08")).toMatch(/posterior/);
    expect(errorDeRango("", "2026-12-08")).toMatch(/dos fechas/);
  });

  it("REP-03 acepta hasta 60 meses en orden", () => {
    expect(errorDeMeses("2026-01", "2026-12")).toBeNull();
    expect(errorDeMeses("2022-01", "2026-12")).toBeNull(); // 60 meses
    expect(errorDeMeses("2021-12", "2026-12")).toMatch(/60 meses/); // 61
    expect(errorDeMeses("2026-12", "2026-11")).toMatch(/posterior/);
    expect(errorDeMeses("", "2026-11")).toMatch(/dos meses/);
  });

  it("REP-04 y REP-05 piden un mes válido", () => {
    expect(errorDePeriodo(2026, 12)).toBeNull();
    expect(errorDePeriodo(2026, 13)).not.toBeNull();
    expect(errorDePeriodo("", 5)).not.toBeNull();
    expect(errorDePeriodo(1999, 5)).not.toBeNull();
  });
});

describe("filtro de sucursal", () => {
  it("vacío es la de la sesión, TODAS pide todas y un id pide esa sucursal", () => {
    expect(parametrosDeSucursal("")).toEqual({});
    expect(parametrosDeSucursal(TODAS)).toEqual({ todas: true });
    expect(parametrosDeSucursal("2")).toEqual({ sucursalId: 2 });
  });

  it("ofrece 'Todas' solo a quien las tiene todas", () => {
    const sucursales = [PRI, { sucursalId: 2, codigo: "SEC", nombre: "Secundaria" }];
    expect(opcionesDeSucursal({ sucursales, todas: false }).map((o) => o.valor)).toEqual(["1", "2"]);
    expect(opcionesDeSucursal({ sucursales, todas: true }).at(-1)).toEqual({ valor: TODAS, texto: "Todas las sucursales" });
    expect(opcionesDeSucursal(null)).toEqual([]);
  });
});

describe("impresión", () => {
  it("la ruta lleva los filtros sin vacíos ni falsos", () => {
    expect(consulta({ desde: "2026-12-01", tipo: "", todas: false, sucursalId: null })).toBe("?desde=2026-12-01");
    expect(rutaImpresion("REP-01", { todas: true, agrupar: "DIA" })).toBe("/imprimir/rep/REP-01?todas=true&agrupar=DIA");
  });

  it("los nombres de categoría y proveedor no van a la API", () => {
    expect(parametrosDeImpresion("desde=2026-12-01&categoriaGastoId=3&categoria=Luz&proveedor=ENEE")).toEqual({
      desde: "2026-12-01",
      categoriaGastoId: "3",
    });
  });

  it("los filtros aplicados de REP-01 incluyen sucursal, período, documentos y agrupación", () => {
    const r = { sucursal: PRI, desde: "2026-12-01", hasta: "2026-12-08", tipo: null, agrupar: "FORMA_PAGO" };
    expect(filtrosAplicados("REP-01", r)).toEqual([
      ["Sucursal", "Principal"],
      ["Período", "Del 01/12/2026 al 08/12/2026"],
      ["Documentos", "Facturas y recibos"],
      ["Agrupado", "Por forma de pago"],
    ]);
  });

  it("REP-02 muestra el origen legible y los nombres de categoría y proveedor", () => {
    const r = { sucursal: { sucursalId: null, nombre: "Todas las sucursales" }, desde: "2026-12-08", hasta: "2026-12-08",
      origen: "DOCUMENTO", agrupar: "ORIGEN" };
    expect(filtrosAplicados("REP-02", r, { categoria: "Luz" })).toEqual([
      ["Sucursal", "Todas las sucursales"],
      ["Período", "08/12/2026"],
      ["Origen", "No cobrado"],
      ["Categoría", "Luz"],
      ["Agrupado", "Por origen"],
    ]);
  });

  it("REP-03 a REP-06 muestran sus meses, el mes o el paciente", () => {
    expect(filtrosAplicados("REP-03", { sucursal: PRI, desde: "2026-01-01", hasta: "2026-12-01" })[1])
      .toEqual(["Meses", "De enero de 2026 a diciembre de 2026"]);
    expect(filtrosAplicados("REP-03", { sucursal: PRI, desde: "2026-12-01", hasta: "2026-12-01" })[1])
      .toEqual(["Meses", "diciembre de 2026"]);
    expect(filtrosAplicados("REP-04", { sucursal: PRI, anio: 2026, mes: 12 })[1]).toEqual(["Mes", "diciembre de 2026"]);
    expect(filtrosAplicados("REP-06", { sucursal: PRI, paciente: { nombre: "Ana" }, desde: "2026-01-01", hasta: "2026-12-08" }))
      .toContainEqual(["Paciente", "Ana"]);
  });
});

describe("textos de los reportes", () => {
  it("traduce los orígenes de los egresos", () => {
    expect(nombreOrigen("CONSUMO")).toBe("Consumo interno");
    expect(nombreOrigen("OTRO")).toBe("OTRO");
    expect(etiquetaGrupoEgreso("ORIGEN", { clave: "COMPRA", etiqueta: "COMPRA" })).toBe("Compra");
    expect(etiquetaGrupoEgreso("CATEGORIA", { clave: "3", etiqueta: "Luz" })).toBe("Luz");
  });

  it("describe saltos y cambios de correlativo", () => {
    expect(textoSalto({ desde: "RI-000004", hasta: "RI-000006", cantidad: 3 })).toBe("RI-000004 a RI-000006 (3 números)");
    expect(textoSalto({ desde: "RI-000004", hasta: "RI-000004", cantidad: 1 })).toBe("RI-000004 (1 número)");
    expect(textoCambio({ fecha: "2026-12-07T10:00:00", usuario: "admin", valorAnterior: "3", valorNuevo: "7" }))
      .toBe("Coincide con el cambio de correlativo del 07/12/2026 (admin): de 3 a 7.");
    expect(textoCambio(null)).toBe("");
  });

  it("el Excel se llama por el mes", () => {
    expect(nombreExcel(2026, 3)).toBe("REP-04_2026-03.xlsx");
  });
});

describe("REP-07 a REP-10 (Fase 8B)", () => {
  it("tienen título y opciones", () => {
    expect(TITULOS["REP-07"]).toBe("Existencias valorizadas");
    expect(TITULOS["REP-10"]).toBe("Artículos más vendidos y consumidos");
    expect(Object.keys(AGRUPAR_CONSUMO)).toEqual(["ARTICULO", "PACIENTE"]);
    expect(TOPS).toEqual([10, 20, 50]);
    expect(TOPS).toContain(TOP_POR_DEFECTO);
  });

  it("nombra el artículo y marca las cantidades negativas", () => {
    expect(nombreArticulo({ codigo: "AMOX", nombre: "Amoxicilina", presentacion: "Cápsula" })).toBe("AMOX · Amoxicilina · Cápsula");
    expect(nombreArticulo({ codigo: null, nombre: "Gasa", presentacion: null })).toBe("Gasa");
    expect(claseCantidad(-2)).toBe("numero rep-negativo");
    expect(claseCantidad(0)).toBe("numero");
  });

  it("los filtros aplicados de la impresión", () => {
    const suc = { sucursal: PRI };
    expect(filtrosAplicados("REP-07", { ...suc, categoria: { nombre: "Antibióticos" }, texto: "amox" })).toEqual([
      ["Sucursal", "Principal"],
      ["Existencia", "Actual, sin los artículos en cero"],
      ["Categoría", "Antibióticos"],
      ["Texto", "amox"],
    ]);
    expect(filtrosAplicados("REP-07", { ...suc, categoria: null, texto: null })[2]).toEqual(["Categoría", "Todas"]);
    expect(filtrosAplicados("REP-08", { ...suc, desde: "2026-12-01", hasta: "2026-12-11", tipo: "VENTA",
      articulo: { codigo: "A1", nombre: "Gasa", presentacion: null } })).toEqual([
      ["Sucursal", "Principal"],
      ["Período", "Del 01/12/2026 al 11/12/2026"],
      ["Tipo", "Venta"],
      ["Artículo", "A1 · Gasa"],
    ]);
    expect(filtrosAplicados("REP-08", { ...suc, desde: "2026-12-11", hasta: "2026-12-11", tipo: null, articulo: null }).slice(2))
      .toEqual([["Tipo", "Todos"], ["Artículo", "Todos"]]);
    expect(filtrosAplicados("REP-09", { ...suc, desde: "2026-12-11", hasta: "2026-12-11", agrupar: "PACIENTE" })[2])
      .toEqual(["Agrupado", "Por paciente"]);
    expect(filtrosAplicados("REP-10", { sucursal: { sucursalId: null, nombre: "Todas las sucursales" }, desde: "2026-12-01",
      hasta: "2026-12-11", top: 20 })).toEqual([
      ["Sucursal", "Todas las sucursales"],
      ["Período", "Del 01/12/2026 al 11/12/2026"],
      ["Ranking", "Los 20 primeros"],
    ]);
  });

  it("la impresión de REP-08 lleva el artículo elegido por id", () => {
    expect(rutaImpresion("REP-08", { desde: "2026-12-01", hasta: "2026-12-11", tipo: "", articuloId: 7 }))
      .toBe("/imprimir/rep/REP-08?desde=2026-12-01&hasta=2026-12-11&articuloId=7");
    expect(parametrosDeImpresion("?articuloId=7&articulo=Gasa")).toEqual({ articuloId: "7" });
  });
});
