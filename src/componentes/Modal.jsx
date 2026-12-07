import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import "./componentes.css";

// Ventana modal con <dialog>: el navegador atrapa el foco y Escape la cierra.
// Al cerrarse, el foco vuelve al elemento que la abrió.
export default function Modal({ titulo, children, pie, alCerrar, ancho = "normal" }) {
  const ref = useRef(null);
  const idTitulo = useId();

  useEffect(() => {
    const d = ref.current;
    const previo = document.activeElement;
    if (!d.open) d.showModal();
    return () => {
      d.close();
      if (previo instanceof HTMLElement) previo.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={`modal modal-${ancho}`}
      aria-labelledby={idTitulo}
      onCancel={(e) => {
        e.preventDefault();
        alCerrar?.();
      }}
    >
      <header className="modal-encabezado">
        <h2 id={idTitulo}>{titulo}</h2>
        {alCerrar && (
          <button type="button" className="modal-cerrar" aria-label="Cerrar" title="Cerrar" onClick={alCerrar}>
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </header>
      <div className="modal-cuerpo">{children}</div>
      {pie && <footer className="modal-pie">{pie}</footer>}
    </dialog>
  );
}
