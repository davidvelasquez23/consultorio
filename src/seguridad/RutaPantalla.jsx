import { useSesion } from "./sesion.js";

// Muestra la pantalla solo si el rol tiene VER sobre ella (la API también lo valida).
export default function RutaPantalla({ codigo, children }) {
  const { menu, puede } = useSesion();
  if (menu === null) return <div className="cargando">Cargando…</div>;
  if (!puede(codigo, "VER"))
    return (
      <section className="cuerpo-pantalla">
        <div className="alerta alerta-error" role="alert">
          No tiene permiso para ver esta pantalla.
        </div>
      </section>
    );
  return children;
}
