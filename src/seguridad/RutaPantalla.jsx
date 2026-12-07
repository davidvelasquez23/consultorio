import Alerta from "../componentes/Alerta.jsx";
import { useSesion } from "./sesion.js";

// Muestra la pantalla solo si el rol tiene VER sobre ella (la API también lo valida).
export default function RutaPantalla({ codigo, children }) {
  const { menu, puede } = useSesion();
  if (menu === null) return <div className="cargando">Cargando…</div>;
  if (!puede(codigo, "VER")) return <Alerta tipo="error">No tiene permiso para ver esta pantalla.</Alerta>;
  return children;
}
