import { api } from "./api.js";

export const login = (nombreUsuario, contrasena) =>
  api("/api/auth/login", { method: "POST", body: { nombreUsuario, contrasena }, anonimo: true });

export const obtenerUsuarioActual = () => api("/api/auth/yo");
