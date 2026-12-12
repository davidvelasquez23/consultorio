import { api } from "./api.js";

const consulta = (params) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : "";
};

// ---------- Menú (cualquier usuario) ----------
export const obtenerMenu = () => api("/api/seg/menu");

// ---------- SEG-02 Usuarios ----------
export const listarUsuarios = (filtros) => api(`/api/seg/usuarios${consulta(filtros)}`);
export const rolesAsignables = () => api("/api/seg/usuarios/roles-asignables");
export const medicosLigables = () => api("/api/seg/usuarios/medicos-ligables");
// Sucursales activas: SEG-02 muestra las casillas solo si hay más de una.
export const sucursalesAsignables = () => api("/api/seg/usuarios/sucursales-asignables");
export const crearUsuario = (datos) => api("/api/seg/usuarios", { method: "POST", body: datos });
export const editarUsuario = (id, datos) => api(`/api/seg/usuarios/${id}`, { method: "PUT", body: datos });
export const cambiarEstadoUsuario = (id, activo) =>
  api(`/api/seg/usuarios/${id}/estado`, { method: "PUT", body: { activo } });
export const resetearContrasena = (id) => api(`/api/seg/usuarios/${id}/resetear-contrasena`, { method: "POST" });

// ---------- SEG-03 Roles ----------
// activo: "true" | "false" | "" (todos). Sin argumento, todos.
export const listarRoles = (activo = "") => api(`/api/seg/roles${activo ? `?activo=${activo}` : ""}`);
export const crearRol = (datos) => api("/api/seg/roles", { method: "POST", body: datos });
export const editarRol = (id, datos) => api(`/api/seg/roles/${id}`, { method: "PUT", body: datos });
export const cambiarEstadoRol = (id, activo) => api(`/api/seg/roles/${id}/estado`, { method: "PUT", body: { activo } });

// ---------- SEG-04 Permisos ----------
export const obtenerMatriz = () => api("/api/seg/permisos");
export const obtenerPermisosRol = (rolId) => api(`/api/seg/permisos/${rolId}`);
export const guardarPermisos = (rolId, permisos) =>
  api(`/api/seg/permisos/${rolId}`, { method: "PUT", body: { permisos } });

// ---------- SEG-05 Cambio de contraseña ----------
export const cambiarContrasena = (contrasenaActual, contrasenaNueva) =>
  api("/api/auth/cambiar-contrasena", { method: "POST", body: { contrasenaActual, contrasenaNueva } });

// ---------- SEG-06 Bitácora ----------
export const listarBitacora = (filtros) => api(`/api/seg/bitacora${consulta(filtros)}`);
export const filtrosBitacora = () => api("/api/seg/bitacora/filtros");
