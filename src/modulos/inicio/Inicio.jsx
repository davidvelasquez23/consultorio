import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { obtenerFechaSistema } from "../../services/sistema.js";
import { obtenerSesion } from "../../services/sesion.js";

function formatearFecha(iso) {
  // iso = yyyy-MM-dd de Honduras, de la API. Se arma sin zona para que el navegador no la corra.
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a, m - 1, d).toLocaleDateString("es-HN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function Inicio() {
  const usuario = obtenerSesion()?.usuario;
  const aviso = useLocation().state?.aviso;
  const [hoy, setHoy] = useState(null);

  useEffect(() => {
    obtenerFechaSistema()
      .then((f) => setHoy(f.hoy))
      .catch(() => {});
  }, []);

  return (
    <>
      <header className="encabezado-pantalla">
        <h1>Inicio</h1>
      </header>
      <section className="cuerpo-pantalla">
        {aviso && <div className="alerta alerta-exito aviso-tope">{aviso}</div>}
        <p>Bienvenido, {usuario?.nombreCompleto}.</p>
        {hoy && <p>Hoy es {formatearFecha(hoy)}.</p>}
      </section>
    </>
  );
}
