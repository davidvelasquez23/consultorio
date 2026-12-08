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
