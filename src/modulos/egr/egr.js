// Egresos (Fase 7): funciones puras (se prueban en egr.test.js). La base vuelve a validar todo.
import { avisoMesCerrado, mesCerrado } from "../cfg/cierre.js";
import { aMonto, lineaDeArticulo } from "../inv/inv.js";

export { cantidad, costo, fecha, fechaHora, limpiarMonto, valor } from "../inv/inv.js";
export { errorDeAdjunto as errorDeComprobante, tamanoLegible, tipoDeArchivo } from "../cli/cli.js";

export const PANTALLAS = ["EGR-01", "EGR-02"];

// Orígenes de los egresos de EGR-01: solo los manuales se crean, editan y anulan ahí.
export const ORIGENES = {
  MANUAL: { texto: "Manual", tipo: "info" },
  COMPRA: { texto: "Compra", tipo: "neutra" },
  DOCUMENTO: { texto: "No cobrado", tipo: "neutra" },
  CONSUMO: { texto: "Consumo interno", tipo: "neutra" },
};

export const ESTADOS = {
  VIGENTE: { texto: "Vigente", tipo: "exito" },
  ANULADO: { texto: "Anulado", tipo: "neutra" },
};

export const MAX_DESCRIPCION = 500;
export const MAX_NUMERO_DOCUMENTO = 30;
export const MAX_OBSERVACION = 500;
export const MAX_LINEAS_CONSUMO = 100;
export const MAX_CANTIDAD_CONSUMO = 9999;

// "Consumo N.º 15" (el id del consumo: no es un documento fiscal y puede tener huecos).
export const numeroConsumo = (id) => `Consumo N.º ${id}`;

// "2026-12-07" → "2026-12" (mes de una fecha ISO).
const mes = (iso) => String(iso ?? "").slice(0, 7);

// ---------- EGR-01 · Gasto manual ----------

// Monto del gasto: mayor que 0, hasta 2 decimales y hasta 99999999.99 (acepta comas de miles).
export function aMontoGasto(texto) {
  const n = aMonto(texto);
  return n !== null && n > 0 ? n : null;
}

// Las categorías que se pueden elegir en el formulario: activas y que no son de sistema (Compras, Consumo de
// insumos…, que solo sirven para filtrar). Al editar se conserva la del gasto aunque ya no esté activa.
export const categoriasElegibles = (categorias, actualId = null) =>
  (categorias ?? []).filter((c) => (c.activo && !c.esSistema) || c.categoriaGastoId === actualId);

// Gasto vacío o el de un gasto existente, para el formulario.
export const datosDeGasto = (gasto, hoy) =>
  gasto
    ? {
        categoriaGastoId: String(gasto.categoriaGastoId),
        fecha: gasto.fecha,
        monto: String(gasto.monto),
        proveedorId: gasto.proveedorId ? String(gasto.proveedorId) : "",
        numeroDocumento: gasto.numeroDocumento ?? "",
        descripcion: gasto.descripcion,
      }
    : { categoriaGastoId: "", fecha: hoy ?? "", monto: "", proveedorId: "", numeroDocumento: "", descripcion: "" };

// Gasto manual creado por una salida de caja (FAC-05, Fase 9B): la API lo marca en la referencia de su origen.
// Su fecha y su monto no cambian, y se anula anulando la salida en la caja.
export const esDeCaja = (gasto) => gasto?.origen === "MANUAL" && /^Salida de caja/.test(gasto?.origenReferencia ?? "");

// Qué se puede cambiar de un gasto manual vigente: la descripción y el comprobante siempre; categoría,
// proveedor y número con el mes abierto; fecha y monto solo en el mes en curso (lo calcula la API).
export function edicionDeGasto(gasto) {
  if (!gasto || gasto.origen !== "MANUAL" || gasto.estado !== "VIGENTE")
    return { datos: false, fechaMonto: false, descripcion: false, comprobante: false };
  return { datos: !gasto.mesCerrado, fechaMonto: Boolean(gasto.editableFechaMonto), descripcion: true, comprobante: true };
}

// Errores por campo, con el criterio de la base. hoy: "YYYY-MM-DD" del servidor. Al editar, edicion dice qué
// se puede cambiar (si la fecha y el monto no, no se revisan contra el mes en curso).
// ultimoMesCerrado ("yyyy-MM" o null): un gasto de un mes cerrado no se registra (la base responde 51123).
export function erroresDeGasto(d, hoy, edicion = null, ultimoMesCerrado = null) {
  const errores = {};
  if (!d.categoriaGastoId) errores.categoria = "Elija la categoría del gasto.";
  if (!edicion || edicion.fechaMonto) {
    if (!d.fecha) errores.fecha = "Indique la fecha del gasto.";
    else if (hoy && d.fecha > hoy) errores.fecha = "La fecha del gasto no puede ser futura.";
    else if (mesCerrado(d.fecha, ultimoMesCerrado))
      errores.fecha = avisoMesCerrado(d.fecha, "no se registran gastos con fecha en ese mes.");
    else if (edicion && hoy && mes(d.fecha) !== mes(hoy)) errores.fecha = "Al editar, la fecha debe ser del mes en curso.";
    if (aMontoGasto(d.monto) === null) errores.monto = "El monto debe ser mayor que 0, con hasta 2 decimales.";
  }
  const numero = String(d.numeroDocumento ?? "").trim();
  if (numero.length > MAX_NUMERO_DOCUMENTO) errores.numero = `El número admite hasta ${MAX_NUMERO_DOCUMENTO} caracteres.`;
  else if (numero && !d.proveedorId) errores.numero = "Para registrar el número de documento, elija el proveedor.";
  const descripcion = String(d.descripcion ?? "").trim();
  if (!descripcion) errores.descripcion = "Escriba la descripción del gasto.";
  else if (descripcion.length > MAX_DESCRIPCION) errores.descripcion = `La descripción admite hasta ${MAX_DESCRIPCION} caracteres.`;
  return errores;
}

// Lo que se envía a la API (crear o editar).
export const gastoParaEnviar = (d) => ({
  categoriaGastoId: Number(d.categoriaGastoId),
  fecha: d.fecha,
  monto: aMontoGasto(d.monto),
  proveedorId: d.proveedorId ? Number(d.proveedorId) : null,
  numeroDocumento: String(d.numeroDocumento ?? "").trim() || null,
  descripcion: String(d.descripcion ?? "").trim(),
});

// ---------- EGR-02 · Consumo interno ----------

export const lineaDeConsumo = (a) => lineaDeArticulo(a);

// Cantidad consumida: entero de 1 a 9999.
export function aCantidadConsumo(texto) {
  const t = String(texto ?? "").trim();
  return /^\d{1,4}$/.test(t) && Number(t) >= 1 ? Number(t) : null;
}

export const limpiarCantidadConsumo = (texto) => String(texto ?? "").replace(/\D/g, "").slice(0, 4);

// Errores de cada línea (por índice) y generales. Sin existencia suficiente se rechaza (como en la base).
export function erroresDeConsumo(lineas, observacion = "") {
  const errores = [];
  if (lineas.length === 0) errores.push({ indice: null, mensaje: "Agregue al menos un artículo." });
  if (lineas.length > MAX_LINEAS_CONSUMO)
    errores.push({ indice: null, mensaje: `Un consumo admite hasta ${MAX_LINEAS_CONSUMO} artículos.` });
  if (String(observacion ?? "").trim().length > MAX_OBSERVACION)
    errores.push({ indice: null, mensaje: `La observación admite hasta ${MAX_OBSERVACION} caracteres.` });
  lineas.forEach((l, i) => {
    const n = aCantidadConsumo(l.cantidad);
    if (n === null) errores.push({ indice: i, mensaje: `La cantidad es un entero de 1 a ${MAX_CANTIDAD_CONSUMO}.` });
    else if (n > l.existencia)
      errores.push({ indice: i, mensaje: `Solo hay ${Math.max(l.existencia, 0)} en esta sucursal.` });
  });
  return errores;
}

export const lineasDeConsumoParaEnviar = (lineas) =>
  lineas.map((l) => ({ articuloId: l.articuloId, cantidad: aCantidadConsumo(l.cantidad) }));

// Valor estimado al costo promedio de cada línea (la base lo calcula con el costo del momento), redondeado por
// línea a centavos como el importe que guarda.
export const valorDeConsumo = (lineas) =>
  lineas.reduce((t, l) => t + Math.round((aCantidadConsumo(l.cantidad) ?? 0) * Number(l.costoPromedio ?? 0) * 100), 0) / 100;
