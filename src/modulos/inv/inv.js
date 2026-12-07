// Inventario (Fase 5A): funciones puras (se prueban en inv.test.js).

export const PANTALLAS = ["INV-01", "INV-03", "INV-04", "INV-05"];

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
