import "./componentes.css";

// Campo de formulario: etiqueta, control (children, con el mismo id), ayuda y error.
export default function Campo({ id, etiqueta, ayuda, error, className = "", children }) {
  return (
    <div className={`campo ${className}`}>
      <label htmlFor={id}>{etiqueta}</label>
      {children}
      {error ? (
        <span className="campo-error">{error}</span>
      ) : (
        ayuda && <span className="campo-ayuda">{ayuda}</span>
      )}
    </div>
  );
}
