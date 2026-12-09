import { describe, expect, it } from "vitest";
import {
  detalleDeEvento,
  agruparAntecedentes,
  alergiasVigentes,
  calcularImc,
  confirmaNombre,
  errorDeAdjunto,
  errorDeSigno,
  erroresDeReceta,
  erroresDeSignos,
  fechaHora,
  lineasParaEnviar,
  lineaVacia,
  primeraPantalla,
  resumenEliminado,
  rutaImpresion,
  signosDeImpresion,
  signosParaEnviar,
  signosTomados,
  tamanoLegible,
  textoClave,
  TIPOS_HISTORIAL,
  tipoDeArchivo,
} from "./cli.js";

// Los mismos rangos que cli.signo_vital (F4B-2); en la pantalla vienen de la API.
const SIGNOS = [
  { codigo: "presionSistolica", nombre: "Presión sistólica", unidad: "mmHg", minimo: 40, maximo: 300, decimales: 0 },
  { codigo: "presionDiastolica", nombre: "Presión diastólica", unidad: "mmHg", minimo: 20, maximo: 200, decimales: 0 },
  { codigo: "temperatura", nombre: "Temperatura", unidad: "°C", minimo: 30, maximo: 45, decimales: 1 },
  { codigo: "peso", nombre: "Peso", unidad: "kg", minimo: 0.5, maximo: 400, decimales: 2 },
  { codigo: "talla", nombre: "Talla", unidad: "cm", minimo: 30, maximo: 250, decimales: 1 },
  { codigo: "glucosaCapilar", nombre: "Glucosa capilar", unidad: "mg/dL", minimo: 10, maximo: 1000, decimales: 0 },
];
const signo = (c) => SIGNOS.find((s) => s.codigo === c);

describe("signos vitales", () => {
  it("aceptan los límites del rango y rechazan lo de afuera", () => {
    expect(errorDeSigno(signo("temperatura"), "30")).toBeNull();
    expect(errorDeSigno(signo("temperatura"), "45")).toBeNull();
    expect(errorDeSigno(signo("temperatura"), "29.9")).toBe("Entre 30 y 45 °C.");
    expect(errorDeSigno(signo("glucosaCapilar"), "1001")).toBe("Entre 10 y 1000 mg/dL.");
    expect(errorDeSigno(signo("peso"), "0.5")).toBeNull();
  });

  it("vacío es válido (todos son opcionales); texto no", () => {
    expect(errorDeSigno(signo("peso"), "")).toBeNull();
    expect(errorDeSigno(signo("peso"), "  ")).toBeNull();
    expect(errorDeSigno(signo("peso"), "setenta")).toBe("Peso debe ser un número.");
  });

  it("respetan los decimales (los ceros a la derecha no cuentan) y aceptan coma", () => {
    expect(errorDeSigno(signo("temperatura"), "36.5")).toBeNull();
    expect(errorDeSigno(signo("temperatura"), "36.50")).toBeNull();
    expect(errorDeSigno(signo("temperatura"), "36,55")).toBe("Hasta 1 decimal.");
    expect(errorDeSigno(signo("peso"), "70.255")).toBe("Hasta 2 decimales.");
    expect(errorDeSigno(signo("presionSistolica"), "120.5")).toBe("Sin decimales.");
  });

  it("la presión lleva los dos valores o ninguno", () => {
    expect(erroresDeSignos(SIGNOS, { presionSistolica: "120" })).toEqual({
      presionDiastolica: "La presión lleva sistólica y diastólica.",
    });
    expect(erroresDeSignos(SIGNOS, { presionDiastolica: "80" })).toEqual({
      presionSistolica: "La presión lleva sistólica y diastólica.",
    });
    expect(erroresDeSignos(SIGNOS, { presionSistolica: "120", presionDiastolica: "80" })).toEqual({});
    expect(erroresDeSignos(SIGNOS, {})).toEqual({});
  });

  it("se envían como número o null", () => {
    expect(signosParaEnviar(SIGNOS, { temperatura: "36,5", peso: "" })).toEqual({
      presionSistolica: null,
      presionDiastolica: null,
      temperatura: 36.5,
      peso: null,
      talla: null,
      glucosaCapilar: null,
    });
  });

  it("el IMC se calcula como la base (1 decimal) y solo con peso y talla", () => {
    expect(calcularImc("70", "175")).toBe(22.9);
    expect(calcularImc("70", "")).toBeNull();
    expect(calcularImc("", "175")).toBeNull();
  });

  it("se muestran con la presión junta y el IMC al final", () => {
    expect(signosTomados(SIGNOS, { presionSistolica: 120, presionDiastolica: 80, peso: 70, talla: 175, imc: 22.9 })).toEqual([
      { codigo: "presion", nombre: "Presión arterial", texto: "120/80 mmHg" },
      { codigo: "peso", nombre: "Peso", texto: "70 kg" },
      { codigo: "talla", nombre: "Talla", texto: "175 cm" },
      { codigo: "imc", nombre: "IMC", texto: "22.9 kg/m²" },
    ]);
    expect(
      signosDeImpresion([
        { codigo: "presion_sistolica", nombre: "Presión sistólica", valor: 120, unidad: "mmHg" },
        { codigo: "presion_diastolica", nombre: "Presión diastólica", valor: 80, unidad: "mmHg" },
        { codigo: "temperatura", nombre: "Temperatura", valor: 36.5, unidad: "°C" },
      ])
    ).toEqual([
      { codigo: "presion", nombre: "Presión arterial", texto: "120/80 mmHg" },
      { codigo: "temperatura", nombre: "Temperatura", texto: "36.5 °C" },
    ]);
  });
});

describe("antecedentes", () => {
  const lista = [
    { tipo: "CIRUGIA", descripcion: "Apendicectomía", vigente: true },
    { tipo: "ALERGIA", descripcion: "Penicilina", vigente: true },
    { tipo: "ALERGIA", descripcion: "Látex", vigente: false },
  ];

  it("la alerta muestra solo las alergias vigentes", () => {
    expect(alergiasVigentes(lista)).toEqual(["Penicilina"]);
    expect(alergiasVigentes(null)).toEqual([]);
  });

  it("se agrupan por tipo, alergias primero, sin grupos vacíos", () => {
    expect(agruparAntecedentes(lista).map((g) => [g.codigo, g.items.length])).toEqual([
      ["ALERGIA", 2],
      ["CIRUGIA", 1],
    ]);
  });
});

describe("recetas", () => {
  const linea = (datos) => ({ ...lineaVacia(), ...datos });

  it("piden al menos una línea, medicamento o artículo, e indicaciones", () => {
    expect(erroresDeReceta([])).toEqual([{ indice: null, mensaje: "La receta debe tener al menos un medicamento." }]);
    expect(erroresDeReceta([linea({})]).map((e) => e.mensaje)).toEqual([
      "Escriba el medicamento o elíjalo de los artículos.",
      "Escriba la dosis o las indicaciones.",
    ]);
    expect(erroresDeReceta([linea({ articuloId: 5, indicaciones: "1 cada 8 horas" })])).toEqual([]);
  });

  it("la cantidad es opcional, entera, de 1 a 9999", () => {
    const base = { medicamento: "Acetaminofén", indicaciones: "1 cada 8 horas" };
    expect(erroresDeReceta([linea({ ...base, cantidad: "10" })])).toEqual([]);
    for (const c of ["0", "10000", "1.5", "diez"])
      expect(erroresDeReceta([linea({ ...base, cantidad: c })])[0].mensaje).toMatch(/cantidad/);
  });

  it("con artículo no se envían nombre ni presentación: los copia la base", () => {
    const [l] = lineasParaEnviar([
      linea({ articuloId: 5, medicamento: "Acetaminofén", presentacion: "500 mg", indicaciones: " 1 cada 8 h ", cantidad: "12" }),
    ]);
    expect(l).toEqual({ articuloId: 5, medicamento: null, presentacion: null, indicaciones: "1 cada 8 h", duracion: null, cantidad: 12 });
  });
});

describe("adjuntos", () => {
  const archivo = (name, size) => ({ name, size });

  it("PDF, JPG o PNG, no vacío, hasta 10 MB", () => {
    expect(errorDeAdjunto(archivo("lab.pdf", 1000))).toBeNull();
    expect(errorDeAdjunto(archivo("foto.JPEG", 1000))).toBeNull();
    expect(errorDeAdjunto(archivo("rx.png", 10 * 1024 * 1024))).toBeNull();
    expect(errorDeAdjunto(archivo("rx.png", 10 * 1024 * 1024 + 1))).toBe("El archivo no puede pesar más de 10 MB.");
    expect(errorDeAdjunto(archivo("nota.docx", 1000))).toBe("El archivo debe ser PDF, JPG o PNG.");
    expect(errorDeAdjunto(archivo("vacio.pdf", 0))).toBe("El archivo está vacío.");
    expect(errorDeAdjunto(null)).toBe("Elija el archivo.");
  });

  it("el tamaño se muestra legible", () => {
    expect(tamanoLegible(800)).toBe("800 B");
    expect(tamanoLegible(2048)).toBe("2 KB");
    expect(tamanoLegible(3.5 * 1024 * 1024)).toBe("3.5 MB");
  });

  it("el tipo se imprime legible", () => {
    expect(tipoDeArchivo("application/pdf")).toBe("PDF");
    expect(tipoDeArchivo("image/jpeg")).toBe("JPG");
    expect(tipoDeArchivo("image/png")).toBe("PNG");
  });
});

describe("eliminar historial clínico", () => {
  const paciente = { nombres: "José  Ángel", apellidos: "Núñez López" };

  it("el nombre se compara como en la base: sin mayúsculas, tildes ni espacios de más", () => {
    expect(textoClave("  José   ÁNGEL Núñez ")).toBe("jose angel nunez");
    expect(confirmaNombre("jose angel nunez lopez", paciente)).toBe(true);
    expect(confirmaNombre(" JOSÉ ÁNGEL  NÚÑEZ LÓPEZ ", paciente)).toBe(true);
  });

  it("no confirma con parte del nombre, otro nombre o vacío", () => {
    expect(confirmaNombre("José Ángel", paciente)).toBe(false);
    expect(confirmaNombre("Jose Angel Nunez Lopes", paciente)).toBe(false);
    expect(confirmaNombre("", paciente)).toBe(false);
  });

  it("resume lo borrado sin los tipos en cero", () => {
    expect(resumenEliminado({ antecedentes: 1, atenciones: 2, recetas: 0, adjuntos: 3 })).toBe("1 antecedente, 2 atenciones y 3 adjuntos");
    expect(resumenEliminado({ antecedentes: 0, atenciones: 1, recetas: 0, adjuntos: 0 })).toBe("1 atención");
    expect(resumenEliminado({ antecedentes: 0, atenciones: 0, recetas: 0, adjuntos: 0 })).toBe("No había registros clínicos");
  });
});

describe("navegación e impresiones", () => {
  it("el expediente abre en la primera pantalla que el rol puede ver", () => {
    expect(primeraPantalla((c) => c === "CLI-03" || c === "CLI-05")).toBe("CLI-03");
    expect(primeraPantalla(() => false)).toBeNull();
  });

  it("las impresiones tienen su ruta fuera del layout", () => {
    expect(rutaImpresion("receta", 7)).toBe("/imprimir/receta/7");
    expect(rutaImpresion("expediente", 3, { desde: "2025-12-07", hasta: "2026-12-07" })).toBe(
      "/imprimir/expediente/3?desde=2025-12-07&hasta=2026-12-07"
    );
  });

  it("fecha y hora sin zona del navegador", () => {
    expect(fechaHora("2026-12-07T09:30:00")).toBe("07/12/2026 09:30");
  });
});

describe("historial con facturas (Fase 6B)", () => {
  it("el documento muestra total, pagos y, con varias sucursales, dónde se emitió", () => {
    const e = { tipo: "FACTURA", monto: 1234.5, detalle: "Efectivo L 1,234.50", sucursal: "Central" };
    expect(detalleDeEvento(e)).toBe("Total L 1,234.50 · Efectivo L 1,234.50");
    expect(detalleDeEvento(e, { conSucursal: true })).toBe("Total L 1,234.50 · Efectivo L 1,234.50 · Central");
    expect(detalleDeEvento({ tipo: "RECETA", monto: null, detalle: "Amoxicilina" })).toBe("Amoxicilina");
    expect(detalleDeEvento({ tipo: "ATENCION", monto: null, detalle: null })).toBeNull();
  });
});

describe("historial con insumos (Fase 7)", () => {
  it("el consumo muestra el valor al costo, los artículos con sus cantidades y la sucursal", () => {
    const e = { tipo: "CONSUMO", monto: 14, detalle: "Gasas × 4 · Jeringa × 3", sucursal: "Central" };
    expect(detalleDeEvento(e)).toBe("Valor al costo L 14.00 · Gasas × 4 · Jeringa × 3");
    expect(detalleDeEvento(e, { conSucursal: true })).toBe("Valor al costo L 14.00 · Gasas × 4 · Jeringa × 3 · Central");
    expect(TIPOS_HISTORIAL.CONSUMO.texto).toBe("Insumos");
  });
});
