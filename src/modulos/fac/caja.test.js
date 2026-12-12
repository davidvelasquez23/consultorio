import { describe, expect, it } from "vitest";
import {
  avisoCajaFacturacion,
  avisoDevolucion,
  cierreParaEnviar,
  contadoInicial,
  diferenciasDeCierre,
  errorDeApertura,
  erroresDeCierre,
  erroresDeSalida,
  filtrosCaja,
  mensajeResultadoCaja,
  salidaParaEnviar,
  sinErroresDeCierre,
  totalesDelCuadre,
} from "./caja.js";

describe("abrir", () => {
  it("el fondo es 0 o más con hasta 2 decimales", () => {
    expect(errorDeApertura("0")).toBeNull();
    expect(errorDeApertura("150.50")).toBeNull();
    expect(errorDeApertura("")).not.toBeNull();
    expect(errorDeApertura("-1")).not.toBeNull();
    expect(errorDeApertura("1.234")).not.toBeNull();
  });

  it("el historial empieza en el mes en curso", () => {
    expect(filtrosCaja("2026-12-12")).toEqual({ desde: "2026-12-01", hasta: "2026-12-12", estado: "" });
  });
});

describe("salidas", () => {
  const base = { monto: "40", concepto: " Pago de agua ", categoriaGastoId: "", proveedorId: "", numeroDocumento: "" };

  it("monto mayor que 0 y no mayor que el esperado; concepto obligatorio", () => {
    expect(erroresDeSalida(base, 100)).toEqual({});
    expect(erroresDeSalida({ ...base, monto: "0" }, 100).monto).toMatch(/mayor que 0/);
    expect(erroresDeSalida({ ...base, monto: "100.01" }, 100).monto).toMatch(/L 100\.00/);
    expect(erroresDeSalida({ ...base, monto: "100" }, 100)).toEqual({});
    expect(erroresDeSalida({ ...base, concepto: "  " }, 100).concepto).toBeTruthy();
    expect(erroresDeSalida({ ...base, concepto: "x".repeat(501) }, 100).concepto).toMatch(/500/);
  });

  it("proveedor o número solo con categoría (con gasto)", () => {
    expect(erroresDeSalida({ ...base, proveedorId: "3" }, 100).categoriaGastoId).toBeTruthy();
    expect(erroresDeSalida({ ...base, numeroDocumento: "F-1" }, 100).categoriaGastoId).toBeTruthy();
    expect(erroresDeSalida({ ...base, categoriaGastoId: "2", proveedorId: "3", numeroDocumento: "F-1" }, 100)).toEqual({});
    expect(erroresDeSalida({ ...base, categoriaGastoId: "2", numeroDocumento: "x".repeat(31) }, 100).numeroDocumento).toBeTruthy();
  });

  it("el cuerpo lleva el gasto solo con categoría", () => {
    expect(salidaParaEnviar(base)).toEqual({ monto: 40, concepto: "Pago de agua", categoriaGastoId: null, proveedorId: null, numeroDocumento: null });
    expect(salidaParaEnviar({ ...base, categoriaGastoId: "2", proveedorId: "3", numeroDocumento: " F-1 " })).toEqual({
      monto: 40,
      concepto: "Pago de agua",
      categoriaGastoId: 2,
      proveedorId: 3,
      numeroDocumento: "F-1",
    });
  });
});

describe("cierre", () => {
  const formas = [
    { formaPagoId: 1, formaPago: "Efectivo", esEfectivo: true, esperado: 150 },
    { formaPagoId: 4, formaPago: "Tarjeta", esEfectivo: false, esperado: 30 },
  ];

  it("lo contado va por cada forma esperada y la diferencia es contado − esperado", () => {
    const contado = { ...contadoInicial(formas), 1: "140", 4: "30" };
    expect(contadoInicial(formas)).toEqual({ 1: "", 4: "" });
    expect(diferenciasDeCierre(formas, contado).map((f) => f.diferencia)).toEqual([-10, 0]);
    expect(cierreParaEnviar(formas, contado, "  Faltan 10 ")).toEqual({
      contado: [
        { formaPagoId: 1, monto: 140 },
        { formaPagoId: 4, monto: 30 },
      ],
      observacion: "Faltan 10",
    });
  });

  it("con diferencia exige la observación; cada forma necesita lo contado", () => {
    expect(sinErroresDeCierre(erroresDeCierre(formas, { 1: "150", 4: "30" }, ""))).toBe(true);
    expect(erroresDeCierre(formas, { 1: "150.10", 4: "30" }, "").observacion).toBeTruthy();
    expect(sinErroresDeCierre(erroresDeCierre(formas, { 1: "150.10", 4: "30" }, "Sobran 10 centavos"))).toBe(true);
    expect(erroresDeCierre(formas, { 1: "", 4: "30" }, "").formas).toHaveProperty("1");
    expect(erroresDeCierre(formas, { 1: "150", 4: "30" }, "x".repeat(501)).observacion).toMatch(/500/);
  });
});

describe("cuadre", () => {
  it("totales al pie: solo lo vigente", () => {
    const c = {
      documentos: [
        { estado: "VIGENTE", total: 100, efectivo: 70 },
        { estado: "VIGENTE", total: 0.1, efectivo: 0.1 },
        { estado: "ANULADO", total: 50, efectivo: 50 },
      ],
      salidas: [
        { estado: "VIGENTE", monto: 20 },
        { estado: "ANULADA", monto: 5 },
      ],
    };
    expect(totalesDelCuadre(c)).toEqual({ documentos: 2, total: 100.1, efectivo: 70.1, anulados: 1, salidas: 1, montoSalidas: 20 });
  });
});

describe("la caja al facturar (FAC-01)", () => {
  const aqui = { cajaSesionId: 5, enEstaSucursal: true, sucursal: "Centro" };
  const otra = { cajaSesionId: 5, enEstaSucursal: false, sucursal: "Norte" };

  it("caja abierta aquí: sin aviso", () => {
    expect(avisoCajaFacturacion({ cajaActual: aqui, cajaObligatoria: true })).toBeNull();
  });

  it("sin caja o en otra sucursal: bloquea solo con CAJA_OBLIGATORIA", () => {
    expect(avisoCajaFacturacion({ cajaActual: null, cajaObligatoria: true }).bloquea).toBe(true);
    expect(avisoCajaFacturacion({ cajaActual: null, cajaObligatoria: false })).toMatchObject({ bloquea: false, tipo: "aviso" });
    const r = avisoCajaFacturacion({ cajaActual: otra, cajaObligatoria: true });
    expect(r.bloquea).toBe(true);
    expect(r.texto).toContain("Norte");
    expect(avisoCajaFacturacion({ cajaActual: otra, cajaObligatoria: false })).toMatchObject({ bloquea: false });
  });
});

describe("el efectivo al anular (FAC-04)", () => {
  it("avisa qué pasará y bloquea si la base da un impedimento", () => {
    expect(avisoDevolucion({ efectivo: 0, modo: "SIN_EFECTIVO" })).toBeNull();
    expect(avisoDevolucion({ efectivo: 25, modo: "CAJA_ABIERTA", cajaSesionId: 7 }).texto).toContain("N.º 7");
    expect(avisoDevolucion({ efectivo: 25, modo: "DEVOLUCION", cajaSesionId: 8 }).texto).toContain("devolución");
    expect(avisoDevolucion({ efectivo: 25, modo: "SIN_CAJA" })).toMatchObject({ tipo: "aviso", bloquea: false });
    expect(avisoDevolucion({ efectivo: 25, modo: "DEVOLUCION", codigo: "51658", impedimento: "No alcanza" })).toEqual({
      tipo: "error",
      bloquea: true,
      texto: "No alcanza",
    });
  });

  it("el mensaje tras anular es el de la API", () => {
    expect(mensajeResultadoCaja({ modo: "CAJA_ABIERTA", monto: 25 })).toBe(" El efectivo (L 25.00) se descontó de la caja abierta del documento.");
    expect(mensajeResultadoCaja({ modo: "DEVOLUCION", monto: 1234.5 })).toBe(" Se registró la devolución de L 1,234.50 en su caja.");
    expect(mensajeResultadoCaja({ modo: "SIN_CAJA", monto: 70 })).toBe(" El efectivo (L 70.00) no se registró como salida de ninguna caja.");
    expect(mensajeResultadoCaja({ modo: "SIN_EFECTIVO", monto: 0 })).toBe("");
    expect(mensajeResultadoCaja(null)).toBe("");
  });
});
