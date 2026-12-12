import { api } from "./api.js";

const consulta = (params) => {
  const s = new URLSearchParams(params).toString();
  return s ? `?${s}` : "";
};

// DSH-01 (Fase 8B): bloques de la sucursal de la sesión; los que el rol no puede ver llegan en null.
// soloMisCitas: por omisión la API lo toma como true (solo aplica si el usuario está ligado a un médico).
export const dashboard = {
  obtener: (soloMisCitas = true) => api(`/api/dsh${soloMisCitas ? "" : "?soloMisCitas=false"}`),

  // Indicadores y gráficas: llevan la sucursal del filtro (sucursalId o todas; sin nada, la de la sesión).
  opciones: () => api("/api/dsh/opciones"),
  indicadores: (f) => api(`/api/dsh/indicadores${consulta(f)}`),
  // periodo: DIA, SEMANA o MES
  graficaPacientes: (f) => api(`/api/dsh/graficas/pacientes${consulta(f)}`),
  graficaIngresos: (f) => api(`/api/dsh/graficas/ingresos${consulta(f)}`),
  graficaUtilidad: (f) => api(`/api/dsh/graficas/utilidad${consulta(f)}`),
};
