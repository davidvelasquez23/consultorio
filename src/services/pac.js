import { api } from "./api.js";

const consulta = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : "";
};

// ---------- PAC-01 Pacientes ----------
// crear y editar: un posible duplicado responde 409 (confirmación DUPLICADO); se repite con
// confirmarDuplicado: true.
export const pacientes = {
  // activo: "true" | "false" | "" (todos)
  listar: (texto, activo) => api(`/api/pac/pacientes${consulta({ texto, activo })}`),
  obtener: (id) => api(`/api/pac/pacientes/${id}`),
  crear: (datos) => api("/api/pac/pacientes", { method: "POST", body: datos }),
  editar: (id, datos) => api(`/api/pac/pacientes/${id}`, { method: "PUT", body: datos }),
  // Desactivar o reactivar, con motivo (Fase 9D)
  cambiarEstado: (id, activo, motivo) => api(`/api/pac/pacientes/${id}/estado`, { method: "PUT", body: { activo, motivo } }),
};

// ---------- PAC-02 Agenda ----------
// inicio: "yyyy-MM-ddTHH:mm", hora de Honduras sin zona.
export const citas = {
  opciones: () => api("/api/pac/citas/opciones"),
  buscarPacientes: (texto) => api(`/api/pac/citas/pacientes${consulta({ texto })}`),
  listar: (filtros) => api(`/api/pac/citas${consulta(filtros)}`),
  crear: (datos) => api("/api/pac/citas", { method: "POST", body: datos }),
  reprogramar: (id, datos) => api(`/api/pac/citas/${id}`, { method: "PUT", body: datos }),
  cancelar: (id, motivo) => api(`/api/pac/citas/${id}/cancelar`, { method: "POST", body: { motivo } }),
  atender: (id) => api(`/api/pac/citas/${id}/atender`, { method: "POST" }),
};
