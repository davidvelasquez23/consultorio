import { LogIn } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import { useConsultorio } from "../../consultorio.js";
import { iniciales } from "../../layout/navegacion.js";
import { sucursalPreseleccionada } from "../../seguridad/sucursales.js";
import { login } from "../../services/auth.js";
import { guardarSesion } from "../../services/sesion.js";
import "./Login.css";

// SEG-01. Nombre, logo y colores del consultorio vienen de la base (consultorio-publico).
// Con varias sucursales, la API pide elegir una (la última usada viene preseleccionada) y se vuelve a
// enviar el login con ella. Con una sola, entra directo y no se ve nada de sucursales.
export default function Login() {
  const consultorio = useConsultorio();
  const navigate = useNavigate();
  const [nombreUsuario, setNombreUsuario] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [sucursales, setSucursales] = useState(null); // null: aún no pidió elegir
  const [sucursalId, setSucursalId] = useState("");

  // Otro usuario u otra contraseña: se vuelve a preguntar si hace falta elegir
  function reiniciarSucursal() {
    setSucursales(null);
    setSucursalId("");
  }

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const sesion = await login(nombreUsuario.trim(), contrasena, sucursales ? Number(sucursalId) : null);
      if (sesion.requiereSucursal) {
        setSucursales(sesion.sucursales);
        setSucursalId(String(sucursalPreseleccionada(sesion.sucursales) ?? ""));
        return;
      }
      guardarSesion(sesion);
      navigate("/", { replace: true });
    } catch (err) {
      // 401: mensaje genérico de la API. 423: cuenta bloqueada. 429: demasiados intentos.
      setError({ mensaje: err.message, aviso: err.status === 423 || err.status === 429 });
      setContrasena("");
      reiniciarSucursal();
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
              onChange={(e) => {
                setNombreUsuario(e.target.value);
                reiniciarSucursal();
              }}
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
              onChange={(e) => {
                setContrasena(e.target.value);
                reiniciarSucursal();
              }}
              maxLength={200}
              required
            />
          </Campo>
          {sucursales && (
            <Campo id="sucursal" etiqueta="Sucursal" ayuda="¿En qué sucursal va a trabajar?">
              <select id="sucursal" value={sucursalId} onChange={(e) => setSucursalId(e.target.value)} autoFocus>
                {sucursales.map((s) => (
                  <option key={s.sucursalId} value={s.sucursalId}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </Campo>
          )}
          {error && <Alerta tipo={error.aviso ? "aviso" : "error"}>{error.mensaje}</Alerta>}
          <Boton
            type="submit"
            variante="primario"
            icono={LogIn}
            disabled={enviando || !nombreUsuario.trim() || !contrasena || (sucursales && !sucursalId)}
          >
            {enviando ? "Ingresando…" : "Ingresar"}
          </Boton>
        </div>
      </form>
    </div>
  );
}
