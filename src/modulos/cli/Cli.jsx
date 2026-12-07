import { Navigate, Route, Routes } from "react-router";
import RutaPantalla from "../../seguridad/RutaPantalla.jsx";
import { PANTALLAS } from "./cli.js";
import Expediente from "./Expediente.jsx";
import "./Cli.css";

// Módulo Expediente clínico (un solo chunk). Rutas /cli/<código>?paciente=id; cada pantalla exige VER.
export default function Cli() {
  return (
    <Routes>
      {PANTALLAS.map((p) => (
        <Route
          key={p.codigo}
          path={p.codigo}
          element={
            <RutaPantalla codigo={p.codigo}>
              <Expediente pantalla={p.codigo} />
            </RutaPantalla>
          }
        />
      ))}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
