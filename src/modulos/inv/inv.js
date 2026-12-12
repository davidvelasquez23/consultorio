// Inventario (fases 5A y 5B): funciones puras (se prueban en inv.test.js).

import { avisoMesCerrado, mesCerrado } from "../cfg/cierre.js";

export const PANTALLAS = ["INV-01", "INV-02", "INV-03", "INV-04", "INV-05"];

// Estados de la existencia en la sucursal (los calcula la base).
export const ESTADOS_EXISTENCIA = {
  NORMAL: { texto: "Normal", tipo: "exito" },
  BAJO_MINIMO: { texto: "Bajo mínimo", tipo: "aviso" },
  AGOTADO: { texto: "Agotado", tipo: "error" },
};

export const INVENTARIO_INICIAL = "INVENTARIO_INICIAL";

// Movimientos del kárdex.
export const TIPOS_MOVIMIENTO = {
  COMPRA: "Compra",
  ANULA_COMPRA: "Anulación de compra",
  VENTA: "Venta",
  CONSUMO: "Consumo",
  AJUSTE: "Ajuste",
  DEV_ANULACION: "Devolución por anulación",
};

const NUMERO = new Intl.NumberFormat("en-US");
const COSTO = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const DINERO = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const cantidad = (n) => NUMERO.format(Number(n ?? 0));
// +5 / −3 (con el signo menos tipográfico), para las líneas de ajuste.
export const cantidadConSigno = (n) => (n > 0 ? `+${cantidad(n)}` : n < 0 ? `−${cantidad(-n)}` : "0");
export const costo = (n) => `L ${COSTO.format(Number(n ?? 0))}`;
export const valor = (n) => (n < 0 ? `−L ${DINERO.format(-n)}` : `L ${DINERO.format(Number(n ?? 0))}`);

export const numeroAjuste = (n) => `N.º ${String(n).padStart(6, "0")}`;

// "2026-12-07T10:15:00" → "07/12/2026 10:15" (hora de Honduras, sin convertir de zona).
export function fechaHora(iso) {
  if (!iso) return "";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a} ${iso.slice(11, 16)}`;
}

// ---------- Líneas del ajuste ----------

let siguienteClave = 0;
export const lineaDeArticulo = (a) => ({
  clave: ++siguienteClave,
  articuloId: a.articuloId,
  nombre: a.nombre,
  codigo: a.codigo ?? null,
  presentacion: a.presentacion ?? null,
  existencia: a.existencia,
  costoPromedio: a.costoPromedio,
  cantidad: "",
});

// El texto de la cantidad: entero con signo opcional (el menos resta).
export function aCantidad(texto) {
  const t = String(texto ?? "").trim().replace("−", "-");
  return /^[+-]?\d{1,7}$/.test(t) ? Number(t) : null;
}

export const limpiarCantidad = (texto) => String(texto ?? "").replace(/[^\d+\-−]/g, "").slice(0, 8);

export const existenciaResultante = (linea) => {
  const n = aCantidad(linea.cantidad);
  return n === null ? null : linea.existencia + n;
};

// Errores por línea y generales, con el mismo criterio que la base (que vuelve a validar todo).
export function erroresDeAjuste(motivo, lineas) {
  const errores = [];
  if (!motivo) errores.push({ indice: null, mensaje: "Elija el motivo del ajuste." });
  if (lineas.length === 0) errores.push({ indice: null, mensaje: "Agregue al menos un artículo." });
  lineas.forEach((l, i) => {
    const n = aCantidad(l.cantidad);
    if (n === null || n === 0 || Math.abs(n) > 999999)
      errores.push({ indice: i, mensaje: "La cantidad es un entero distinto de 0 (negativo resta), hasta 999999." });
    else if (motivo === INVENTARIO_INICIAL && n < 0)
      errores.push({ indice: i, mensaje: "El inventario inicial solo suma." });
    else if (n < 0 && l.existencia + n < 0)
      errores.push({ indice: i, mensaje: `Solo hay ${cantidad(l.existencia)}: no puede quedar en negativo.` });
  });
  return errores;
}

export const lineasParaEnviar = (lineas) =>
  lineas.map((l) => ({ articuloId: l.articuloId, cantidad: aCantidad(l.cantidad) }));

export const valorDeLineas = (lineas) =>
  lineas.reduce((t, l) => t + (aCantidad(l.cantidad) ?? 0) * Number(l.costoPromedio ?? 0), 0);

// ---------- Impresiones ----------

// Ruta de una impresión de inventario (pestaña nueva, fuera del layout).
export const rutaImpresion = (tipo, id, consulta) =>
  `/imprimir/inv/${tipo}/${id}${consulta ? `?${new URLSearchParams(consulta)}` : ""}`;

// Sin noopener: el navegador copia la sesión (sessionStorage) a la pestaña nueva.
export function abrirImpresion(tipo, id, consulta) {
  window.open(rutaImpresion(tipo, id, consulta), "_blank");
}

// ---------- Compras (Fase 5B) ----------

export const ESTADOS_COMPRA = {
  VIGENTE: { texto: "Vigente", tipo: "exito" },
  ANULADA: { texto: "Anulada", tipo: "neutra" },
};

export const MAX_LINEAS_COMPRA = 500;

// "2026-12-06" → "06/12/2026" (fecha sin hora: la de la factura del proveedor).
export function fecha(iso) {
  if (!iso) return "";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

// Cantidad comprada: entero de 1 a 999999.
export function aCantidadCompra(texto) {
  const t = String(texto ?? "").trim();
  return /^\d{1,6}$/.test(t) && Number(t) >= 1 ? Number(t) : null;
}

export const limpiarCantidadCompra = (texto) => String(texto ?? "").replace(/\D/g, "").slice(0, 6);

// Total pagado por la línea (ISV incluido): 0 o más, hasta 2 decimales y hasta 99999999.99. Acepta comas de miles.
export function aMonto(texto) {
  const t = String(texto ?? "").trim().replace(/,/g, "");
  return /^\d{1,8}(\.\d{1,2})?$/.test(t) ? Number(t) : null;
}

export const limpiarMonto = (texto) => String(texto ?? "").replace(/[^\d.,]/g, "").slice(0, 14);

export const lineaDeCompra = (a) => ({ ...lineaDeArticulo(a), total: "" });

// Costo unitario de la línea: total / cantidad (la base lo guarda con 6 decimales).
export function costoUnitarioDeLinea(linea) {
  const n = aCantidadCompra(linea.cantidad);
  const t = aMonto(linea.total);
  return n === null || t === null ? null : t / n;
}

// Suma de los totales de las líneas, en centavos exactos.
export const totalDeCompra = (lineas) =>
  lineas.reduce((t, l) => t + Math.round((aMonto(l.total) ?? 0) * 100), 0) / 100;

// Errores del encabezado (por campo), de cada línea (por índice) y generales, con el criterio de la base
// (que vuelve a validar todo). hoy: "YYYY-MM-DD" del servidor.
// ultimoMesCerrado ("yyyy-MM" o null): una factura de un mes cerrado no se registra (la base responde 51123).
export function erroresDeCompra({ proveedorId, numeroFactura, fecha: f, hoy, ultimoMesCerrado = null }, lineas) {
  const errores = [];
  if (!proveedorId) errores.push({ campo: "proveedor", mensaje: "Elija el proveedor." });
  const factura = String(numeroFactura ?? "").trim();
  if (!factura) errores.push({ campo: "factura", mensaje: "Escriba el número de factura del proveedor." });
  else if (factura.length > 30) errores.push({ campo: "factura", mensaje: "El número de factura admite hasta 30 caracteres." });
  if (!f) errores.push({ campo: "fecha", mensaje: "Indique la fecha de la factura." });
  else if (hoy && f > hoy) errores.push({ campo: "fecha", mensaje: "La fecha de la factura no puede ser futura." });
  else if (mesCerrado(f, ultimoMesCerrado))
    errores.push({ campo: "fecha", mensaje: avisoMesCerrado(f, "no se registran compras con fecha en ese mes.") });
  if (lineas.length === 0) errores.push({ indice: null, mensaje: "Agregue al menos un artículo." });
  if (lineas.length > MAX_LINEAS_COMPRA)
    errores.push({ indice: null, mensaje: `Una compra admite hasta ${MAX_LINEAS_COMPRA} artículos.` });
  lineas.forEach((l, i) => {
    if (aCantidadCompra(l.cantidad) === null)
      errores.push({ indice: i, mensaje: "La cantidad es un entero de 1 a 999999." });
    else if (aMonto(l.total) === null)
      errores.push({ indice: i, mensaje: "El total pagado es un monto de 0 o más, con hasta 2 decimales." });
  });
  return errores;
}

export const lineasDeCompraParaEnviar = (lineas) =>
  lineas.map((l) => ({ articuloId: l.articuloId, cantidad: aCantidadCompra(l.cantidad), total: aMonto(l.total) }));
