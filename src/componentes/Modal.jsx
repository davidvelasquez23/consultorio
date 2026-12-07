import { useEffect, useRef } from "react";

// Ventana modal con <dialog>: foco atrapado y Escape para cerrar, sin librerías.
export default function Modal({ titulo, children, pie, alCerrar }) {
  const ref = useRef(null);

  useEffect(() => {
    const d = ref.current;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="modal"
      onCancel={(e) => {
        e.preventDefault();
        alCerrar?.();
      }}
    >
      <header className="modal-encabezado">
        <h2>{titulo}</h2>
      </header>
      <div className="modal-cuerpo">{children}</div>
      {pie && <footer className="modal-pie">{pie}</footer>}
    </dialog>
  );
}
