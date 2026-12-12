import { Ban, Eye, Plus, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { compras as api } from "../../services/inv.js";
import { obtenerFechaSistema } from "../../services/sistema.js";
import Anular from "../cli/Anular.jsx";
import { avisoMesCerrado, mesCerrado } from "../cfg/cierre.js";
import FormularioCompra from "./FormularioCompra.jsx";
import { cantidad, costo, ESTADOS_COMPRA, fecha, fechaHora, valor } from "./inv.js";

const P = "INV-02";
const vacio = <span className="suave">—</span>;

function EtiquetaEstado({ estado }) {
  const e = ESTADOS_COMPRA[estado] ?? { texto: estado, tipo: "neutra" };
  return <span className={`etiqueta etiqueta-${e.tipo}`}>{e.texto}</span>;
}

// INV-02 Compras de la sucursal de la sesión: lista, detalle, nueva compra y anulación con motivo. La compra
// suma a la existencia, recalcula el costo promedio global y genera su egreso; no se edita.
export default function Compras() {
  const { puede } = useSesion();
  const [proveedores, setProveedores] = useState([]);
  const [topeProveedores, setTopeProveedores] = useState(null); // { mostrados, total } si la lista viene truncada
  const [hoy, setHoy] = useState(null);
  const [ultimoMesCerrado, setUltimoMesCerrado] = useState(null); // "yyyy-MM" o null
  const [filtros, setFiltros] = useState({ desde: "", hasta: "", proveedorId: "", factura: "", estado: "" });
  const [listado, setListado] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  // { tipo: "nueva" } | { tipo: "detalle", compra } | { tipo: "anular", compra }
  const [modal, setModal] = useState(null);

  const buscar = useCallback((f) => {
    setError(null);
    return api.listar(f).then(setListado).catch(setError);
  }, []);

  useEffect(() => {
    api
      .proveedores()
      .then((r) => {
        setProveedores(r.items);
        setTopeProveedores(r.truncado ? { mostrados: r.items.length, total: r.totalFilas } : null);
      })
      .catch(setError);
    obtenerFechaSistema()
      .then((f) => {
        setHoy(f.hoy);
        setUltimoMesCerrado(f.ultimoMesCerrado ?? null);
      })
      .catch(setError);
    api.listar({}).then(setListado).catch(setError);
  }, []);

  const cambiar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });

  async function verDetalle(id) {
    setError(null);
    try {
      setModal({ tipo: "detalle", compra: await api.obtener(id) });
    } catch (err) {
      setError(err);
    }
  }

  function alGuardar(compra) {
    setModal({ tipo: "detalle", compra });
    setAviso(`Compra registrada: ${compra.proveedor}, factura ${compra.numeroFactura}.`);
    buscar(filtros);
  }

  async function alAnular(compra) {
    setAviso(`Compra anulada: ${compra.proveedor}, factura ${compra.numeroFactura}.`);
    buscar(filtros);
    try {
      setModal({ tipo: "detalle", compra: await api.obtener(compra.compraId) });
    } catch (err) {
      setModal(null);
      setError(err);
    }
  }

  return (
    <Pagina
      acciones={
        puede(P, "CREAR") && (
          <Boton variante="primario" icono={Plus} onClick={() => setModal({ tipo: "nueva" })} disabled={!hoy}>
            Nueva compra
          </Boton>
        )
      }
    >
      <Tarjeta>
        <form
          className="filtros"
          onSubmit={(e) => {
            e.preventDefault();
            buscar(filtros);
          }}
        >
          <Campo id="co-desde" etiqueta="Desde">
            <input id="co-desde" type="date" value={filtros.desde} onChange={cambiar("desde")} />
          </Campo>
          <Campo id="co-hasta" etiqueta="Hasta">
            <input id="co-hasta" type="date" value={filtros.hasta} onChange={cambiar("hasta")} />
          </Campo>
          <Campo id="co-proveedor" etiqueta="Proveedor">
            <select id="co-proveedor" value={filtros.proveedorId} onChange={cambiar("proveedorId")}>
              <option value="">Todos</option>
              {proveedores.map((p) => (
                <option key={p.proveedorId} value={p.proveedorId}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="co-factura" etiqueta="Factura">
            <input id="co-factura" value={filtros.factura} maxLength={30} onChange={cambiar("factura")} />
          </Campo>
          <Campo id="co-estado" etiqueta="Estado">
            <select id="co-estado" value={filtros.estado} onChange={cambiar("estado")}>
              <option value="">Todos</option>
              {Object.entries(ESTADOS_COMPRA).map(([codigo, e]) => (
                <option key={codigo} value={codigo}>
                  {e.texto}
                </option>
              ))}
            </select>
          </Campo>
          <div className="filtros-acciones">
            <Boton type="submit" icono={Search}>
              Buscar
            </Boton>
          </div>
        </form>
        {topeProveedores && (
          <p className="campo-ayuda">
            Mostrando {topeProveedores.mostrados} de {topeProveedores.total} proveedores activos en las listas.
          </p>
        )}
      </Tarjeta>

      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      <MensajeError error={error} />

      {listado && (
        <Tarjeta
          titulo="Compras"
          subtitulo={`${listado.totalFilas} ${listado.totalFilas === 1 ? "compra" : "compras"}`}
          sinRelleno
        >
          {listado.truncado && (
            <Alerta tipo="aviso" className="inv-aviso-tope">
              Mostrando {listado.items.length} de {listado.totalFilas}; ajuste los filtros.
            </Alerta>
          )}
          <Tabla etiqueta="Compras" hayFilas={listado.items.length > 0} vacia="No hay compras con esos filtros.">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Proveedor</th>
                <th>Factura</th>
                <th className="numero">Artículos</th>
                <th className="numero">Unidades</th>
                <th className="numero">Total</th>
                <th>Estado</th>
                <th>Registró</th>
                <th className="centro">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {listado.items.map((c) => (
                <tr key={c.compraId}>
                  <td className="nowrap">{fecha(c.fecha)}</td>
                  <td>{c.proveedor}</td>
                  <td className="nowrap">
                    <strong>{c.numeroFactura}</strong>
                  </td>
                  <td className="numero">{cantidad(c.lineas)}</td>
                  <td className="numero">{cantidad(c.unidades)}</td>
                  <td className="numero nowrap">{valor(c.total)}</td>
                  <td>
                    <EtiquetaEstado estado={c.estado} />
                  </td>
                  <td>{c.usuario}</td>
                  <td className="centro nowrap">
                    <Boton tamano="chico" variante="fantasma" icono={Eye} soloIcono onClick={() => verDetalle(c.compraId)}>
                      {`Ver la compra ${c.numeroFactura}`}
                    </Boton>
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}

      {modal?.tipo === "nueva" && (
        <FormularioCompra hoy={hoy} ultimoMesCerrado={ultimoMesCerrado} proveedores={proveedores} alCerrar={() => setModal(null)} alGuardar={alGuardar} />
      )}
      {modal?.tipo === "detalle" && (
        <DetalleCompra
          compra={modal.compra}
          cerrado={modal.compra.estado === "VIGENTE" && mesCerrado(modal.compra.fecha, ultimoMesCerrado)}
          anular={
            puede(P, "ANULAR") && modal.compra.estado === "VIGENTE" && !mesCerrado(modal.compra.fecha, ultimoMesCerrado)
          }
          alAnular={() => setModal({ tipo: "anular", compra: modal.compra })}
          alCerrar={() => setModal(null)}
        />
      )}
      {modal?.tipo === "anular" && (
        <Anular
          titulo={`Anular la compra ${modal.compra.numeroFactura}`}
          descripcion="Se sacan de la existencia de esta sucursal las unidades que entraron y se anula su egreso. El costo promedio no cambia."
          anular={(motivo) => api.anular(modal.compra.compraId, motivo)}
          alCerrar={() => setModal({ tipo: "detalle", compra: modal.compra })}
          alAnulado={() => alAnular(modal.compra)}
        />
      )}
    </Pagina>
  );
}

function DetalleCompra({ compra, cerrado, anular, alAnular, alCerrar }) {
  return (
    <Modal
      titulo={`Compra · ${compra.proveedor} · Factura ${compra.numeroFactura}`}
      alCerrar={alCerrar}
      ancho="ancho"
      pie={
        <>
          {anular && (
            <Boton variante="peligro" icono={Ban} onClick={alAnular}>
              Anular compra
            </Boton>
          )}
          <Boton variante="primario" onClick={alCerrar}>
            Cerrar
          </Boton>
        </>
      }
    >
      {cerrado && <Alerta tipo="info">{avisoMesCerrado(compra.fecha, "la compra no se puede anular.")}</Alerta>}
      <dl className="inv-datos">
        <dt>Fecha de la factura</dt>
        <dd>{fecha(compra.fecha)}</dd>
        <dt>Proveedor</dt>
        <dd>
          {compra.proveedor}
          {compra.proveedorRtn && <span className="suave"> · RTN {compra.proveedorRtn}</span>}
        </dd>
        <dt>Estado</dt>
        <dd>
          <EtiquetaEstado estado={compra.estado} />
        </dd>
        <dt>Egreso</dt>
        <dd>
          {compra.egresoId
            ? `Compras de insumos · ${compra.egresoEstado === "ANULADO" ? "anulado" : "vigente"}`
            : "Sin egreso (total en 0)"}
        </dd>
        <dt>Registró</dt>
        <dd>
          {compra.usuario} <span className="suave">· {fechaHora(compra.fechaCreacion)}</span>
        </dd>
        {compra.estado === "ANULADA" && (
          <>
            <dt>Anuló</dt>
            <dd>
              {compra.usuarioAnulacion} <span className="suave">· {fechaHora(compra.fechaAnulacion)}</span>
            </dd>
            <dt>Motivo</dt>
            <dd>{compra.motivoAnulacion}</dd>
          </>
        )}
      </dl>
      <Tabla etiqueta="Líneas de la compra" hayFilas={(compra.detalle ?? []).length > 0}>
        <thead>
          <tr>
            <th>Artículo</th>
            <th className="numero">Cantidad</th>
            <th className="numero">Total pagado</th>
            <th className="numero">Costo unitario</th>
            <th className="numero">Costo promedio</th>
            <th className="numero">Existencia que dejó</th>
          </tr>
        </thead>
        <tbody>
          {(compra.detalle ?? []).map((l) => (
            <tr key={l.orden}>
              <td>
                {l.codigo && <span className="suave">{l.codigo} · </span>}
                <strong>{l.nombre}</strong>
                {l.presentacion && <span className="suave"> · {l.presentacion}</span>}
              </td>
              <td className="numero">{cantidad(l.cantidad)}</td>
              <td className="numero nowrap">{valor(l.total)}</td>
              <td className="numero nowrap">{costo(l.costoUnitario)}</td>
              <td className="numero nowrap">
                <span className="suave">{costo(l.costoPromedioAnterior)} → </span>
                {costo(l.costoPromedioNuevo)}
              </td>
              <td className="numero">{l.existenciaResultante === null ? vacio : cantidad(l.existenciaResultante)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan={2}>Total</th>
            <th className="numero nowrap">{valor(compra.total)}</th>
            <th colSpan={3} />
          </tr>
        </tfoot>
      </Tabla>
    </Modal>
  );
}
