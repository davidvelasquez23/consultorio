import { Navigate, Route, Routes } from "react-router";
import Pagina from "../../componentes/Pagina.jsx";
import RutaPantalla from "../../seguridad/RutaPantalla.jsx";
import Tablero from "./Tablero.jsx";

// Módulo Dashboard (carga diferida). /dsh/DSH-01 exige DSH-01 · VER; lo mismo va en Inicio.
export default function Dsh() {
  return (
    <Routes>
      <Route
        path="DSH-01"
        element={
          <RutaPantalla codigo="DSH-01">
            <Pagina>
              <Tablero avisarSinPermisos />
            </Pagina>
          </RutaPantalla>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
