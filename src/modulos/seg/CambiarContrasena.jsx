import { useState } from "react";
import { useNavigate } from "react-router";
import MensajeError from "../../componentes/MensajeError.jsx";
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
    <>
      <header className="encabezado-pantalla">
        <h1>Cambiar contraseña</h1>
      </header>
      <section className="cuerpo-pantalla">
        {usuario?.debeCambiarContrasena && (
          <div className="alerta alerta-aviso aviso-tope">
            Debe cambiar su contraseña temporal antes de continuar.
          </div>
        )}
        <form className="formulario tarjeta-formulario" onSubmit={enviar} noValidate>
          <div className="campo">
            <label htmlFor="c-actual">Contraseña actual</label>
            <input
              id="c-actual"
              type="password"
              autoComplete="current-password"
              value={actual}
              onChange={(e) => setActual(e.target.value)}
              maxLength={200}
              autoFocus
            />
          </div>
          <div className="campo">
            <label htmlFor="c-nueva">Contraseña nueva</label>
            <input
              id="c-nueva"
              type="password"
              autoComplete="new-password"
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
              maxLength={200}
            />
          </div>
          <div className="campo">
            <label htmlFor="c-confirmar">Confirmar contraseña nueva</label>
            <input
              id="c-confirmar"
              type="password"
              autoComplete="new-password"
              value={confirmacion}
              onChange={(e) => setConfirmacion(e.target.value)}
              maxLength={200}
            />
          </div>
          <ul className="lista-reglas">
            {reglas.map((r) => (
              <li key={r.texto} className={r.cumple ? "regla-cumple" : "regla-falta"}>
                {r.cumple ? "✓" : "•"} {r.texto}
              </li>
            ))}
            <li className={coincide ? "regla-cumple" : "regla-falta"}>
              {coincide ? "✓" : "•"} La confirmación coincide
            </li>
          </ul>
          <MensajeError error={error} />
          <div>
            <button type="submit" className="boton boton-primario" disabled={!valida || enviando}>
              {enviando ? "Guardando…" : "Cambiar contraseña"}
            </button>
          </div>
          <p className="suave">Al cambiarla se cerrarán sus sesiones en otros equipos.</p>
        </form>
      </section>
    </>
  );
}
