import { Navigate, Route, Routes } from "react-router";
import RutaPantalla from "../../seguridad/RutaPantalla.jsx";
import Cai from "./Cai.jsx";
import CierreMes from "./CierreMes.jsx";
import Consultorio from "./Consultorio.jsx";
import Parametros from "./Parametros.jsx";
import Sucursales from "./Sucursales.jsx";
import TiposDocumento from "./TiposDocumento.jsx";
import "../rep/Rep.css";
import "./Cfg.css";

// Módulo Configuración (un solo chunk). Rutas /cfg/<código>; cada pantalla exige VER.
export default function Cfg() {
  return (
    <Routes>
      <Route path="CFG-01" element={<RutaPantalla codigo="CFG-01"><Consultorio /></RutaPantalla>} />
      <Route path="CFG-02" element={<RutaPantalla codigo="CFG-02"><Cai /></RutaPantalla>} />
      <Route path="CFG-03" element={<RutaPantalla codigo="CFG-03"><TiposDocumento /></RutaPantalla>} />
      <Route path="CFG-04" element={<RutaPantalla codigo="CFG-04"><Parametros /></RutaPantalla>} />
      <Route path="CFG-05" element={<RutaPantalla codigo="CFG-05"><CierreMes /></RutaPantalla>} />
      <Route path="CFG-06" element={<RutaPantalla codigo="CFG-06"><Sucursales /></RutaPantalla>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
