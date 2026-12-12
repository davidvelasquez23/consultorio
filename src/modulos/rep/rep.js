// Reportes (fases 8A y 8B): funciones puras (se prueban en rep.test.js). La API y la base vuelven a validar todo.
import { ORIGENES } from "../egr/egr.js";
import { fecha, TIPOS_MOVIMIENTO } from "../inv/inv.js";

export { cantidad, costo, fecha, fechaHora, TIPOS_MOVIMIENTO, valor } from "../inv/inv.js";

export const PANTALLAS = ["REP-01", "REP-02", "REP-03", "REP-04", "REP-05", "REP-06", "REP-07", "REP-08", "REP-09", "REP-10"];

export const TITULOS = {
  "REP-01": "Ingresos",
  "REP-02": "Egresos",
  "REP-03": "Utilidad (flujo de efectivo)",
  "REP-04": "Reporte para el contador",
  "REP-05": "Recibos internos",
  "REP-06": "Historial financiero",
  "REP-07": "Existencias valorizadas",
  "REP-08": "Movimientos de inventario",
  "REP-09": "Consumo interno",
  "REP-10": "Artículos más vendidos y consumidos",
};

export const AGRUPAR_INGRESOS = {
  DIA: "Por día",
  TIPO: "Por tipo de documento",
  FORMA_PAGO: "Por forma de pago",
  MEDICO: "Por médico",
  SERVICIO: "Por servicio o artículo",
};

export const AGRUPAR_EGRESOS = {
  FECHA: "Por fecha",
  CATEGORIA: "Por categoría",
  PROVEEDOR: "Por proveedor",
  ORIGEN: "Por origen",
};

export const AGRUPAR_CONSUMO = {
  ARTICULO: "Por artículo",
  PACIENTE: "Por paciente",
};

// REP-10: tamaños del ranking (la base acepta solo estos: 51810).
export const TOPS = [10, 20, 50];
export const TOP_POR_DEFECTO = 20;

export const TIPOS_DOCUMENTO = { FACTURA: "Facturas", RECIBO: "Recibos internos" };

export const ESTADOS = {
  VIGENTE: { texto: "Vigente", tipo: "exito" },
  ANULADO: { texto: "Anulado", tipo: "neutra" },
};

// Nombre legible del origen de un egreso (la API manda el código).
export const nombreOrigen = (codigo) => ORIGENES[codigo]?.texto ?? codigo;
export { ORIGENES };

// Etiqueta de un grupo de REP-02: los orígenes llegan como código.
export const etiquetaGrupoEgreso = (agrupar, g) => (agrupar === "ORIGEN" ? nombreOrigen(g.clave) : g.etiqueta);

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre",
  "noviembre", "diciembre"];

// (2026, 12) → "diciembre de 2026"
export const nombreMes = (anio, mes) => `${MESES[mes - 1]} de ${anio}`;
// (2026, 12) → "Dic. 2026" (columnas de REP-03)
export const mesCorto = (anio, mes) => `${MESES[mes - 1].slice(0, 3).replace(/^./, (c) => c.toUpperCase())}. ${anio}`;
export const NOMBRES_MES = MESES.map((m, i) => ({ mes: i + 1, nombre: m.replace(/^./, (c) => c.toUpperCase()) }));

// "2026-12-08" → { desde: "2026-12-01", hasta: "2026-12-08" } (el mes en curso hasta hoy)
export const rangoDelMes = (hoy) => ({ desde: `${hoy.slice(0, 7)}-01`, hasta: hoy });
// "2026-12-08" → { anio: 2026, mes: 12 }
export const mesDe = (hoy) => ({ anio: Number(hoy.slice(0, 4)), mes: Number(hoy.slice(5, 7)) });
// "2026-12" → "2026-12-01" (el campo type="month" de REP-03)
export const inicioDeMes = (mesIso) => (mesIso ? `${mesIso}-01` : "");

// Desde y hasta presentes y en orden (la base lo vuelve a validar: 51803).
export function errorDeRango(desde, hasta) {
  if (!desde || !hasta) return "Indique las dos fechas.";
  if (hasta < desde) return "La fecha inicial no puede ser posterior a la final.";
  return null;
}

// REP-03: rango de meses en orden y de 60 meses como máximo (51807).
export function errorDeMeses(desde, hasta) {
  if (!desde || !hasta) return "Indique los dos meses.";
  const n = (Number(hasta.slice(0, 4)) - Number(desde.slice(0, 4))) * 12 + Number(hasta.slice(5, 7)) - Number(desde.slice(5, 7));
  if (n < 0) return "El mes inicial no puede ser posterior al final.";
  if (n >= 60) return "El rango no puede pasar de 60 meses.";
  return null;
}

// Año y mes de REP-04 y REP-05 (51808).
export const errorDePeriodo = (anio, mes) =>
  Number.isInteger(Number(anio)) && Number(anio) >= 2000 && Number(anio) <= 2999 && Number(mes) >= 1 && Number(mes) <= 12
    ? null
    : "Indique un mes válido.";

// ---------- Filtro de sucursal ----------

export const TODAS = "TODAS";

// Valor del selector → parámetros de la API: "" = la de la sesión; TODAS = todas; un id = esa sucursal.
export function parametrosDeSucursal(valor) {
  if (valor === TODAS) return { todas: true };
  if (valor === "" || valor === null || valor === undefined) return {};
  return { sucursalId: Number(valor) };
}

// Opciones del selector: las sucursales del usuario y "Todas" si las tiene todas.
export function opcionesDeSucursal(opciones) {
  if (!opciones) return [];
  const lista = opciones.sucursales.map((s) => ({ valor: String(s.sucursalId), texto: s.nombre }));
  return opciones.todas ? [...lista, { valor: TODAS, texto: "Todas las sucursales" }] : lista;
}

// ---------- Impresión ----------

// Consulta de la impresión: sin vacíos ni falsos (igual que la de la API).
export function consulta(params = {}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "" && v !== false) q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : "";
}

export const rutaImpresion = (codigo, params) => `/imprimir/rep/${codigo}${consulta(params)}`;

// Sin noopener: el navegador copia la sesión (sessionStorage) a la pestaña nueva.
export function abrirImpresion(codigo, params) {
  window.open(rutaImpresion(codigo, params), "_blank");
}

// Parámetros de la URL de impresión → los de la API (los nombres de categoría y proveedor solo se muestran).
const SOLO_PARA_MOSTRAR = new Set(["categoria", "proveedor", "articulo"]);
export function parametrosDeImpresion(busqueda) {
  const p = {};
  for (const [k, v] of new URLSearchParams(busqueda)) if (!SOLO_PARA_MOSTRAR.has(k)) p[k] = v;
  return p;
}

const periodo = (r) => (r.desde === r.hasta ? fecha(r.desde) : `Del ${fecha(r.desde)} al ${fecha(r.hasta)}`);

// Filtros aplicados de cada reporte, para el encabezado de la impresión: [[etiqueta, valor], ...].
export function filtrosAplicados(codigo, r, extra = {}) {
  const f = [["Sucursal", r.sucursal?.nombre ?? "Todas las sucursales"]];
  switch (codigo) {
    case "REP-01":
      f.push(["Período", periodo(r)], ["Documentos", r.tipo ? TIPOS_DOCUMENTO[r.tipo] : "Facturas y recibos"],
        ["Agrupado", AGRUPAR_INGRESOS[r.agrupar] ?? r.agrupar]);
      break;
    case "REP-02":
      f.push(["Período", periodo(r)], ["Origen", r.origen ? nombreOrigen(r.origen) : "Todos"]);
      if (extra.categoria) f.push(["Categoría", extra.categoria]);
      if (extra.proveedor) f.push(["Proveedor", extra.proveedor]);
      f.push(["Agrupado", AGRUPAR_EGRESOS[r.agrupar] ?? r.agrupar]);
      break;
    case "REP-03": {
      const [a1, m1] = r.desde.split("-").map(Number);
      const [a2, m2] = r.hasta.split("-").map(Number);
      f.push(["Meses", a1 === a2 && m1 === m2 ? nombreMes(a1, m1) : `De ${nombreMes(a1, m1)} a ${nombreMes(a2, m2)}`]);
      break;
    }
    case "REP-04":
    case "REP-05":
      f.push(["Mes", nombreMes(r.anio, r.mes)]);
      break;
    case "REP-06":
      f.push(["Paciente", r.paciente.nombre], ["Período", periodo(r)]);
      break;
    case "REP-07":
      f.push(["Existencia", "Actual, sin los artículos en cero"]);
      f.push(["Categoría", r.categoria?.nombre ?? "Todas"]);
      if (r.texto) f.push(["Texto", r.texto]);
      break;
    case "REP-08":
      f.push(["Período", periodo(r)], ["Tipo", r.tipo ? TIPOS_MOVIMIENTO[r.tipo] ?? r.tipo : "Todos"],
        ["Artículo", r.articulo ? nombreArticulo(r.articulo) : "Todos"]);
      break;
    case "REP-09":
      f.push(["Período", periodo(r)], ["Agrupado", AGRUPAR_CONSUMO[r.agrupar] ?? r.agrupar]);
      break;
    case "REP-10":
      f.push(["Período", periodo(r)], ["Ranking", `Los ${r.top} primeros`]);
      break;
    default:
      break;
  }
  return f;
}

// ---------- REP-04 y REP-05 ----------

export const nombreExcel = (anio, mes) => `REP-04_${anio}-${String(mes).padStart(2, "0")}.xlsx`;

// "Del 4 al 6 (3 números)" o "El 4 (1 número)"
export function textoSalto(s) {
  const n = `${s.cantidad} ${s.cantidad === 1 ? "número" : "números"}`;
  return s.desde === s.hasta ? `${s.desde} (${n})` : `${s.desde} a ${s.hasta} (${n})`;
}

// Un salto de recibos que coincide con un cambio del correlativo en CFG-03.
export function textoCambio(c) {
  if (!c) return "";
  return `Coincide con el cambio de correlativo del ${fecha(c.fecha)}${c.usuario ? ` (${c.usuario})` : ""}: de ${c.valorAnterior} a ${c.valorNuevo}.`;
}

// ---------- REP-07 a REP-10 ----------

// "AMOX500 · Amoxicilina 500 mg · Cápsula"
export const nombreArticulo = (a) => [a.codigo, a.nombre, a.presentacion].filter(Boolean).join(" · ");

// Clase de una cantidad en el resultado: las negativas en rojo.
export const claseCantidad = (n) => (n < 0 ? "numero rep-negativo" : "numero");
