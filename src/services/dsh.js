import { api } from "./api.js";

// DSH-01 (Fase 8B): bloques de la sucursal de la sesión; los que el rol no puede ver llegan en null.
// soloMisCitas: por omisión la API lo toma como true (solo aplica si el usuario está ligado a un médico).
export const dashboard = {
  obtener: (soloMisCitas = true) => api(`/api/dsh${soloMisCitas ? "" : "?soloMisCitas=false"}`),
};
