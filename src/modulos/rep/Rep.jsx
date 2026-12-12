import { Navigate, Route, Routes } from "react-router";
import RutaPantalla from "../../seguridad/RutaPantalla.jsx";
import ConsumoInterno from "./ConsumoInterno.jsx";
import Contador from "./Contador.jsx";
import Egresos from "./Egresos.jsx";
import Existencias from "./Existencias.jsx";
import Historial from "./Historial.jsx";
import Ingresos from "./Ingresos.jsx";
import MasMovidos from "./MasMovidos.jsx";
import Movimientos from "./Movimientos.jsx";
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
      <Route path="REP-07" element={<RutaPantalla codigo="REP-07"><Existencias /></RutaPantalla>} />
      <Route path="REP-08" element={<RutaPantalla codigo="REP-08"><Movimientos /></RutaPantalla>} />
      <Route path="REP-09" element={<RutaPantalla codigo="REP-09"><ConsumoInterno /></RutaPantalla>} />
      <Route path="REP-10" element={<RutaPantalla codigo="REP-10"><MasMovidos /></RutaPantalla>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
