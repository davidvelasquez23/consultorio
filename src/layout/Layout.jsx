import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { useConsultorio } from "../consultorio.js";
import { puede as puedeEnMenu, redireccionObligatoria, RUTA_CAMBIO_CONTRASENA } from "../seguridad/permisos.js";
import { SesionContext } from "../seguridad/sesion.js";
import { obtenerUsuarioActual } from "../services/auth.js";
import { obtenerMenu } from "../services/seg.js";
import { actualizarUsuario, cerrarSesion, guardarSesion, obtenerSesion } from "../services/sesion.js";
import "./Layout.css";

// Menú lateral: módulos y pantallas que el rol puede ver (GET /api/seg/menu).
export default function Layout() {
  const consultorio = useConsultorio();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [usuario, setUsuario] = useState(() => obtenerSesion()?.usuario ?? null);
  const [menu, setMenu] = useState(null);
  const [errorMenu, setErrorMenu] = useState(null);

  const cargarMenu = useCallback(() => {
    return obtenerMenu()
      .then((m) => {
        setMenu(m);
        setErrorMenu(null);
      })
      .catch((e) => {
        if (e.status !== 401) {
          setMenu([]);
          setErrorMenu(e.message);
        }
      });
  }, []);

  useEffect(() => {
    obtenerUsuarioActual()
      .then((u) => {
        actualizarUsuario(u);
        setUsuario(u);
      })
      .catch(() => {}); // 401 lo maneja api(): vuelve al login
    cargarMenu();
  }, [cargarMenu]);

  // Tras cambiar la contraseña: token nuevo, usuario sin la marca y menú del rol.
  const alCambiarSesion = useCallback(
    (sesion) => {
      guardarSesion(sesion);
      setUsuario(sesion.usuario);
      cargarMenu();
    },
    [cargarMenu]
  );

  const contexto = useMemo(
    () => ({ usuario, menu, puede: (p, a) => puedeEnMenu(menu, p, a), alCambiarSesion }),
    [usuario, menu, alCambiarSesion]
  );

  const redireccion = redireccionObligatoria(usuario, pathname);
  if (redireccion) return <Navigate to={redireccion} replace />;

  function salir() {
    cerrarSesion();
    navigate("/login", { replace: true });
  }

  const debeCambiar = usuario?.debeCambiarContrasena;

  return (
    <SesionContext.Provider value={contexto}>
      <div className="layout">
        <aside className="layout-menu">
          <div className="layout-marca">
            {consultorio.logo && <img src={consultorio.logo} alt="" />}
            <span>{consultorio.nombre}</span>
          </div>
          <nav>
            {!debeCambiar && (
              <>
                <NavLink to="/" end className="layout-enlace">
                  Inicio
                </NavLink>
                {(menu ?? []).map((m) => (
                  <div key={m.codigo} className="layout-modulo">
                    <div className="layout-modulo-nombre">{m.nombre}</div>
                    {m.pantallas.map((p) => (
                      <NavLink key={p.codigo} to={p.ruta} className="layout-enlace">
                        {p.nombre}
                      </NavLink>
                    ))}
                  </div>
                ))}
                {errorMenu && <div className="layout-error-menu">{errorMenu}</div>}
              </>
            )}
          </nav>
          <div className="layout-usuario">
            <div className="layout-usuario-nombre">{usuario?.nombreCompleto}</div>
            <div className="layout-usuario-rol">{usuario?.rol}</div>
            <NavLink to={RUTA_CAMBIO_CONTRASENA} className="layout-enlace layout-enlace-chico">
              Cambiar contraseña
            </NavLink>
            <button type="button" className="boton layout-salir" onClick={salir}>
              Cerrar sesión
            </button>
          </div>
        </aside>
        <div className="layout-contenido">
          <Outlet />
        </div>
      </div>
    </SesionContext.Provider>
  );
}
