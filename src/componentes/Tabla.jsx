import "./componentes.css";

// Tabla con scroll horizontal dentro de su contenedor cuando no cabe.
// children: <thead> y <tbody>. vacia: texto cuando no hay filas (hayFilas = false).
export default function Tabla({ hayFilas = true, vacia = "No hay registros.", etiqueta, className = "", children }) {
  return (
    <div className="tabla-contenedor" tabIndex={0} role="region" aria-label={etiqueta ?? "Tabla"}>
      <table className={`tabla ${className}`}>{children}</table>
      {!hayFilas && <div className="tabla-vacia">{vacia}</div>}
    </div>
  );
}
