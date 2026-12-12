import { ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useState } from "react";
import { NavLink, useLocation } from "react-router";
import { useConsultorio } from "../consultorio.js";
import { ICONO_INICIO, iconoModulo, iconoPantalla, iniciales, moduloDeRuta } from "./navegacion.js";

// Menú lateral (color primario): marca del consultorio, Inicio y los módulos del rol como
// grupos plegables. Contraído, muestra solo íconos con el nombre como tooltip.
export default function MenuLateral({ menu, contraido, alAlternarContraido, soloInicio }) {
  const consultorio = useConsultorio();
  const { pathname } = useLocation();
  // Grupos abiertos o cerrados por el usuario; si no los tocó, se abre el de la pantalla actual.
  const [plegado, setPlegado] = useState({});
  const activo = moduloDeRuta(menu, pathname);
  const abierto = (codigo) => plegado[codigo] ?? codigo === activo;

  const IconoContraer = contraido ? PanelLeftOpen : PanelLeftClose;

  return (
    <aside className="menu" aria-label="Menú principal">
      <div className="menu-marca">
        {consultorio.logo ? (
          <img className="menu-logo" src={consultorio.logo} alt="" />
        ) : (
          <span className="menu-iniciales" aria-hidden="true">
            {iniciales(consultorio.nombre)}
          </span>
        )}
        <span className="menu-nombre">{consultorio.nombre}</span>
      </div>

      <nav className="menu-navegacion">
        <ul className="menu-lista">
          <li>
            <Enlace ruta="/" nombre="Inicio" Icono={ICONO_INICIO} contraido={contraido} fin />
          </li>
          {!soloInicio &&
            (menu ?? []).map((m) => {
              const IconoModulo = iconoModulo(m.codigo);
              const esAbierto = contraido || abierto(m.codigo);
              const idLista = `menu-grupo-${m.codigo}`;
              return (
                // Grupo abierto: encabezado en negrita y opciones sobre un fondo más oscuro. Contraído, todos los grupos
                // muestran sus íconos y solo el de la pantalla actual lleva ese fondo.
                <li
                  key={m.codigo}
                  className={`menu-grupo ${(contraido ? m.codigo === activo : esAbierto) ? "menu-grupo-abierto" : ""}`}
                >
                  {contraido ? (
                    <div className="menu-separador" role="presentation" />
                  ) : (
                    <button
                      type="button"
                      className={`menu-grupo-boton ${m.codigo === activo ? "contiene-activo" : ""}`}
                      aria-expanded={esAbierto}
                      aria-controls={idLista}
                      onClick={() => setPlegado({ ...plegado, [m.codigo]: !esAbierto })}
                    >
                      <IconoModulo size={19} aria-hidden="true" />
                      <span className="menu-texto">{m.nombre}</span>
                      <ChevronDown size={16} aria-hidden="true" className="menu-chevron" />
                    </button>
                  )}
                  {esAbierto && (
                    <ul id={idLista} className="menu-sublista" aria-label={m.nombre}>
                      {m.pantallas.map((p) => (
                        <li key={p.codigo}>
                          <Enlace ruta={p.ruta} nombre={p.nombre} Icono={iconoPantalla(p.codigo)} contraido={contraido} />
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
        </ul>
      </nav>

      <button
        type="button"
        className="menu-contraer"
        onClick={alAlternarContraido}
        aria-label={contraido ? "Expandir menú" : "Contraer menú"}
        title={contraido ? "Expandir menú" : "Contraer menú"}
        aria-pressed={contraido}
      >
        <IconoContraer size={19} aria-hidden="true" />
        <span className="menu-texto">Contraer menú</span>
      </button>
    </aside>
  );
}

function Enlace({ ruta, nombre, Icono, contraido, fin = false }) {
  return (
    <NavLink
      to={ruta}
      end={fin}
      className="menu-enlace"
      title={contraido ? nombre : undefined}
      aria-label={contraido ? nombre : undefined}
    >
      <Icono size={19} aria-hidden="true" />
      <span className="menu-texto">{nombre}</span>
    </NavLink>
  );
}
