import { Navigate, Route, Routes } from "react-router";
import Pagina from "../../componentes/Pagina.jsx";
import RutaPantalla from "../../seguridad/RutaPantalla.jsx";
import Bloques from "./Bloques.jsx";

// Módulo Dashboard (carga diferida). /dsh/DSH-01 exige DSH-01 · VER; los mismos bloques van en Inicio.
export default function Dsh() {
  return (
    <Routes>
      <Route
        path="DSH-01"
        element={
          <RutaPantalla codigo="DSH-01">
            <Pagina>
              <Bloques />
            </Pagina>
          </RutaPantalla>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
