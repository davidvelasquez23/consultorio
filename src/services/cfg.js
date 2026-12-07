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

// ---------- CFG-03 Tipos de documento ----------
export const listarTiposDocumento = () => api("/api/cfg/tipos-documento");
export const editarTipoDocumento = (id, datos) => api(`/api/cfg/tipos-documento/${id}`, { method: "PUT", body: datos });

// ---------- CFG-04 Parámetros ----------
export const listarParametros = () => api("/api/cfg/parametros");
export const guardarParametros = (parametros) => api("/api/cfg/parametros", { method: "PUT", body: { parametros } });
