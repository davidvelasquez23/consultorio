import "./componentes.css";

// Contenedor de cada pantalla. El título va en la barra superior; aquí, acciones de la pantalla
// (por ejemplo "Nuevo usuario") y el contenido en tarjetas.
export default function Pagina({ acciones, children }) {
  return (
    <div className="pagina">
      {acciones && <div className="pagina-acciones">{acciones}</div>}
      {children}
    </div>
  );
}
