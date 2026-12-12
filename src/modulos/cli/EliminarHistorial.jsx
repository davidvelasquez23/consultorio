import { Trash2 } from "lucide-react";
import { useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import { historial } from "../../services/cli.js";
import { confirmaNombre, nombreCompleto } from "./cli.js";

// CLI-05 · ELIMINAR: borrado real del historial clínico (excepción a "nada se borra", especificación
// §4.5). Pide motivo y el nombre completo del paciente; la base lo vuelve a comprobar. No toca los
// datos generales del paciente ni sus citas. alEliminado recibe los conteos de lo borrado.
export default function EliminarHistorial({ paciente, alCerrar, alEliminado }) {
  const [motivo, setMotivo] = useState("");
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const confirmado = confirmaNombre(nombre, paciente);

  async function enviar(e) {
    e.preventDefault();
    if (!confirmado || !motivo.trim()) return;
    setError(null);
    setEnviando(true);
    try {
      const r = await historial.eliminar({ pacienteId: paciente.pacienteId, motivo: motivo.trim(), nombreConfirmacion: nombre.trim() });
      alEliminado(r);
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo="Eliminar historial clínico" alCerrar={alCerrar}>
      <form className="formulario" onSubmit={enviar}>
        <Alerta tipo="aviso">
          Se borrarán para siempre los antecedentes, atenciones, recetas, notas aclaratorias, constancias y adjuntos (con sus{" "}
          archivos) de{" "}
          <strong>{nombreCompleto(paciente)}</strong>. No se puede deshacer. Los datos generales del paciente y sus citas se
          conservan.
        </Alerta>
        <MensajeError error={error} />
        <Campo id="eh-motivo" etiqueta="Motivo">
          <textarea id="eh-motivo" rows={3} maxLength={500} value={motivo} onChange={(e) => setMotivo(e.target.value)} required autoFocus />
        </Campo>
        <Campo
          id="eh-nombre"
          etiqueta="Escriba el nombre completo del paciente para confirmar"
          ayuda={`${nombreCompleto(paciente)} (sin importar mayúsculas ni tildes).`}
        >
          <input id="eh-nombre" value={nombre} maxLength={250} autoComplete="off" onChange={(e) => setNombre(e.target.value)} />
        </Campo>
        <footer className="modal-pie">
          <Boton onClick={alCerrar}>Volver</Boton>
          <Boton type="submit" variante="peligro" icono={Trash2} disabled={enviando || !confirmado || !motivo.trim()}>
            {enviando ? "Eliminando…" : "Eliminar historial"}
          </Boton>
        </footer>
      </form>
    </Modal>
  );
}
