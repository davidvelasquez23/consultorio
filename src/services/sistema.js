import { api } from "./api.js";

// Nombre, logo y colores del consultorio, sin token (pantalla de login).
export const obtenerConsultorioPublico = () => api("/api/sistema/consultorio-publico", { anonimo: true });

// "Hoy" de Honduras y el último mes cerrado: nunca del reloj del navegador.
export const obtenerFechaSistema = () => api("/api/sistema/fecha");
