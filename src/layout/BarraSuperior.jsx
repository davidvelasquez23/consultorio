import { ChevronDown, KeyRound, LogOut, Store } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { RUTA_CAMBIO_CONTRASENA } from "../seguridad/permisos.js";
import { muestraSelectorSucursal } from "../seguridad/sucursales.js";
import { iniciales } from "./navegacion.js";

// Barra superior: título de la pantalla (con su módulo), la sucursal (solo si el usuario tiene
// varias) y el menú del usuario.
export default function BarraSuperior({ modulo, titulo, usuario, alSalir, alCambiarSucursal }) {
  return (
    <header className="barra-superior">
      <div className="barra-titulo">
        {modulo && <div className="barra-modulo">{modulo}</div>}
        <h1>{titulo}</h1>
      </div>
      <div className="barra-derecha">
        {muestraSelectorSucursal(usuario) && (
          <SelectorSucursal usuario={usuario} alCambiar={alCambiarSucursal} />
        )}
        <MenuUsuario usuario={usuario} alSalir={alSalir} />
      </div>
    </header>
  );
}

// Cambiar de sucursal no cierra la sesión: la API da un token nuevo y queda en la bitácora.
function SelectorSucursal({ usuario, alCambiar }) {
  const [cambiando, setCambiando] = useState(false);
  const [error, setError] = useState(null);

  async function cambiar(e) {
    const id = Number(e.target.value);
    setError(null);
    setCambiando(true);
    try {
      await alCambiar(id);
    } catch (err) {
      setError(err.message);
      setCambiando(false);
    }
  }

  return (
    <div className="barra-sucursal">
      <Store size={17} aria-hidden="true" />
      <label htmlFor="barra-sucursal" className="visualmente-oculto">
        Sucursal
      </label>
      <select
        id="barra-sucursal"
        value={usuario.sucursal?.sucursalId ?? ""}
        onChange={cambiar}
        disabled={cambiando}
        title={error ?? "Sucursal en que trabaja"}
        aria-invalid={Boolean(error)}
      >
        {usuario.sucursales.map((s) => (
          <option key={s.sucursalId} value={s.sucursalId}>
            {s.nombre}
          </option>
        ))}
      </select>
      {error && (
        <span className="campo-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

// Menú desplegable del usuario. Teclado: Enter o Espacio abre (foco en la primera opción),
// flechas recorren, Escape cierra y devuelve el foco al botón, Tab sale y cierra.
function MenuUsuario({ usuario, alSalir }) {
  const navigate = useNavigate();
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef(null);
  const boton = useRef(null);
  const lista = useRef(null);

  // Clic fuera: cierra
  useEffect(() => {
    if (!abierto) return;
    const alPresionar = (e) => {
      if (!contenedor.current?.contains(e.target)) setAbierto(false);
    };
    document.addEventListener("mousedown", alPresionar);
    return () => document.removeEventListener("mousedown", alPresionar);
  }, [abierto]);

  // Al abrir, foco en la primera opción
  useEffect(() => {
    if (abierto) lista.current?.querySelector("[role=menuitem]")?.focus();
  }, [abierto]);

  const opciones = () => [...(lista.current?.querySelectorAll("[role=menuitem]") ?? [])];

  function alTeclear(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      setAbierto(false);
      boton.current?.focus();
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const items = opciones();
      const i = items.indexOf(document.activeElement);
      const siguiente = e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
      items[siguiente]?.focus();
    }
  }

  function elegir(accion) {
    setAbierto(false);
    accion();
  }

  return (
    <div
      className="usuario"
      ref={contenedor}
      onKeyDown={abierto ? alTeclear : undefined}
      onBlur={(e) => {
        if (abierto && !contenedor.current?.contains(e.relatedTarget)) setAbierto(false);
      }}
    >
      <button
        ref={boton}
        type="button"
        className="usuario-boton"
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls="menu-usuario"
        onClick={() => setAbierto(!abierto)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !abierto) {
            e.preventDefault();
            setAbierto(true);
          }
        }}
      >
        <span className="usuario-avatar" aria-hidden="true">
          {iniciales(usuario?.nombreCompleto)}
        </span>
        <span className="usuario-datos">
          <span className="usuario-nombre">{usuario?.nombreCompleto}</span>
          <span className="usuario-rol">{usuario?.rol}</span>
        </span>
        <ChevronDown size={16} aria-hidden="true" className="usuario-chevron" />
      </button>
      {abierto && (
        <ul id="menu-usuario" ref={lista} className="usuario-menu" role="menu" aria-label="Opciones del usuario">
          <li role="none">
            <button type="button" role="menuitem" onClick={() => elegir(() => navigate(RUTA_CAMBIO_CONTRASENA))}>
              <KeyRound size={17} aria-hidden="true" />
              Cambiar contraseña
            </button>
          </li>
          <li role="none">
            <button type="button" role="menuitem" className="peligro" onClick={() => elegir(alSalir)}>
              <LogOut size={17} aria-hidden="true" />
              Cerrar sesión
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
