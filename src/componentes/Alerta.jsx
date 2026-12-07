import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import "./componentes.css";

const ICONOS = { error: CircleAlert, aviso: TriangleAlert, exito: CircleCheck, info: Info };

// Mensaje: error | aviso | exito | info. Los errores se anuncian a lectores de pantalla.
export default function Alerta({ tipo = "info", className = "", children }) {
  const Icono = ICONOS[tipo] ?? Info;
  return (
    <div className={`alerta alerta-${tipo} ${className}`} role={tipo === "error" ? "alert" : "status"}>
      <Icono size={18} aria-hidden="true" className="alerta-icono" />
      <div className="alerta-texto">{children}</div>
    </div>
  );
}
