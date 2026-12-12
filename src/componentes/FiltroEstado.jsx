import Campo from "./Campo.jsx";
import { OPCIONES_ESTADO } from "./estado.js";

// Selector "Activos / Inactivos / Todos" de los filtros de un listado (Fase 9D).
export default function FiltroEstado({ id, valor, alCambiar }) {
  return (
    <Campo id={id} etiqueta="Estado">
      <select id={id} value={valor} onChange={(e) => alCambiar(e.target.value)}>
        {OPCIONES_ESTADO.map((o) => (
          <option key={o.valor || "todos"} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
    </Campo>
  );
}
