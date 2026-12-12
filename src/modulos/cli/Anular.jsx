import { Ban } from "lucide-react";
import { useState } from "react";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";

// Anulación con motivo obligatorio (recetas y adjuntos). anular(motivo) devuelve una promesa; alAnulado recibe
// lo que resolvió (por ejemplo, el documento o la caja actualizados). La reapertura de un mes (CFG-05) la usa con
// otra etiqueta, otro botón y otro ícono.
export default function Anular({
  titulo,
  descripcion,
  anular,
  alCerrar,
  alAnulado,
  etiqueta = "Motivo de la anulación",
  textoBoton = "Anular",
  icono = Ban,
}) {
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      alAnulado(await anular(motivo.trim()));
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={titulo} alCerrar={alCerrar}>
      <form className="formulario" onSubmit={enviar}>
        {descripcion && <p>{descripcion}</p>}
        <MensajeError error={error} />
        <Campo id="anular-motivo" etiqueta={etiqueta}>
          <textarea
            id="anular-motivo"
            rows={3}
            maxLength={500}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            required
            autoFocus
          />
        </Campo>
        <footer className="modal-pie">
          <Boton onClick={alCerrar}>Volver</Boton>
          <Boton type="submit" variante="peligro" icono={icono} disabled={enviando || !motivo.trim()}>
            {textoBoton}
          </Boton>
        </footer>
      </form>
    </Modal>
  );
}
