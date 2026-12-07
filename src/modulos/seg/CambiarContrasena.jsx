import { Check, Dot, KeyRound } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { reglasContrasena } from "../../seguridad/permisos.js";
import { useSesion } from "../../seguridad/sesion.js";
import { cambiarContrasena } from "../../services/seg.js";

// SEG-05. Obligatorio en el primer ingreso y tras un reseteo. La API devuelve un token nuevo
// y cierra las demás sesiones del usuario.
export default function CambiarContrasena() {
  const { usuario, alCambiarSesion } = useSesion();
  const navigate = useNavigate();
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const reglas = reglasContrasena(nueva, actual);
  const coincide = nueva.length > 0 && nueva === confirmacion;
  const valida = actual.length > 0 && reglas.every((r) => r.cumple) && coincide;

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const sesion = await cambiarContrasena(actual, nueva);
      alCambiarSesion(sesion);
      navigate("/", { replace: true, state: { aviso: "Contraseña cambiada." } });
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Pagina>
      {usuario?.debeCambiarContrasena && (
        <Alerta tipo="aviso">Debe cambiar su contraseña temporal antes de continuar.</Alerta>
      )}
      <Tarjeta
        titulo="Nueva contraseña"
        subtitulo="Al cambiarla se cerrarán sus sesiones en otros equipos."
        className="tarjeta-contrasena"
      >
        <form className="formulario" onSubmit={enviar} noValidate>
          <Campo id="c-actual" etiqueta="Contraseña actual">
            <input
              id="c-actual"
              type="password"
              autoComplete="current-password"
              value={actual}
              onChange={(e) => setActual(e.target.value)}
              maxLength={200}
              autoFocus
            />
          </Campo>
          <Campo id="c-nueva" etiqueta="Contraseña nueva">
            <input
              id="c-nueva"
              type="password"
              autoComplete="new-password"
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
              maxLength={200}
              aria-describedby="c-reglas"
            />
          </Campo>
          <Campo id="c-confirmar" etiqueta="Confirmar contraseña nueva">
            <input
              id="c-confirmar"
              type="password"
              autoComplete="new-password"
              value={confirmacion}
              onChange={(e) => setConfirmacion(e.target.value)}
              maxLength={200}
            />
          </Campo>
          <ul id="c-reglas" className="lista-reglas" aria-label="Requisitos de la contraseña">
            {[...reglas, { texto: "La confirmación coincide", cumple: coincide }].map((r) => (
              <li key={r.texto} className={r.cumple ? "regla-cumple" : "regla-falta"}>
                {r.cumple ? <Check size={16} aria-hidden="true" /> : <Dot size={16} aria-hidden="true" />}
                {r.texto}
                <span className="visualmente-oculto">{r.cumple ? " (cumple)" : " (falta)"}</span>
              </li>
            ))}
          </ul>
          <MensajeError error={error} />
          <div>
            <Boton type="submit" variante="primario" icono={KeyRound} disabled={!valida || enviando}>
              {enviando ? "Guardando…" : "Cambiar contraseña"}
            </Boton>
          </div>
        </form>
      </Tarjeta>
    </Pagina>
  );
}
