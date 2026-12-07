import { LogIn } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import { useConsultorio } from "../../consultorio.js";
import { iniciales } from "../../layout/navegacion.js";
import { login } from "../../services/auth.js";
import { guardarSesion } from "../../services/sesion.js";
import "./Login.css";

// SEG-01. Nombre, logo y colores del consultorio vienen de la base (consultorio-publico).
export default function Login() {
  const consultorio = useConsultorio();
  const navigate = useNavigate();
  const [nombreUsuario, setNombreUsuario] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const sesion = await login(nombreUsuario.trim(), contrasena);
      guardarSesion(sesion);
      navigate("/", { replace: true });
    } catch (err) {
      // 401: mensaje genérico de la API. 423: cuenta bloqueada. 429: demasiados intentos.
      setError({ mensaje: err.message, aviso: err.status === 423 || err.status === 429 });
      setContrasena("");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login">
      <form className="login-tarjeta" onSubmit={enviar} noValidate>
        <div className="login-encabezado">
          {consultorio.logo ? (
            <img className="login-logo" src={consultorio.logo} alt="" />
          ) : (
            <span className="login-iniciales" aria-hidden="true">
              {iniciales(consultorio.nombre)}
            </span>
          )}
          <h1>{consultorio.nombre}</h1>
        </div>
        <div className="login-cuerpo">
          <Campo id="usuario" etiqueta="Usuario">
            <input
              id="usuario"
              autoComplete="username"
              autoFocus
              value={nombreUsuario}
              onChange={(e) => setNombreUsuario(e.target.value)}
              maxLength={50}
              required
            />
          </Campo>
          <Campo id="contrasena" etiqueta="Contraseña">
            <input
              id="contrasena"
              type="password"
              autoComplete="current-password"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              maxLength={200}
              required
            />
          </Campo>
          {error && <Alerta tipo={error.aviso ? "aviso" : "error"}>{error.mensaje}</Alerta>}
          <Boton
            type="submit"
            variante="primario"
            icono={LogIn}
            disabled={enviando || !nombreUsuario.trim() || !contrasena}
          >
            {enviando ? "Ingresando…" : "Ingresar"}
          </Boton>
        </div>
      </form>
    </div>
  );
}
