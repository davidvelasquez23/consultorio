import { createContext, useContext } from "react";

// Datos públicos del consultorio (nombre, logo y colores), cargados una vez al iniciar.
export const ConsultorioContext = createContext(null);

export function useConsultorio() {
  return useContext(ConsultorioContext) ?? { nombre: "Consultorio", logo: null };
}
