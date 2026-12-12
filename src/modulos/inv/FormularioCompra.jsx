import { Search, Trash2 } from "lucide-react";
import { useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import { compras as api, inventario } from "../../services/inv.js";
import {
  cantidad,
  costo,
  costoUnitarioDeLinea,
  erroresDeCompra,
  limpiarCantidadCompra,
  limpiarMonto,
  lineaDeCompra,
  lineasDeCompraParaEnviar,
  totalDeCompra,
  valor,
} from "./inv.js";

// INV-02 · CREAR: compra en la sucursal de la sesión. La fecha es la de la factura del proveedor (pasada o de
// hoy, en un mes abierto). En cada línea se captura lo que se pagó, ISV incluido; el costo unitario es total /
// cantidad. Un artículo va una sola vez. La base vuelve a validar todo y recalcula el costo promedio global.
export default function FormularioCompra({ hoy, ultimoMesCerrado = null, proveedores, alCerrar, alGuardar }) {
  const [proveedorId, setProveedorId] = useState("");
  const [numeroFactura, setNumeroFactura] = useState("");
  const [fecha, setFecha] = useState(hoy ?? "");
  const [lineas, setLineas] = useState([]);
  const [texto, setTexto] = useState("");
  const [encontrados, setEncontrados] = useState(null);
  const [revisar, setRevisar] = useState(false);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const errores = erroresDeCompra({ proveedorId, numeroFactura, fecha, hoy, ultimoMesCerrado }, lineas);
  const errorDeCampo = (campo) => (revisar ? errores.find((e) => e.campo === campo)?.mensaje : null);
  const errorDe = (i) => errores.find((e) => e.indice === i)?.mensaje;
  const generales = errores.filter((e) => e.indice === null);
  const cambiar = (i, campo, valorNuevo) =>
    setLineas((ls) => ls.map((l, j) => (j === i ? { ...l, [campo]: valorNuevo } : l)));
  const quitar = (i) => setLineas((ls) => ls.filter((_, j) => j !== i));

  function buscar() {
    setError(null);
    inventario.articulos(texto).then(setEncontrados).catch(setError);
  }

  function tomar(a) {
    setLineas((ls) => (ls.some((l) => l.articuloId === a.articuloId) ? ls : [...ls, lineaDeCompra(a)]));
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
        await api.crear({
          proveedorId: Number(proveedorId),
          numeroFactura: numeroFactura.trim(),
          fecha,
          lineas: lineasDeCompraParaEnviar(lineas),
        })
      );
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo="Nueva compra" alCerrar={alCerrar} ancho="ancho">
      <form className="formulario" noValidate onSubmit={guardar}>
        <div className="inv-rejilla-compra">
          <Campo id="co-n-proveedor" etiqueta="Proveedor" error={errorDeCampo("proveedor")}>
            <select id="co-n-proveedor" value={proveedorId} onChange={(e) => setProveedorId(e.target.value)} autoFocus>
              <option value="">Elija…</option>
              {proveedores.map((p) => (
                <option key={p.proveedorId} value={p.proveedorId}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="co-n-factura" etiqueta="Número de factura del proveedor" error={errorDeCampo("factura")}>
            <input
              id="co-n-factura"
              value={numeroFactura}
              maxLength={30}
              onChange={(e) => setNumeroFactura(e.target.value)}
            />
          </Campo>
          <Campo id="co-n-fecha" etiqueta="Fecha de la factura" error={errorDeCampo("fecha")}>
            <input id="co-n-fecha" type="date" value={fecha} max={hoy ?? undefined} onChange={(e) => setFecha(e.target.value)} />
          </Campo>
        </div>
        {proveedores.length === 0 && (
          <Alerta tipo="aviso">No hay proveedores activos: regístrelos primero en Mantenimientos · Proveedores.</Alerta>
        )}
        <Alerta tipo="info">
          En cada artículo escriba lo que se pagó por la línea, con ISV incluido. El costo promedio se recalcula con la
          existencia de todas las sucursales.
        </Alerta>

        <div className="inv-buscar">
          <Campo id="co-n-articulo" etiqueta="Agregar artículo">
            <input
              id="co-n-articulo"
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
                <span className="suave nowrap">
                  Existencia {cantidad(a.existencia)} · Costo {costo(a.costoPromedio)}
                </span>
              </button>
            ))}
            {encontrados.truncado && <p className="suave">Hay más resultados; escriba más del nombre.</p>}
          </div>
        )}

        <Tabla etiqueta="Artículos de la compra" hayFilas={lineas.length > 0} vacia="Aún no hay artículos en la compra.">
          <thead>
            <tr>
              <th>Artículo</th>
              <th className="numero">Existencia</th>
              <th className="numero">Costo promedio</th>
              <th className="numero">Cantidad</th>
              <th className="numero">Total pagado (con ISV)</th>
              <th className="numero">Costo unitario</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {lineas.map((l, i) => {
              const unitario = costoUnitarioDeLinea(l);
              const mensaje = revisar ? errorDe(i) : null;
              return (
                <tr key={l.clave}>
                  <td>
                    <strong>{l.nombre}</strong>
                    {l.presentacion && <span className="suave"> · {l.presentacion}</span>}
                    {mensaje && <div className="campo-error">{mensaje}</div>}
                  </td>
                  <td className="numero">{cantidad(l.existencia)}</td>
                  <td className="numero nowrap">{costo(l.costoPromedio)}</td>
                  <td className="numero">
                    <input
                      className="inv-cantidad"
                      aria-label={`Cantidad de ${l.nombre}`}
                      aria-invalid={Boolean(mensaje)}
                      inputMode="numeric"
                      value={l.cantidad}
                      placeholder="0"
                      onChange={(e) => cambiar(i, "cantidad", limpiarCantidadCompra(e.target.value))}
                    />
                  </td>
                  <td className="numero">
                    <input
                      className="inv-cantidad"
                      aria-label={`Total pagado por ${l.nombre}`}
                      aria-invalid={Boolean(mensaje)}
                      inputMode="decimal"
                      value={l.total}
                      placeholder="0.00"
                      onChange={(e) => cambiar(i, "total", limpiarMonto(e.target.value))}
                    />
                  </td>
                  <td className="numero nowrap">{unitario === null ? <span className="suave">—</span> : costo(unitario)}</td>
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
            Total de la compra: <strong>{valor(totalDeCompra(lineas))}</strong>
            {totalDeCompra(lineas) === 0 && <span className="suave"> · sin egreso (muestras)</span>}
          </p>
        )}

        {revisar && generales.map((e) => <Alerta key={e.mensaje} tipo="error">{e.mensaje}</Alerta>)}
        <MensajeError error={error} />

        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={enviando}>
            {enviando ? "Guardando…" : "Registrar compra"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
