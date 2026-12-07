import "./componentes.css";

// Contenedor blanco con borde redondeado y sombra suave. titulo y acciones son opcionales.
// sinRelleno: para tablas que llegan al borde.
export default function Tarjeta({ titulo, subtitulo, acciones, sinRelleno = false, className = "", children }) {
  return (
    <section className={`tarjeta ${className}`}>
      {(titulo || acciones) && (
        <header className="tarjeta-encabezado">
          <div>
            {titulo && <h2 className="tarjeta-titulo">{titulo}</h2>}
            {subtitulo && <p className="tarjeta-subtitulo">{subtitulo}</p>}
          </div>
          {acciones && <div className="tarjeta-acciones">{acciones}</div>}
        </header>
      )}
      <div className={sinRelleno ? "tarjeta-cuerpo-sin-relleno" : "tarjeta-cuerpo"}>{children}</div>
    </section>
  );
}
