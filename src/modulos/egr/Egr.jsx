import { Navigate, Route, Routes } from "react-router";
import RutaPantalla from "../../seguridad/RutaPantalla.jsx";
import Consumos from "./Consumos.jsx";
import Gastos from "./Gastos.jsx";
import "./Egr.css";

// Módulo Egresos (un solo chunk). Rutas /egr/<código>; cada pantalla exige VER. Todo es de la
// sucursal de la sesión.
export default function Egr() {
  return (
    <Routes>
      <Route path="EGR-01" element={<RutaPantalla codigo="EGR-01"><Gastos /></RutaPantalla>} />
      <Route path="EGR-02" element={<RutaPantalla codigo="EGR-02"><Consumos /></RutaPantalla>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
