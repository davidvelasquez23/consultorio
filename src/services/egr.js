import { api, descargar } from "./api.js";

// Egresos (Fase 7): EGR-01 Gastos y EGR-02 Consumo interno. Todo es de la sucursal de la sesión
// (la API la toma del token). Los comprobantes nunca son públicos: se leen por la API, con el token.

const consulta = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : "";
};

// Campos del gasto en un FormData (el monto con punto decimal, como lo lee la API).
function formularioDeGasto(datos, archivo) {
  const f = new FormData();
  f.set("categoriaGastoId", datos.categoriaGastoId);
  f.set("fecha", datos.fecha);
  f.set("monto", String(datos.monto));
  if (datos.proveedorId) f.set("proveedorId", datos.proveedorId);
  if (datos.numeroDocumento) f.set("numeroDocumento", datos.numeroDocumento);
  f.set("descripcion", datos.descripcion);
  if (archivo) f.set("archivo", archivo);
  return f;
}

export const gastos = {
  listar: (filtros) => api(`/api/egr/gastos${consulta(filtros)}`),
  obtener: (id) => api(`/api/egr/gastos/${id}`),
  opciones: () => api("/api/egr/gastos/opciones"),
  // datos: { categoriaGastoId, fecha, monto, proveedorId, numeroDocumento, descripcion }; archivo opcional.
  crear: (datos, archivo) => api("/api/egr/gastos", { method: "POST", body: formularioDeGasto(datos, archivo) }),
  editar: (id, datos) => api(`/api/egr/gastos/${id}`, { method: "PUT", body: datos }),
  anular: (id, motivo) => api(`/api/egr/gastos/${id}/anular`, { method: "POST", body: { motivo } }),
  comprobante: (id, archivo) => {
    const f = new FormData();
    f.set("archivo", archivo);
    return api(`/api/egr/gastos/${id}/comprobante`, { method: "POST", body: f });
  },
  archivo: (comprobanteId) => descargar(`/api/egr/gastos/comprobantes/${comprobanteId}/archivo`),
  // Para verlo en el navegador (queda en la bitácora como VER).
  ver: (comprobanteId) => descargar(`/api/egr/gastos/comprobantes/${comprobanteId}/ver`),
};

export const consumos = {
  listar: (filtros) => api(`/api/egr/consumos${consulta(filtros)}`),
  obtener: (id) => api(`/api/egr/consumos/${id}`),
  // { pacienteId, atencionId, observacion, lineas: [{ articuloId, cantidad }] }
  crear: (datos) => api("/api/egr/consumos", { method: "POST", body: datos }),
  anular: (id, motivo) => api(`/api/egr/consumos/${id}/anular`, { method: "POST", body: { motivo } }),
  articulos: (texto) => api(`/api/egr/consumos/articulos${consulta({ texto })}`),
  // Para registrar, solo activos; todos = true también trae inactivos (filtro del listado, Fase 9D)
  pacientes: (texto, todos = false) => api(`/api/egr/consumos/pacientes${consulta({ texto, todos: todos || undefined })}`),
  atencion: (id) => api(`/api/egr/consumos/atenciones/${id}`),
};
