import { Navigate, Route, Routes } from "react-router";
import RutaPantalla from "../../seguridad/RutaPantalla.jsx";
import Ajustes from "./Ajustes.jsx";
import Compras from "./Compras.jsx";
import Existencias from "./Existencias.jsx";
import Kardex from "./Kardex.jsx";
import "./Inv.css";

// Módulo Inventario (un solo chunk). Rutas /inv/<código>; cada pantalla exige VER. Todo es de la
// sucursal de la sesión.
export default function Inv() {
  return (
    <Routes>
      <Route path="INV-01" element={<RutaPantalla codigo="INV-01"><Existencias /></RutaPantalla>} />
      <Route path="INV-02" element={<RutaPantalla codigo="INV-02"><Compras /></RutaPantalla>} />
      <Route path="INV-03" element={<RutaPantalla codigo="INV-03"><Ajustes /></RutaPantalla>} />
      <Route path="INV-04" element={<RutaPantalla codigo="INV-04"><Kardex /></RutaPantalla>} />
      <Route path="INV-05" element={<RutaPantalla codigo="INV-05"><Existencias alertas /></RutaPantalla>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
