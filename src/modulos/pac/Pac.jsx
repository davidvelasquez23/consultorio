import { Navigate, Route, Routes } from "react-router";
import RutaPantalla from "../../seguridad/RutaPantalla.jsx";
import Agenda from "./Agenda.jsx";
import Pacientes from "./Pacientes.jsx";
import "./Pac.css";

// Módulo Pacientes y agenda (un solo chunk). Rutas /pac/<código>; cada pantalla exige VER.
export default function Pac() {
  return (
    <Routes>
      <Route path="PAC-01" element={<RutaPantalla codigo="PAC-01"><Pacientes /></RutaPantalla>} />
      <Route path="PAC-02" element={<RutaPantalla codigo="PAC-02"><Agenda /></RutaPantalla>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
