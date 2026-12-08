import { Navigate, Route, Routes } from "react-router";
import RutaPantalla from "../../seguridad/RutaPantalla.jsx";
import Anulacion from "./Anulacion.jsx";
import Consulta from "./Consulta.jsx";
import Facturacion from "./Facturacion.jsx";
import "./Fac.css";

// Módulo Facturación (un solo chunk). Rutas /fac/<código>; cada pantalla exige VER. FAC-05 (caja) llega en la
// Fase 9.
export default function Fac() {
  return (
    <Routes>
      <Route path="FAC-01" element={<RutaPantalla codigo="FAC-01"><Facturacion /></RutaPantalla>} />
      <Route path="FAC-03" element={<RutaPantalla codigo="FAC-03"><Consulta /></RutaPantalla>} />
      <Route path="FAC-04" element={<RutaPantalla codigo="FAC-04"><Anulacion /></RutaPantalla>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
