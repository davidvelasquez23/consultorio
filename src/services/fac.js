import { api } from "./api.js";

// Facturación (Fase 6A): FAC-01 y la hoja FAC-02. Todo es de la sucursal de la sesión (la API la toma
// del token). La emisión sin existencia con ADVERTIR responde 409 (SIN_STOCK): se reenvía confirmando.

const consulta = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : "";
};

export const facturacion = {
  opciones: () => api("/api/fac/opciones"),
  items: (texto) => api(`/api/fac/items${consulta({ texto })}`),
  pacientes: (texto) => api(`/api/fac/pacientes${consulta({ texto })}`),
  atencion: (id) => api(`/api/fac/atenciones/${id}`),
  emitir: (datos) => api("/api/fac/documentos", { method: "POST", body: datos }),
  hoja: (id) => api(`/api/fac/documentos/${id}/hoja`),
};

// FAC-03 y FAC-04 (Fase 6B): documentos de la sucursal de la sesión. La reimpresión (siempre COPIA, matricial
// o carta) queda en la bitácora; la anulación se valida en la base sin caché.
export const documentos = {
  listar: (filtros) => api(`/api/fac/documentos${consulta(filtros)}`),
  obtener: (id) => api(`/api/fac/documentos/${id}`),
  reimprimir: (id, formato) => api(`/api/fac/documentos/${id}/reimpresion`, { method: "POST", body: { formato } }),
  anular: (id, motivo) => api(`/api/fac/documentos/${id}/anular`, { method: "POST", body: { motivo } }),
};

// FAC-05 Caja (Fase 9B): la caja del usuario en la sucursal de la sesión. La base valida al dueño, al
// administrador, el esperado y el mes; la impresión (cuadre o corte parcial) queda en la bitácora.
export const caja = {
  opciones: () => api("/api/fac/caja/opciones"),
  actual: () => api("/api/fac/caja/actual"),
  listar: (filtros) => api(`/api/fac/caja${consulta(filtros)}`),
  obtener: (id) => api(`/api/fac/caja/${id}`),
  abrir: (montoApertura) => api("/api/fac/caja", { method: "POST", body: { montoApertura } }),
  registrarSalida: (datos) => api("/api/fac/caja/salidas", { method: "POST", body: datos }),
  anularSalida: (id, motivo) => api(`/api/fac/caja/salidas/${id}/anular`, { method: "POST", body: { motivo } }),
  cerrar: (id, datos) => api(`/api/fac/caja/${id}/cerrar`, { method: "POST", body: datos }),
  imprimir: (id) => api(`/api/fac/caja/${id}/impresion`, { method: "POST", body: {} }),
};
