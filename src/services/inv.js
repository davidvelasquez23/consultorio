import { api } from "./api.js";

// Inventario (fases 5A y 5B): INV-01 a INV-05. Todo es de la sucursal de la sesión
// (la API la toma del token). Las impresiones son POST: quedan en la bitácora.

const consulta = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : "";
};

export const inventario = {
  opciones: () => api("/api/inv/opciones"),
  existencias: (filtros) => api(`/api/inv/existencias${consulta(filtros)}`),
  alertas: (filtros) => api(`/api/inv/alertas${consulta(filtros)}`),
  articulos: (texto) => api(`/api/inv/articulos${consulta({ texto })}`),
};

export const ajustes = {
  listar: (filtros) => api(`/api/inv/ajustes${consulta(filtros)}`),
  obtener: (id) => api(`/api/inv/ajustes/${id}`),
  crear: (datos) => api("/api/inv/ajustes", { method: "POST", body: datos }),
  imprimir: (id) => api(`/api/inv/ajustes/${id}/impresion`, { method: "POST" }),
};

export const kardex = {
  consultar: (filtros) => api(`/api/inv/kardex${consulta(filtros)}`),
  imprimir: (datos) => api("/api/inv/kardex/impresion", { method: "POST", body: datos }),
};

export const compras = {
  listar: (filtros) => api(`/api/inv/compras${consulta(filtros)}`),
  obtener: (id) => api(`/api/inv/compras/${id}`),
  crear: (datos) => api("/api/inv/compras", { method: "POST", body: datos }),
  anular: (id, motivo) => api(`/api/inv/compras/${id}/anular`, { method: "POST", body: { motivo } }),
  proveedores: (texto) => api(`/api/inv/compras/proveedores${consulta({ texto })}`),
};
