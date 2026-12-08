import { Navigate, Route, Routes } from "react-router";
import RutaPantalla from "../../seguridad/RutaPantalla.jsx";
import Facturacion from "./Facturacion.jsx";
import "./Fac.css";

// Módulo Facturación (un solo chunk). Rutas /fac/<código>; cada pantalla exige VER. FAC-03 y FAC-04
// llegan en la Fase 6B; FAC-05 (caja), en la Fase 9.
export default function Fac() {
  return (
    <Routes>
      <Route path="FAC-01" element={<RutaPantalla codigo="FAC-01"><Facturacion /></RutaPantalla>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
