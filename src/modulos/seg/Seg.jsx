import { Navigate, Route, Routes } from "react-router";
import RutaPantalla from "../../seguridad/RutaPantalla.jsx";
import Bitacora from "./Bitacora.jsx";
import CambiarContrasena from "./CambiarContrasena.jsx";
import Permisos from "./Permisos.jsx";
import Roles from "./Roles.jsx";
import Usuarios from "./Usuarios.jsx";
import "./Seg.css";

// Módulo Seguridad (un solo chunk). Rutas /seg/<código>; cada pantalla exige VER,
// salvo SEG-05, que es de cualquier usuario.
export default function Seg() {
  return (
    <Routes>
      <Route path="SEG-02" element={<RutaPantalla codigo="SEG-02"><Usuarios /></RutaPantalla>} />
      <Route path="SEG-03" element={<RutaPantalla codigo="SEG-03"><Roles /></RutaPantalla>} />
      <Route path="SEG-04" element={<RutaPantalla codigo="SEG-04"><Permisos /></RutaPantalla>} />
      <Route path="SEG-05" element={<CambiarContrasena />} />
      <Route path="SEG-06" element={<RutaPantalla codigo="SEG-06"><Bitacora /></RutaPantalla>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
