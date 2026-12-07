import "./componentes.css";

// Botón del sistema. variante: primario | secundario | peligro | fantasma. tamano: normal | chico.
// icono: componente de lucide-react. Con soloIcono, el texto va en aria-label y title.
export default function Boton({
  variante = "secundario",
  tamano = "normal",
  icono: Icono,
  soloIcono = false,
  type = "button",
  className = "",
  children,
  ...resto
}) {
  const clases = ["boton", `boton-${variante}`, tamano === "chico" && "boton-chico", soloIcono && "boton-icono", className]
    .filter(Boolean)
    .join(" ");
  const etiqueta = soloIcono && typeof children === "string" ? children : undefined;
  return (
    <button type={type} className={clases} aria-label={etiqueta} title={etiqueta} {...resto}>
      {Icono && <Icono size={tamano === "chico" ? 15 : 17} aria-hidden="true" />}
      {!soloIcono && children}
    </button>
  );
}
