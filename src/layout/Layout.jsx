import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router";
import Alerta from "../componentes/Alerta.jsx";
import { puede as puedeEnMenu, redireccionObligatoria } from "../seguridad/permisos.js";
import { SesionContext } from "../seguridad/sesion.js";
import { cambiarSucursal, obtenerUsuarioActual } from "../services/auth.js";
import { obtenerMenu } from "../services/seg.js";
import { actualizarUsuario, cerrarSesion, guardarSesion, obtenerSesion } from "../services/sesion.js";
import BarraSuperior from "./BarraSuperior.jsx";
import "./Layout.css";
import MenuLateral from "./MenuLateral.jsx";
import { tituloDeRuta } from "./navegacion.js";

const CLAVE_CONTRAIDO = "consultorio.menuContraido";

// Contraído si el usuario lo dejó así; si nunca lo tocó, contraído en pantallas angostas.
function contraidoInicial() {
  const guardado = localStorage.getItem(CLAVE_CONTRAIDO);
  if (guardado !== null) return guardado === "1";
  return window.innerWidth < 1100;
}

// Estructura de la aplicación: menú lateral (módulos y pantallas que el rol puede ver, de
// GET /api/seg/menu), barra superior con el título y el usuario, y el contenido.
export default function Layout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [usuario, setUsuario] = useState(() => obtenerSesion()?.usuario ?? null);
  const [menu, setMenu] = useState(null);
  const [errorMenu, setErrorMenu] = useState(null);
  const [contraido, setContraido] = useState(contraidoInicial);

  function alternarContraido() {
    const nuevo = !contraido;
    localStorage.setItem(CLAVE_CONTRAIDO, nuevo ? "1" : "0");
    setContraido(nuevo);
  }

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

  // Otra sucursal: token nuevo y se recarga la pantalla, para que todo lo que muestra sea de la nueva.
  async function cambiarDeSucursal(sucursalId) {
    guardarSesion(await cambiarSucursal(sucursalId));
    window.location.reload();
  }

  function salir() {
    cerrarSesion();
    navigate("/login", { replace: true });
  }

  const debeCambiar = usuario?.debeCambiarContrasena;
  const { modulo, titulo } = tituloDeRuta(menu, pathname);

  return (
    <SesionContext.Provider value={contexto}>
      <div className={`app ${contraido ? "app-contraida" : ""}`}>
        <a className="saltar-contenido" href="#contenido">
          Saltar al contenido
        </a>
        <MenuLateral
          menu={menu}
          contraido={contraido}
          alAlternarContraido={alternarContraido}
          soloInicio={debeCambiar}
        />
        <div className="app-principal">
          <BarraSuperior
            modulo={modulo}
            titulo={titulo}
            usuario={usuario}
            alSalir={salir}
            alCambiarSucursal={cambiarDeSucursal}
          />
          <main id="contenido" className="app-contenido" tabIndex={-1}>
            {errorMenu && <Alerta tipo="error">No se pudo cargar el menú: {errorMenu}</Alerta>}
            <Outlet />
          </main>
        </div>
      </div>
    </SesionContext.Provider>
  );
}
