import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router";
import { useConsultorio } from "../consultorio.js";
import { obtenerUsuarioActual } from "../services/auth.js";
import { actualizarUsuario, cerrarSesion, obtenerSesion } from "../services/sesion.js";
import "./Layout.css";

// Menú lateral. En la Fase 2 se construye con los permisos del rol; por ahora solo Inicio.
const MENU = [{ ruta: "/", texto: "Inicio" }];

export default function Layout() {
  const consultorio = useConsultorio();
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState(() => obtenerSesion()?.usuario ?? null);

  useEffect(() => {
    obtenerUsuarioActual()
      .then((u) => {
        actualizarUsuario(u);
        setUsuario(u);
      })
      .catch(() => {}); // 401 lo maneja api(): vuelve al login
  }, []);

  function salir() {
    cerrarSesion();
    navigate("/login", { replace: true });
  }

  return (
    <div className="layout">
      <aside className="layout-menu">
        <div className="layout-marca">
          {consultorio.logo && <img src={consultorio.logo} alt="" />}
          <span>{consultorio.nombre}</span>
        </div>
        <nav>
          {MENU.map((m) => (
            <NavLink key={m.ruta} to={m.ruta} end className="layout-enlace">
              {m.texto}
            </NavLink>
          ))}
        </nav>
        <div className="layout-usuario">
          <div className="layout-usuario-nombre">{usuario?.nombreCompleto}</div>
          <div className="layout-usuario-rol">{usuario?.rol}</div>
          <button type="button" className="boton layout-salir" onClick={salir}>
            Cerrar sesión
          </button>
        </div>
      </aside>
      <div className="layout-contenido">
        {usuario?.debeCambiarContrasena && (
          <div className="alerta alerta-aviso layout-aviso">
            Debe cambiar su contraseña temporal. El cambio de contraseña (SEG-05) estará disponible en la siguiente fase.
          </div>
        )}
        <Outlet />
      </div>
    </div>
  );
}
