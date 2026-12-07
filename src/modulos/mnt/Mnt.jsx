import { Navigate, Route, Routes } from "react-router";
import RutaPantalla from "../../seguridad/RutaPantalla.jsx";
import Articulos from "./Articulos.jsx";
import { CategoriasArticulo, CategoriasGasto, FormasPago, Impuestos, Proveedores, Servicios } from "./Catalogos.jsx";
import Medicos from "./Medicos.jsx";
import "./Mnt.css";

// Módulo Mantenimientos (un solo chunk). Rutas /mnt/<código>; cada pantalla exige VER.
export default function Mnt() {
  return (
    <Routes>
      <Route path="MNT-01" element={<RutaPantalla codigo="MNT-01"><Medicos /></RutaPantalla>} />
      <Route path="MNT-02" element={<RutaPantalla codigo="MNT-02"><Servicios /></RutaPantalla>} />
      <Route path="MNT-03" element={<RutaPantalla codigo="MNT-03"><Articulos /></RutaPantalla>} />
      <Route path="MNT-04" element={<RutaPantalla codigo="MNT-04"><CategoriasArticulo /></RutaPantalla>} />
      <Route path="MNT-05" element={<RutaPantalla codigo="MNT-05"><Impuestos /></RutaPantalla>} />
      <Route path="MNT-06" element={<RutaPantalla codigo="MNT-06"><FormasPago /></RutaPantalla>} />
      <Route path="MNT-07" element={<RutaPantalla codigo="MNT-07"><CategoriasGasto /></RutaPantalla>} />
      <Route path="MNT-08" element={<RutaPantalla codigo="MNT-08"><Proveedores /></RutaPantalla>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
