import { Navigate, Route, Routes } from "react-router";
import RutaPantalla from "../../seguridad/RutaPantalla.jsx";
import Contador from "./Contador.jsx";
import Egresos from "./Egresos.jsx";
import Historial from "./Historial.jsx";
import Ingresos from "./Ingresos.jsx";
import Recibos from "./Recibos.jsx";
import Utilidad from "./Utilidad.jsx";
import "./Rep.css";

// Módulo Reportes (un solo chunk, carga diferida). Rutas /rep/<código>; cada pantalla exige VER. Por omisión, la
// sucursal de la sesión; el filtro aparece solo si el usuario puede ver más de una.
export default function Rep() {
  return (
    <Routes>
      <Route path="REP-01" element={<RutaPantalla codigo="REP-01"><Ingresos /></RutaPantalla>} />
      <Route path="REP-02" element={<RutaPantalla codigo="REP-02"><Egresos /></RutaPantalla>} />
      <Route path="REP-03" element={<RutaPantalla codigo="REP-03"><Utilidad /></RutaPantalla>} />
      <Route path="REP-04" element={<RutaPantalla codigo="REP-04"><Contador /></RutaPantalla>} />
      <Route path="REP-05" element={<RutaPantalla codigo="REP-05"><Recibos /></RutaPantalla>} />
      <Route path="REP-06" element={<RutaPantalla codigo="REP-06"><Historial /></RutaPantalla>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
