import { Printer } from "lucide-react";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import { NOMBRES_MES, opcionesDeSucursal } from "./rep.js";

// Piezas comunes de REP-01 a REP-06 (en pantalla y en la impresión).

// Selector de sucursal: solo si el usuario puede ver más de una ("" = la de la sesión).
export function FiltroSucursal({ id, opciones, valor, alCambiar }) {
  if (!opciones?.mostrarFiltro) return null;
  return (
    <Campo id={id} etiqueta="Sucursal">
      <select id={id} value={valor} onChange={(e) => alCambiar(e.target.value)}>
        <option value="">La de la sesión</option>
        {opcionesDeSucursal(opciones).map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
    </Campo>
  );
}

export function BotonImprimir({ onClick, disabled }) {
  return (
    <Boton icono={Printer} onClick={onClick} disabled={disabled}>
      Imprimir
    </Boton>
  );
}

// Cifras clave en fila: [{ etiqueta, valor, nota }].
export function Cifras({ items }) {
  return (
    <dl className="rep-cifras">
      {items.map((c) => (
        <div key={c.etiqueta} className={`rep-cifra${c.destacada ? " rep-cifra-destacada" : ""}`}>
          <dt>{c.etiqueta}</dt>
          <dd>{c.valor}</dd>
          {c.nota && <span className="rep-cifra-nota">{c.nota}</span>}
        </div>
      ))}
    </dl>
  );
}

// En pantalla, <Tabla> (encabezados fijos al hacer scroll); en la impresión, una tabla simple.
export function TablaRep({ impresion, etiqueta, hayFilas = true, vacia, children }) {
  if (!impresion)
    return (
      <Tabla etiqueta={etiqueta} hayFilas={hayFilas} vacia={vacia}>
        {children}
      </Tabla>
    );
  return (
    <>
      <table className="inv-imp-tabla rep-imp-tabla">{children}</table>
      {!hayFilas && <p className="imp-suave">{vacia}</p>}
    </>
  );
}

// Título de sección: en pantalla h3 dentro de la tarjeta; en la impresión h2 de la hoja.
export function Seccion({ impresion, titulo, children }) {
  return impresion ? (
    <section className="imp-seccion">
      <h2>{titulo}</h2>
      {children}
    </section>
  ) : (
    <section className="rep-seccion">
      <h3 className="rep-seccion-titulo">{titulo}</h3>
      {children}
    </section>
  );
}

export function Etiqueta({ mapa, codigo }) {
  const e = mapa[codigo] ?? { texto: codigo, tipo: "neutra" };
  return <span className={`etiqueta etiqueta-${e.tipo}`}>{e.texto}</span>;
}

// Año y mes (REP-04 y REP-05).
export function FiltroMes({ id, anio, mes, alCambiar }) {
  return (
    <>
      <Campo id={`${id}-mes`} etiqueta="Mes">
        <select id={`${id}-mes`} value={mes} onChange={(e) => alCambiar({ anio, mes: Number(e.target.value) })}>
          {NOMBRES_MES.map((m) => (
            <option key={m.mes} value={m.mes}>
              {m.nombre}
            </option>
          ))}
        </select>
      </Campo>
      <Campo id={`${id}-anio`} etiqueta="Año">
        <input
          id={`${id}-anio`}
          type="number"
          min={2000}
          max={2999}
          value={anio}
          onChange={(e) => alCambiar({ anio: e.target.value === "" ? "" : Number(e.target.value), mes })}
        />
      </Campo>
    </>
  );
}
