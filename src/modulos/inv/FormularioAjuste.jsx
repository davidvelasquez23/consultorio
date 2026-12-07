import { Search, Trash2 } from "lucide-react";
import { useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import { ajustes as api, inventario } from "../../services/inv.js";
import {
  cantidad,
  costo,
  erroresDeAjuste,
  existenciaResultante,
  INVENTARIO_INICIAL,
  limpiarCantidad,
  lineaDeArticulo,
  lineasParaEnviar,
  valor,
  valorDeLineas,
} from "./inv.js";

// INV-03 · CREAR: ajuste con la fecha de hoy en la sucursal de la sesión. Cada línea suma (positivo) o
// resta (negativo), valorada al costo promedio. Solo artículos activos con control de inventario; ninguna
// línea que resta deja la existencia en negativo; el inventario inicial solo suma (la base lo vuelve a validar).
export default function FormularioAjuste({ motivos, alCerrar, alGuardar }) {
  const [motivo, setMotivo] = useState("");
  const [observacion, setObservacion] = useState("");
  const [lineas, setLineas] = useState([]);
  const [texto, setTexto] = useState("");
  const [encontrados, setEncontrados] = useState(null);
  const [revisar, setRevisar] = useState(false);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const errores = erroresDeAjuste(motivo, lineas);
  const errorDe = (i) => errores.find((e) => e.indice === i)?.mensaje;
  const generales = errores.filter((e) => e.indice === null);
  const cambiar = (i, valorNuevo) =>
    setLineas((ls) => ls.map((l, j) => (j === i ? { ...l, cantidad: limpiarCantidad(valorNuevo) } : l)));
  const quitar = (i) => setLineas((ls) => ls.filter((_, j) => j !== i));

  function buscar() {
    setError(null);
    inventario.articulos(texto).then(setEncontrados).catch(setError);
  }

  function tomar(a) {
    setLineas((ls) => (ls.some((l) => l.articuloId === a.articuloId) ? ls : [...ls, lineaDeArticulo(a)]));
    setEncontrados(null);
    setTexto("");
  }

  async function guardar(e) {
    e.preventDefault();
    setRevisar(true);
    if (errores.length) return;
    setError(null);
    setEnviando(true);
    try {
      alGuardar(
        await api.crear({ motivo, observacion: observacion.trim() || null, lineas: lineasParaEnviar(lineas) })
      );
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo="Nuevo ajuste" alCerrar={alCerrar} ancho="ancho">
      <form className="formulario" noValidate onSubmit={guardar}>
        <div className="inv-rejilla">
          <Campo id="aj-n-motivo" etiqueta="Motivo" error={revisar && !motivo ? "Elija el motivo del ajuste." : null}>
            <select id="aj-n-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} autoFocus>
              <option value="">Elija…</option>
              {motivos.map((m) => (
                <option key={m.codigo} value={m.codigo}>
                  {m.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="aj-n-obs" etiqueta="Observación (opcional)" className="inv-ancho">
            <input
              id="aj-n-obs"
              value={observacion}
              maxLength={500}
              onChange={(e) => setObservacion(e.target.value)}
            />
          </Campo>
        </div>
        {motivo === INVENTARIO_INICIAL && (
          <Alerta tipo="info">
            El inventario inicial solo suma, y solo para artículos que aún no tienen movimientos en esta sucursal.
          </Alerta>
        )}
        {motivo === "MOVIMIENTO_SUCURSALES" && (
          <Alerta tipo="info">
            Registre aquí lo que sale (negativo) o entra (positivo) en esta sucursal; en la otra se hace el ajuste contrario.
          </Alerta>
        )}

        <div className="inv-buscar">
          <Campo id="aj-n-articulo" etiqueta="Agregar artículo">
            <input
              id="aj-n-articulo"
              value={texto}
              maxLength={100}
              placeholder="Código, nombre o presentación"
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  buscar();
                }
              }}
            />
          </Campo>
          <Boton icono={Search} onClick={buscar}>
            Buscar
          </Boton>
        </div>
        {encontrados && (
          <div className="inv-resultados" role="list">
            {encontrados.items.length === 0 && (
              <p className="suave">No hay artículos activos con control de inventario con ese texto.</p>
            )}
            {encontrados.items.map((a) => (
              <button key={a.articuloId} type="button" role="listitem" className="inv-resultado" onClick={() => tomar(a)}>
                <span>
                  {a.codigo && <span className="suave">{a.codigo} · </span>}
                  <strong>{a.nombre}</strong>
                  {a.presentacion && <span className="suave"> · {a.presentacion}</span>}
                </span>
                <span className="suave nowrap">Existencia {cantidad(a.existencia)}</span>
              </button>
            ))}
            {encontrados.truncado && <p className="suave">Hay más resultados; escriba más del nombre.</p>}
          </div>
        )}

        <Tabla etiqueta="Artículos del ajuste" hayFilas={lineas.length > 0} vacia="Aún no hay artículos en el ajuste.">
          <thead>
            <tr>
              <th>Artículo</th>
              <th className="numero">Existencia</th>
              <th className="numero">Cantidad (+ suma, − resta)</th>
              <th className="numero">Queda</th>
              <th className="numero">Costo</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {lineas.map((l, i) => {
              const queda = existenciaResultante(l);
              const mensaje = revisar ? errorDe(i) : null;
              return (
                <tr key={l.clave}>
                  <td>
                    <strong>{l.nombre}</strong>
                    {l.presentacion && <span className="suave"> · {l.presentacion}</span>}
                    {mensaje && <div className="campo-error">{mensaje}</div>}
                  </td>
                  <td className="numero">{cantidad(l.existencia)}</td>
                  <td className="numero">
                    <input
                      className="inv-cantidad"
                      aria-label={`Cantidad de ${l.nombre}`}
                      aria-invalid={Boolean(mensaje)}
                      inputMode="numeric"
                      value={l.cantidad}
                      placeholder="0"
                      onChange={(e) => cambiar(i, e.target.value)}
                    />
                  </td>
                  <td className={`numero ${queda !== null && queda < 0 ? "inv-negativo" : ""}`}>
                    {queda === null ? <span className="suave">—</span> : cantidad(queda)}
                  </td>
                  <td className="numero nowrap">{costo(l.costoPromedio)}</td>
                  <td className="centro">
                    <Boton tamano="chico" variante="fantasma" icono={Trash2} soloIcono onClick={() => quitar(i)}>
                      {`Quitar ${l.nombre}`}
                    </Boton>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Tabla>
        {lineas.length > 0 && (
          <p className="inv-total">
            Valor del ajuste: <strong>{valor(valorDeLineas(lineas))}</strong>
          </p>
        )}

        {revisar && generales.map((e) => <Alerta key={e.mensaje} tipo="error">{e.mensaje}</Alerta>)}
        <MensajeError error={error} />

        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={enviando}>
            {enviando ? "Guardando…" : "Registrar ajuste"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
