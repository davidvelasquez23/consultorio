// FAC-05 Caja (Fase 9B): funciones puras (se prueban en caja.test.js). La base vuelve a validar todo (dueño,
// administrador, esperado, mes y sucursal): aquí solo la vista previa y los avisos antes de enviar.
import { aMonto, dinero, redondear } from "./fac.js";

export const ESTADOS_CAJA = {
  ABIERTA: { texto: "Abierta", tipo: "exito" },
  CERRADA: { texto: "Cerrada", tipo: "neutra" },
};

export const ESTADOS_SALIDA = {
  VIGENTE: { texto: "Vigente", tipo: "exito" },
  ANULADA: { texto: "Anulada", tipo: "error" },
};

export const TIPOS_SALIDA = { SALIDA: "Salida", DEVOLUCION: "Devolución" };

export const MAX_CONCEPTO = 500;
export const MAX_NUMERO = 30;

// Filtros del historial: por omisión, el mes en curso (hoy de la API).
export const filtrosCaja = (hoy) => ({ desde: hoy ? `${hoy.slice(0, 8)}01` : "", hasta: hoy ?? "", estado: "" });

// ---------- Abrir ----------

// Fondo de apertura: 0 o más, con hasta 2 decimales (51640).
export function errorDeApertura(texto) {
  return aMonto(texto, null) === null ? "El fondo de apertura es un monto de 0 o más, con hasta 2 decimales." : null;
}

// ---------- Salidas ----------

export const salidaVacia = () => ({ monto: "", concepto: "", categoriaGastoId: "", proveedorId: "", numeroDocumento: "" });

// Errores por campo. esperado: efectivo esperado de la caja (la salida no lo deja en negativo, 51645).
export function erroresDeSalida(d, esperado) {
  const e = {};
  const m = aMonto(d.monto, null);
  if (m === null || m <= 0) e.monto = "El monto es mayor que 0, con hasta 2 decimales.";
  else if (esperado !== undefined && esperado !== null && m > Number(esperado))
    e.monto = `La salida no puede ser mayor que el efectivo esperado de la caja (${dinero(esperado)}).`;
  const concepto = String(d.concepto ?? "").trim();
  if (!concepto) e.concepto = "Escriba el concepto de la salida.";
  else if (concepto.length > MAX_CONCEPTO) e.concepto = `El concepto admite hasta ${MAX_CONCEPTO} caracteres.`;
  const numero = String(d.numeroDocumento ?? "").trim();
  if (!d.categoriaGastoId && (d.proveedorId || numero))
    e.categoriaGastoId = "Elija la categoría del gasto para indicar el proveedor o el número de documento.";
  if (numero.length > MAX_NUMERO) e.numeroDocumento = `El número de documento admite hasta ${MAX_NUMERO} caracteres.`;
  return e;
}

// Cuerpo de POST /api/fac/caja/salidas. Sin categoría no hay gasto (ni proveedor ni número).
export function salidaParaEnviar(d) {
  const conGasto = Boolean(d.categoriaGastoId);
  return {
    monto: aMonto(d.monto, null),
    concepto: String(d.concepto ?? "").trim(),
    categoriaGastoId: conGasto ? Number(d.categoriaGastoId) : null,
    proveedorId: conGasto && d.proveedorId ? Number(d.proveedorId) : null,
    numeroDocumento: (conGasto && String(d.numeroDocumento ?? "").trim()) || null,
  };
}

// ---------- Cierre ----------

// Lo contado: uno por cada forma que la base espera (efectivo siempre y cada forma con movimientos).
export const contadoInicial = (formas) => Object.fromEntries((formas ?? []).map((f) => [f.formaPagoId, ""]));

// Cada forma con su contado y su diferencia (contado − esperado); null si lo escrito no es válido.
export function diferenciasDeCierre(formas, contado) {
  return (formas ?? []).map((f) => {
    const c = aMonto(contado?.[f.formaPagoId], null);
    return { ...f, contado: c, diferencia: c === null ? null : redondear(c - Number(f.esperado)) };
  });
}

export const hayDiferencia = (filas) => filas.some((f) => f.diferencia !== null && f.diferencia !== 0);

// Errores: { formas: { [formaPagoId]: mensaje }, observacion }. Con diferencia, la observación es obligatoria.
export function erroresDeCierre(formas, contado, observacion) {
  const filas = diferenciasDeCierre(formas, contado);
  const e = { formas: {} };
  for (const f of filas) if (f.contado === null) e.formas[f.formaPagoId] = "Escriba lo contado: 0 o más, con hasta 2 decimales.";
  const obs = String(observacion ?? "").trim();
  if (obs.length > MAX_CONCEPTO) e.observacion = `La observación admite hasta ${MAX_CONCEPTO} caracteres.`;
  else if (hayDiferencia(filas) && !obs) e.observacion = "Hay diferencias: explique en la observación.";
  return e;
}

export const sinErroresDeCierre = (e) => Object.keys(e.formas).length === 0 && !e.observacion;

export const cierreParaEnviar = (formas, contado, observacion) => ({
  contado: (formas ?? []).map((f) => ({ formaPagoId: f.formaPagoId, monto: aMonto(contado[f.formaPagoId], null) })),
  observacion: String(observacion ?? "").trim() || null,
});

// ---------- Cuadre ----------

// Totales al pie del cuadre: documentos vigentes (total y efectivo), anulados y salidas vigentes.
export function totalesDelCuadre(c) {
  const docs = c?.documentos ?? [];
  const vigentes = docs.filter((d) => d.estado === "VIGENTE");
  const salidas = (c?.salidas ?? []).filter((s) => s.estado === "VIGENTE");
  const suma = (xs, campo) => redondear(xs.reduce((s, x) => s + Number(x[campo] ?? 0), 0));
  return {
    documentos: vigentes.length,
    total: suma(vigentes, "total"),
    efectivo: suma(vigentes, "efectivo"),
    anulados: docs.length - vigentes.length,
    salidas: salidas.length,
    montoSalidas: suma(salidas, "monto"),
  };
}

export const rutaCuadre = (id) => `/imprimir/fac/caja/${id}`;

export const tituloCuadre = (corteParcial) => (corteParcial ? "Corte parcial de caja" : "Cuadre de caja");

// ---------- FAC-01: la caja al facturar ----------

// Aviso de FAC-01 según la caja del usuario (opciones.cajaActual) y CAJA_OBLIGATORIA. bloquea: no se emite.
export function avisoCajaFacturacion(opciones) {
  const c = opciones?.cajaActual;
  const obligatoria = Boolean(opciones?.cajaObligatoria);
  if (c && c.enEstaSucursal) return null;
  if (c)
    return obligatoria
      ? { tipo: "error", bloquea: true, texto: `Su caja está abierta en la sucursal ${c.sucursal}: la caja es obligatoria, así que aquí no puede emitir. Cámbiese a esa sucursal o cierre la caja y abra una en esta.` }
      : { tipo: "aviso", bloquea: false, texto: `Su caja está abierta en la sucursal ${c.sucursal}: lo que emita en esta sucursal queda sin caja.` };
  return obligatoria
    ? { tipo: "error", bloquea: true, texto: "La caja es obligatoria: abra su caja en esta sucursal (Caja, FAC-05) para emitir." }
    : { tipo: "aviso", bloquea: false, texto: "No tiene una caja abierta: lo que emita queda sin caja." };
}

// ---------- FAC-04: el efectivo al anular ----------

// Qué pasará con el efectivo si este usuario anula (detalle.devolucion). null si no se cobró efectivo.
export function avisoDevolucion(dev) {
  if (!dev || dev.modo === "SIN_EFECTIVO" || !(Number(dev.efectivo) > 0)) return null;
  if (dev.impedimento) return { tipo: "error", bloquea: true, texto: dev.impedimento };
  const e = dinero(dev.efectivo);
  switch (dev.modo) {
    case "CAJA_ABIERTA":
      return { tipo: "info", bloquea: false, texto: `Se cobraron ${e} en efectivo en la caja N.º ${dev.cajaSesionId}, que sigue abierta: su efectivo esperado baja en ese monto.` };
    case "DEVOLUCION":
      return { tipo: "info", bloquea: false, texto: `Se cobraron ${e} en efectivo: se registrará una salida de devolución por ese monto en su caja (N.º ${dev.cajaSesionId}).` };
    case "SIN_CAJA":
      return { tipo: "aviso", bloquea: false, texto: `Se cobraron ${e} en efectivo y usted no tiene una caja abierta en esta sucursal: la devolución no quedará registrada en ninguna caja.` };
    default:
      return null;
  }
}

// Mensaje tras anular (resultadoCaja), igual que el de la API.
export function mensajeResultadoCaja(r) {
  if (!r) return "";
  const m = dinero(r.monto);
  switch (r.modo) {
    case "DEVOLUCION":
      return ` Se registró la devolución de ${m} en su caja.`;
    case "CAJA_ABIERTA":
      return ` El efectivo (${m}) se descontó de la caja abierta del documento.`;
    case "SIN_CAJA":
      return ` El efectivo (${m}) no se registró como salida de ninguna caja.`;
    default:
      return "";
  }
}
