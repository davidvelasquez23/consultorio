import { describe, expect, it } from "vitest";
import {
  filtrosIniciales,
  lineasDeAnulacion,
  nombreDocumento,
  puedeAnularse,
  rangoInvalido,
  rutaReimpresion,
  totalesDeHoja,
  ANCHO,
  aCantidad,
  agregarItem,
  aMonto,
  calcularTotales,
  documentoParaEnviar,
  envolver,
  erroresDeDocumento,
  faltantes,
  FACTURA,
  importeDeLinea,
  limpiarMonto,
  lineaDeItem,
  pagoNuevo,
  porcentajes,
  RECIBO,
  redondear,
  renglonesDeHoja,
  sumaDePagos,
  tiposDisponibles,
} from "./fac.js";

const IMP = { EXENTO: "EXENTO", ISV15: "ISV15", ISV18: "ISV18" };

// "precio|cantidad|descuento|impuesto[|nc]" separadas por ';' (mismo formato que CalculoReferencia del backend).
const lineas = (texto) =>
  texto.split(";").map((t, i) => {
    const [precio, cantidad, descuento, impuesto, nc] = t.split("|");
    return {
      ...lineaDeItem({ tipo: nc ? "ARTICULO" : "SERVICIO", itemId: i + 1, nombre: `Ítem ${i}`, precio: Number(precio), impuestoCodigo: IMP[impuesto] }, nc === "nc"),
      cantidad,
      descuento,
    };
  });

describe("cálculo de totales (mismos casos que la prueba de la base)", () => {
  it.each([
    ["500|1|50|EXENTO;10|3|0.33|ISV15", true, { subtotal: 530, descuento: 50.33, exento: 450, gravado15: 29.67, gravado18: 0, isv15: 4.45, isv18: 0, total: 484.12 }],
    ["100|1|100|EXENTO;20|1|0|ISV18", true, { subtotal: 120, descuento: 100, exento: 0, gravado15: 0, gravado18: 20, isv15: 0, isv18: 3.6, total: 23.6 }],
    ["0.03|1|0|ISV15;0.05|1|0|ISV15;0.02|1|0|ISV15", true, { subtotal: 0.1, descuento: 0, exento: 0, gravado15: 0.1, gravado18: 0, isv15: 0.02, isv18: 0, total: 0.12 }],
    ["15|2|0|ISV15;8|1|0|ISV18|nc;12.5|3|1.5|ISV18", true, { subtotal: 67.5, descuento: 1.5, exento: 0, gravado15: 30, gravado18: 36, isv15: 4.5, isv18: 6.48, total: 76.98 }],
    ["33.33|3|0.01|ISV15;19.99|7|0|ISV18;45|1|0|EXENTO", true, { subtotal: 284.92, descuento: 0.01, exento: 45, gravado15: 99.98, gravado18: 139.93, isv15: 15, isv18: 25.19, total: 325.1 }],
    ["80|1|0|ISV15;50|2|10|ISV18", false, { subtotal: 180, descuento: 10, exento: 170, gravado15: 0, gravado18: 0, isv15: 0, isv18: 0, total: 170 }],
  ])("%s (ISV: %s)", (texto, calculaIsv, esperado) => {
    expect(calcularTotales(lineas(texto), { calculaIsv })).toEqual(esperado);
  });

  it("usa los porcentajes vigentes de los impuestos", () => {
    const p = porcentajes([{ codigo: "ISV15", porcentaje: 16 }, { codigo: "EXENTO", porcentaje: 0 }]);
    expect(p).toEqual({ porcentaje15: 16, porcentaje18: 18 });
    expect(calcularTotales(lineas("100|1|0|ISV15"), p).isv15).toBe(16);
  });

  it("redondea mitad hacia arriba, en centavos", () => {
    expect(redondear(1.005)).toBe(1.01);
    expect(redondear(4.4505)).toBe(4.45);
    expect(redondear(0.015)).toBe(0.02);
  });

  it("la línea no cobrada no suma y la inválida se ignora en la vista previa", () => {
    const [l] = lineas("8|2|0|ISV15|nc");
    expect(importeDeLinea(l)).toBe(0);
    expect(calcularTotales([{ ...lineas("10|1|0|EXENTO")[0], cantidad: "x" }]).total).toBe(0);
  });
});

describe("líneas", () => {
  const art = { tipo: "ARTICULO", itemId: 7, nombre: "Gasas", precio: 5, impuestoCodigo: "ISV15", controlaInventario: true, existencia: 3 };

  it("agregar el mismo ítem suma 1; cobrado y no cobrado van aparte", () => {
    let ls = agregarItem([], art);
    ls = agregarItem(ls, art);
    expect(ls).toHaveLength(1);
    expect(ls[0].cantidad).toBe("2");
    ls = agregarItem(ls, art, true);
    expect(ls).toHaveLength(2);
    expect(ls[1].noCobrado).toBe(true);
  });

  it("un servicio nunca es no cobrado", () => {
    expect(lineaDeItem({ tipo: "SERVICIO", itemId: 1, nombre: "Consulta", precio: 100 }, true).noCobrado).toBe(false);
  });

  it("la existencia se revisa con cobradas + no cobradas del mismo artículo", () => {
    const ls = [
      { ...lineaDeItem(art), cantidad: "2" },
      { ...lineaDeItem(art, true), cantidad: "2" },
      { ...lineaDeItem({ ...art, itemId: 8, controlaInventario: false, existencia: null }), cantidad: "50" },
    ];
    expect(faltantes(ls)).toEqual([{ nombre: "Gasas", existencia: 3, cantidad: 4 }]);
    expect(faltantes(ls.slice(0, 1))).toEqual([]);
  });

  it("cantidades y montos escritos", () => {
    expect(aCantidad("12")).toBe(12);
    expect(aCantidad("1.5")).toBeNull();
    expect(aMonto("")).toBe(0);
    expect(aMonto("", null)).toBeNull();
    expect(aMonto("10.5")).toBe(10.5);
    expect(aMonto("10.555")).toBeNull();
    expect(limpiarMonto("1a2.3.45")).toBe("12.34");
  });
});

describe("validación del documento", () => {
  const base = { tipo: FACTURA, clienteNombre: "Consumidor final", clienteRtn: "" };
  const ls = lineas("100|1|0|EXENTO");
  const total = calcularTotales(ls);
  const pago = (forma, m) => ({ ...pagoNuevo(forma, m) });

  it("sin errores cuando los pagos suman el total", () => {
    expect(erroresDeDocumento(base, ls, [pago(1, "60"), pago(2, "40")], total)).toEqual([]);
    expect(sumaDePagos([pago(1, "60.10"), pago(2, "39.90")])).toBe(100);
  });

  it("cliente, RTN, líneas, total y pagos", () => {
    const m = (datos, l, p) => erroresDeDocumento(datos, l, p, calcularTotales(l)).map((e) => e.mensaje);
    expect(m({ ...base, clienteNombre: " " }, ls, [pago(1, "100")])).toContain("Escriba el nombre del cliente.");
    expect(m({ ...base, clienteRtn: "0801-1990" }, ls, [pago(1, "100")])[0]).toMatch(/14 dígitos/);
    expect(m(base, [], [])).toContain("Agregue al menos un servicio o artículo.");
    expect(m(base, lineas("100|1|100|EXENTO"), [pago(1, "1")])).toContain("El total debe ser mayor que 0.");
    expect(m(base, lineas("100|1|150|EXENTO"), [pago(1, "1")])).toContain("El descuento no puede ser mayor que el subtotal de la línea.");
    expect(m(base, lineas("100|0|0|EXENTO"), [pago(1, "1")])[0]).toMatch(/entero de 1 a 9999/);
    expect(m(base, ls, [pago(1, "50"), pago(1, "50")])).toContain("Cada forma de pago va una sola vez.");
    expect(m(base, ls, [pago(1, "0")])).toContain("El monto del pago debe ser mayor que 0.");
    expect(m(base, ls, [pago(1, "99.99")]).at(-1)).toMatch(/deben sumar exactamente el total/);
    const nc = lineas("8|1|0|ISV15|nc");
    expect(m(base, [...ls, { ...nc[0], descuento: "1" }], [pago(1, "100")])).toContain("Una línea no cobrada no lleva descuento.");
  });

  it("arma el cuerpo de la petición", () => {
    const l = [lineas("100|2|5|EXENTO")[0], { ...lineas("8|1|0|ISV15|nc")[0], itemId: 9 }];
    const cuerpo = documentoParaEnviar(
      { tipo: RECIBO, paciente: { pacienteId: 3 }, clienteNombre: " Ana ", clienteRtn: "", medicoId: "4", atencionId: 11 },
      l,
      [pago("2", "195")],
      true
    );
    expect(cuerpo).toEqual({
      tipo: RECIBO,
      pacienteId: 3,
      clienteNombre: "Ana",
      clienteRtn: null,
      medicoId: 4,
      atencionId: 11,
      lineas: [
        { servicioId: 1, articuloId: null, cantidad: 2, descuento: 5, noCobrado: false },
        { servicioId: null, articuloId: 9, cantidad: 1, descuento: 0, noCobrado: true },
      ],
      pagos: [{ formaPagoId: 2, monto: 195 }],
      confirmarSinStock: true,
    });
  });

  it("tipos disponibles según el CAI y el permiso RECIBO", () => {
    expect(tiposDisponibles({ cai: { permiteFacturar: true }, puedeRecibo: true })).toEqual([FACTURA, RECIBO]);
    expect(tiposDisponibles({ cai: { permiteFacturar: false }, puedeRecibo: false })).toEqual([]);
    expect(tiposDisponibles({ cai: null, puedeRecibo: true })).toEqual([RECIBO]);
  });
});

describe("hoja matricial", () => {
  const hoja = {
    consultorio: { nombre: "Clínica Ejemplo", rtn: "08011990123456", correo: "c@e.hn", logo: null },
    sucursal: { nombre: "Central", direccion: "Col. Palmira", telefono: "2222-0000" },
    documento: {
      tipo: FACTURA, tipoNombre: "Factura", numero: "001-001-01-00000001", fecha: "2026-12-07T10:15:00.123",
      clienteNombre: "Consumidor final", clienteRtn: null, medico: "Dra. Ana", usuario: "Admin",
    },
    cai: { cai: "ABC", rangoDesde: "001-001-01-00000001", rangoHasta: "001-001-01-00000100", fechaLimite: "2026-12-31" },
    lineas: [
      { orden: 1, descripcion: "Consulta general con una descripción muy larga que no cabe", cantidad: 1, precio: 500, subtotal: 500, descuento: 50, importe: 450, noCobrado: false },
      { orden: 2, descripcion: "Gasas", cantidad: 2, precio: 4, subtotal: 8, descuento: 0, importe: 0, noCobrado: true },
    ],
    totales: { subtotal: 500, descuento: 50, exento: 450, gravado15: 0, gravado18: 0, isv15: 0, isv18: 0, porcentaje15: 15, porcentaje18: 18, total: 1234.5, totalEnLetras: "UN MIL DOSCIENTOS TREINTA Y CUATRO LEMPIRAS CON 50/100" },
    pagos: [{ formaPago: "Efectivo", monto: 1234.5 }],
    leyenda: "La factura es beneficio de todos. Exíjala.",
  };

  it("ningún renglón pasa de 80 columnas", () => {
    const r = renglonesDeHoja(hoja);
    expect(r.every((x) => x.length <= ANCHO)).toBe(true);
    expect(r.join("\n")).toContain("ORIGINAL");
    expect(renglonesDeHoja(hoja, true).join("\n")).toContain("COPIA");
  });

  it("lleva CAI, rango, fecha límite, total en letras y la no cobrada en 0", () => {
    const t = renglonesDeHoja(hoja).join("\n");
    expect(t).toContain("CAI: ABC");
    expect(t).toContain("Rango autorizado: 001-001-01-00000001 al 001-001-01-00000100");
    expect(t).toContain("Fecha límite de emisión: 31/12/2026");
    expect(t).toContain("Son: UN MIL DOSCIENTOS TREINTA Y CUATRO LEMPIRAS CON 50/100");
    expect(t).toMatch(/Gasas \(sin cargo\).*0\.00$/m);
    expect(t).toContain("1,234.50");
  });

  it("el recibo no lleva CAI ni el desglose del ISV", () => {
    const t = renglonesDeHoja({ ...hoja, cai: null, documento: { ...hoja.documento, tipo: RECIBO, tipoNombre: "Recibo" } }).join("\n");
    expect(t).not.toContain("CAI");
    expect(t).not.toContain("ISV");
    expect(t).toContain("RECIBO");
  });

  it("envolver respeta el ancho y corta palabras más largas", () => {
    expect(envolver("uno dos tres", 7)).toEqual(["uno dos", "tres"]);
    expect(envolver("abcdefghij", 4)).toEqual(["abcd", "efgh", "ij"]);
  });
});

describe("hoja: totales y anulación (matricial y carta)", () => {
  const base = {
    documento: { tipo: FACTURA },
    totales: { subtotal: 100, descuento: 10, exento: 50, gravado15: 40, gravado18: 0, isv15: 6, isv18: 0, porcentaje15: 15, porcentaje18: 18, total: 96 },
  };

  it("la factura lleva el desglose fiscal y el recibo solo el total", () => {
    const f = totalesDeHoja(base);
    expect(f.map((x) => x.etiqueta)).toEqual([
      "Subtotal", "Descuento", "Importe exento", "Importe gravado 15 %", "Importe gravado 18 %", "ISV 15 %", "ISV 18 %", "Total",
    ]);
    expect(f.at(-1)).toEqual({ etiqueta: "Total", valor: 96, total: true });
    expect(totalesDeHoja({ ...base, documento: { tipo: RECIBO } })).toEqual([{ etiqueta: "Total", valor: 96, total: true }]);
  });

  it("la marca ANULADO lleva el motivo y quién anuló; vigente, nada", () => {
    expect(lineasDeAnulacion({ anulacion: null })).toEqual([]);
    expect(lineasDeAnulacion({ anulacion: { motivo: "Duplicada", usuario: "Ana", fecha: "2026-12-08T09:30:00" } })).toEqual([
      "*** ANULADO ***", "Motivo: Duplicada", "Anuló: Ana · 08/12/2026 09:30",
    ]);
  });
});

describe("hoja matricial anulada", () => {
  const hoja = {
    consultorio: { nombre: "Clínica", rtn: null, correo: null, logo: null },
    sucursal: { nombre: "Central", direccion: null, telefono: null },
    documento: { tipo: RECIBO, tipoNombre: "Recibo", numero: "RI-000001", fecha: "2026-12-08T10:00:00", clienteNombre: "Ana", usuario: "Admin" },
    anulacion: { motivo: "Se cobró dos veces al mismo paciente por la misma consulta de control del día de hoy", usuario: "Admin", fecha: "2026-12-08T11:00:00" },
    cai: null,
    lineas: [{ orden: 1, descripcion: "Consulta", cantidad: 1, precio: 10, subtotal: 10, descuento: 0, importe: 10, noCobrado: false }],
    totales: { total: 10, totalEnLetras: "DIEZ LEMPIRAS CON 00/100" },
    pagos: [],
    leyenda: null,
  };

  it("marca ANULADO con el motivo sin pasar de 80 columnas", () => {
    const r = renglonesDeHoja(hoja, true);
    expect(r.every((x) => x.length <= ANCHO)).toBe(true);
    const t = r.join("\n");
    expect(t).toContain("*** ANULADO ***");
    expect(t).toContain("Motivo: Se cobró dos veces");
    expect(t).toContain("COPIA");
  });
});

describe("FAC-03 y FAC-04", () => {
  it("filtros por omisión: el mes en curso", () => {
    expect(filtrosIniciales("2026-12-08")).toEqual({ numero: "", desde: "2026-12-01", hasta: "2026-12-08", cliente: "", estado: "", tipo: "" });
    expect(rangoInvalido({ desde: "2026-12-08", hasta: "2026-12-01" })).toBe(true);
    expect(rangoInvalido({ desde: "2026-12-01", hasta: "" })).toBe(false);
  });

  it("se puede anular solo vigente y sin impedimento", () => {
    expect(puedeAnularse({ estado: "VIGENTE", impedimentoAnulacion: null })).toBe(true);
    expect(puedeAnularse({ estado: "VIGENTE", impedimentoAnulacion: "La factura es de 11/2026…" })).toBe(false);
    expect(puedeAnularse({ estado: "ANULADO", impedimentoAnulacion: "El documento ya está anulado." })).toBe(false);
    expect(puedeAnularse(null)).toBe(false);
  });

  it("la reimpresión va a la ruta de copia con el formato", () => {
    expect(rutaReimpresion(7, "CARTA")).toBe("/imprimir/fac/7/copia?formato=CARTA");
    expect(nombreDocumento(RECIBO, "RI-000003")).toBe("Recibo RI-000003");
  });
});
