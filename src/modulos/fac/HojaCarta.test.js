import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FACTURA } from "./fac.js";
import HojaCarta from "./HojaCarta.jsx";

// La hoja carta lleva todos los datos fiscales de la matricial (pedido del usuario, Fase 6B).
const hoja = {
  formato: "CARTA",
  consultorio: { nombre: "Clínica Ejemplo", rtn: "08011990123456", correo: "c@e.hn", logo: { tipoMime: "image/png", base64: "AAAA" } },
  sucursal: { nombre: "Central", direccion: "Col. Palmira", telefono: "2222-0000" },
  documento: {
    tipo: FACTURA, tipoNombre: "Factura", numero: "001-001-01-00000001", fecha: "2026-12-08T10:15:00",
    clienteNombre: "Juan Pérez", clienteRtn: "08011990000001", medico: "Dra. Ana", usuario: "Admin", estado: "ANULADO",
  },
  anulacion: { motivo: "Cliente equivocado", usuario: "Admin", fecha: "2026-12-08T11:00:00" },
  cai: { cai: "ABC123", rangoDesde: "001-001-01-00000001", rangoHasta: "001-001-01-00000100", fechaLimite: "2026-12-31" },
  lineas: [
    { orden: 1, descripcion: "Consulta general", cantidad: 1, precio: 500, subtotal: 500, descuento: 50, importe: 450, noCobrado: false },
    { orden: 2, descripcion: "Gasas", cantidad: 2, precio: 4, subtotal: 8, descuento: 0, importe: 0, noCobrado: true },
  ],
  totales: {
    subtotal: 500, descuento: 50, exento: 450, gravado15: 0, gravado18: 0, isv15: 0, isv18: 0, porcentaje15: 15, porcentaje18: 18,
    total: 450, totalEnLetras: "CUATROCIENTOS CINCUENTA LEMPIRAS CON 00/100",
  },
  pagos: [{ formaPago: "Efectivo", monto: 450 }],
  leyenda: "La factura es beneficio de todos. Exíjala.",
};

const html = (h, copia) => renderToStaticMarkup(createElement(HojaCarta, { hoja: h, copia }));

describe("hoja carta", () => {
  it("lleva todos los datos fiscales", () => {
    const t = html(hoja, false);
    for (const dato of [
      "FACTURA", "001-001-01-00000001", "08/12/2026 10:15", "ORIGINAL",
      "Clínica Ejemplo", "RTN 08011990123456", "Central", "Col. Palmira", "Tel. 2222-0000",
      "ABC123", "001-001-01-00000001 al 001-001-01-00000100", "31/12/2026",
      "Juan Pérez", "08011990000001", "Dra. Ana",
      "Subtotal", "Descuento", "Importe exento", "Importe gravado 15 %", "Importe gravado 18 %", "ISV 15 %", "ISV 18 %", "L 450.00",
      "Son: CUATROCIENTOS CINCUENTA LEMPIRAS CON 00/100", "Efectivo 450.00", "La factura es beneficio de todos. Exíjala.",
      "*** ANULADO ***", "Motivo: Cliente equivocado", "(sin cargo)", "data:image/png;base64,AAAA",
    ])
      expect(t).toContain(dato);
  });

  it("COPIA, y el recibo sin CAI ni desglose", () => {
    const recibo = { ...hoja, cai: null, anulacion: null, documento: { ...hoja.documento, tipo: "RECIBO", tipoNombre: "Recibo interno" } };
    const t = html(recibo, true);
    expect(t).toContain("COPIA");
    expect(t).toContain("RECIBO INTERNO");
    expect(t).not.toContain("CAI");
    expect(t).not.toContain("ISV 15 %");
    expect(t).not.toContain("ANULADO");
  });
});
