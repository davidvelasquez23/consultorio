import { api } from "./api.js";

// Con varias sucursales y sin sucursalId, la API responde { requiereSucursal: true, sucursales } sin token.
export const login = (nombreUsuario, contrasena, sucursalId = null) =>
  api("/api/auth/login", { method: "POST", body: { nombreUsuario, contrasena, sucursalId }, anonimo: true });

// Cambia la sucursal de la sesión: token nuevo, sin cerrar la sesión.
export const cambiarSucursal = (sucursalId) => api("/api/auth/sucursal", { method: "POST", body: { sucursalId } });

export const obtenerUsuarioActual = () => api("/api/auth/yo");
