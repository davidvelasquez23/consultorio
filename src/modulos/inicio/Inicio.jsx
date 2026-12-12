import { CalendarDays } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import Alerta from "../../componentes/Alerta.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { iconoModulo, iconoPantalla } from "../../layout/navegacion.js";
import { useSesion } from "../../seguridad/sesion.js";
import { obtenerFechaSistema } from "../../services/sistema.js";
import Bloques from "../dsh/Bloques.jsx";
import { bloquesVisibles, hayBloques } from "../dsh/dsh.js";
import "./Inicio.css";

function formatearFecha(iso) {
  // iso = yyyy-MM-dd de Honduras, de la API. Se arma sin zona para que el navegador no la corra.
  const [a, m, d] = iso.split("-").map(Number);
  const texto = new Date(a, m - 1, d).toLocaleDateString("es-HN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return texto.charAt(0).toLocaleUpperCase("es") + texto.slice(1);
}

// Inicio: bienvenida, fecha de Honduras, los bloques del dashboard que el rol puede ver (cada uno con su permiso;
// no exige DSH-01, decisión del usuario) y accesos rápidos a las pantallas del rol.
export default function Inicio() {
  const { usuario, menu, puede } = useSesion();
  const aviso = useLocation().state?.aviso;
  const [hoy, setHoy] = useState(null);

  useEffect(() => {
    obtenerFechaSistema()
      .then((f) => setHoy(f.hoy))
      .catch(() => {});
  }, []);

  return (
    <Pagina>
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}

      <Tarjeta className="bienvenida">
        <div className="bienvenida-contenido">
          <div>
            <h2 className="bienvenida-saludo">Bienvenido, {usuario?.nombreCompleto}</h2>
            <p className="suave">{usuario?.rol}</p>
          </div>
          {hoy && (
            <div className="bienvenida-fecha">
              <CalendarDays size={20} aria-hidden="true" />
              <span>{formatearFecha(hoy)}</span>
            </div>
          )}
        </div>
      </Tarjeta>

      {menu !== null && hayBloques(bloquesVisibles(puede)) && <Bloques />}

      {menu !== null && menu.length === 0 && (
        <Alerta tipo="info">Su rol aún no tiene pantallas asignadas. Consulte al administrador.</Alerta>
      )}

      {menu?.map((m) => {
        const IconoModulo = iconoModulo(m.codigo);
        return (
          <section key={m.codigo} className="accesos" aria-labelledby={`accesos-${m.codigo}`}>
            <h2 id={`accesos-${m.codigo}`} className="accesos-titulo">
              <IconoModulo size={18} aria-hidden="true" />
              {m.nombre}
            </h2>
            <ul className="accesos-lista">
              {m.pantallas.map((p) => {
                const Icono = iconoPantalla(p.codigo);
                return (
                  <li key={p.codigo}>
                    <Link to={p.ruta} className="acceso">
                      <span className="acceso-icono" aria-hidden="true">
                        <Icono size={22} />
                      </span>
                      <span className="acceso-texto">
                        <span className="acceso-nombre">{p.nombre}</span>
                        <span className="acceso-codigo">{p.codigo}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </Pagina>
  );
}
