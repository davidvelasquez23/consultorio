import { api } from "./api.js";

// ---------- CFG-01 Datos del consultorio ----------
export const obtenerConsultorio = () => api("/api/cfg/consultorio");
export const editarConsultorio = (datos) => api("/api/cfg/consultorio", { method: "PUT", body: datos });
export function subirLogo(tipo, archivo) {
  const formulario = new FormData();
  formulario.append("archivo", archivo);
  return api(`/api/cfg/consultorio/logos/${tipo}`, { method: "PUT", body: formulario });
}
export const quitarLogo = (tipo) => api(`/api/cfg/consultorio/logos/${tipo}`, { method: "DELETE" });
export const guardarColores = (colorPrimario, colorSecundario) =>
  api("/api/cfg/consultorio/colores", { method: "PUT", body: { colorPrimario, colorSecundario } });
export const restaurarColores = () => api("/api/cfg/consultorio/colores/restaurar", { method: "POST" });

// ---------- CFG-02 CAI ----------
export const listarCai = () => api("/api/cfg/cai");
export const crearCai = (datos) => api("/api/cfg/cai", { method: "POST", body: datos });
export const corregirCai = (id, datos) => api(`/api/cfg/cai/${id}`, { method: "PUT", body: datos });
// Sucursal de la sesión: el CAI se registra en ella y lleva su establecimiento.
export const sucursalDelCai = () => api("/api/cfg/cai/sucursal");

// ---------- CFG-03 Tipos de documento ----------
export const listarTiposDocumento = () => api("/api/cfg/tipos-documento");
export const editarTipoDocumento = (id, datos) => api(`/api/cfg/tipos-documento/${id}`, { method: "PUT", body: datos });

// ---------- CFG-04 Parámetros ----------
export const listarParametros = () => api("/api/cfg/parametros");
export const guardarParametros = (parametros) => api("/api/cfg/parametros", { method: "PUT", body: { parametros } });

// ---------- CFG-06 Sucursales ----------
const consulta = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : "";
};

export const sucursales = {
  listar: (filtros) => api(`/api/cfg/sucursales${consulta(filtros)}`),
  crear: (datos) => api("/api/cfg/sucursales", { method: "POST", body: datos }),
  editar: (id, datos) => api(`/api/cfg/sucursales/${id}`, { method: "PUT", body: datos }),
  cambiarEstado: (id, activo) => api(`/api/cfg/sucursales/${id}/estado`, { method: "PUT", body: { activo } }),
};

// ---------- CFG-05 Cierre de mes ----------
export const cierreMes = {
  estado: () => api("/api/cfg/cierre-mes"),
  historial: () => api("/api/cfg/cierre-mes/historial"),
  foto: (id) => api(`/api/cfg/cierre-mes/historial/${id}`),
  cerrar: (anio, mes) => api("/api/cfg/cierre-mes/cerrar", { method: "POST", body: { anio, mes } }),
  reabrir: (anio, mes, motivo) => api("/api/cfg/cierre-mes/reabrir", { method: "POST", body: { anio, mes, motivo } }),
};
