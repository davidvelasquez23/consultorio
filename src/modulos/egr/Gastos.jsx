import { Ban, Download, Eye, FileUp, Paperclip, Pencil, Plus, Search } from "lucide-react";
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
import { gastos as api } from "../../services/egr.js";
import { obtenerFechaSistema } from "../../services/sistema.js";
import Anular from "../cli/Anular.jsx";
import {
  edicionDeGasto,
  esDeCaja,
  errorDeComprobante,
  ESTADOS,
  fecha,
  fechaHora,
  ORIGENES,
  tipoDeArchivo,
  valor,
} from "./egr.js";
import FormularioGasto from "./FormularioGasto.jsx";

const P = "EGR-01";
const vacio = <span className="suave">—</span>;

function Etiqueta({ mapa, codigo }) {
  const e = mapa[codigo] ?? { texto: codigo, tipo: "neutra" };
  return <span className={`etiqueta etiqueta-${e.tipo}`}>{e.texto}</span>;
}

// Descarga o abre un comprobante (siempre por la API, con la sesión; queda en la bitácora).
async function descargarComprobante(c) {
  const blob = await api.archivo(c.comprobanteId);
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = c.nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function verComprobante(c) {
  // La pestaña se abre antes de esperar (si no, el navegador la bloquea) y recibe el archivo después.
  const pestana = window.open("", "_blank");
  try {
    const url = URL.createObjectURL(await api.ver(c.comprobanteId));
    if (pestana) pestana.location.href = url;
    else window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 5 * 60000);
  } catch (err) {
    pestana?.close();
    throw err;
  }
}

// EGR-01 Gastos de la sucursal de la sesión: los cuatro orígenes (manual, compra, no cobrado de una factura o
// recibo, consumo interno). Solo los manuales se crean, editan y anulan aquí, con su comprobante (PDF, JPG o PNG)
// que se lee solo por la API. Fecha y monto se editan en el mes en curso; la descripción y el comprobante siempre.
export default function Gastos() {
  const { puede } = useSesion();
  const [opciones, setOpciones] = useState({ categorias: [], proveedores: [] });
  const [hoy, setHoy] = useState(null);
  const [ultimoMesCerrado, setUltimoMesCerrado] = useState(null); // "yyyy-MM" o null
  const [filtros, setFiltros] = useState({
    desde: "",
    hasta: "",
    origen: "",
    categoriaGastoId: "",
    proveedorId: "",
    estado: "",
    texto: "",
  });
  const [listado, setListado] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  // { tipo: "nuevo" } | { tipo: "detalle", gasto } | { tipo: "editar", gasto } | { tipo: "comprobante", gasto }
  // | { tipo: "anular", gasto }
  const [modal, setModal] = useState(null);

  const buscar = useCallback((f) => {
    setError(null);
    return api.listar(f).then(setListado).catch(setError);
  }, []);

  useEffect(() => {
    api.opciones().then(setOpciones).catch(setError);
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
      setModal({ tipo: "detalle", gasto: await api.obtener(id) });
    } catch (err) {
      setError(err);
    }
  }

  async function actualizado(id, mensaje) {
    setAviso(mensaje);
    buscar(filtros);
    try {
      setModal({ tipo: "detalle", gasto: await api.obtener(id) });
    } catch (err) {
      setModal(null);
      setError(err);
    }
  }

  return (
    <Pagina
      acciones={
        puede(P, "CREAR") && (
          <Boton variante="primario" icono={Plus} onClick={() => setModal({ tipo: "nuevo" })} disabled={!hoy}>
            Nuevo gasto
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
          <Campo id="ga-desde" etiqueta="Desde">
            <input id="ga-desde" type="date" value={filtros.desde} onChange={cambiar("desde")} />
          </Campo>
          <Campo id="ga-hasta" etiqueta="Hasta">
            <input id="ga-hasta" type="date" value={filtros.hasta} onChange={cambiar("hasta")} />
          </Campo>
          <Campo id="ga-origen" etiqueta="Origen">
            <select id="ga-origen" value={filtros.origen} onChange={cambiar("origen")}>
              <option value="">Todos</option>
              {Object.entries(ORIGENES).map(([codigo, o]) => (
                <option key={codigo} value={codigo}>
                  {o.texto}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="ga-categoria" etiqueta="Categoría">
            <select id="ga-categoria" value={filtros.categoriaGastoId} onChange={cambiar("categoriaGastoId")}>
              <option value="">Todas</option>
              {opciones.categorias.map((c) => (
                <option key={c.categoriaGastoId} value={c.categoriaGastoId}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="ga-proveedor" etiqueta="Proveedor">
            <select id="ga-proveedor" value={filtros.proveedorId} onChange={cambiar("proveedorId")}>
              <option value="">Todos</option>
              {opciones.proveedores.map((p) => (
                <option key={p.proveedorId} value={p.proveedorId}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="ga-estado" etiqueta="Estado">
            <select id="ga-estado" value={filtros.estado} onChange={cambiar("estado")}>
              <option value="">Todos</option>
              {Object.entries(ESTADOS).map(([codigo, e]) => (
                <option key={codigo} value={codigo}>
                  {e.texto}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="ga-texto" etiqueta="Descripción o número">
            <input id="ga-texto" value={filtros.texto} maxLength={100} onChange={cambiar("texto")} />
          </Campo>
          <div className="filtros-acciones">
            <Boton type="submit" icono={Search}>
              Buscar
            </Boton>
          </div>
        </form>
      </Tarjeta>

      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      <MensajeError error={error} />

      {listado && (
        <Tarjeta
          titulo="Egresos"
          subtitulo={`${listado.totalFilas} ${listado.totalFilas === 1 ? "egreso" : "egresos"}`}
          sinRelleno
        >
          {listado.truncado && (
            <Alerta tipo="aviso" className="egr-aviso-tope">
              Mostrando {listado.items.length} de {listado.totalFilas}; ajuste los filtros.
            </Alerta>
          )}
          <Tabla etiqueta="Egresos" hayFilas={listado.items.length > 0} vacia="No hay egresos con esos filtros.">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Origen</th>
                <th>Categoría</th>
                <th>Descripción</th>
                <th>Proveedor · documento</th>
                <th className="numero">Monto</th>
                <th>Estado</th>
                <th className="centro">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {listado.items.map((g) => (
                <tr key={g.egresoId} className={g.estado === "ANULADO" ? "egr-inactivo" : ""}>
                  <td className="nowrap">{fecha(g.fecha)}</td>
                  <td>
                    <Etiqueta mapa={ORIGENES} codigo={g.origen} />
                    {g.origenReferencia && <div className="suave">{g.origenReferencia}</div>}
                  </td>
                  <td>{g.categoria}</td>
                  <td>
                    {g.descripcion}
                    {g.comprobante && (
                      <span className="suave" title={`Comprobante: ${g.comprobante.nombreArchivo}`}>
                        {" "}
                        <Paperclip size={14} aria-label="Con comprobante" />
                      </span>
                    )}
                  </td>
                  <td>
                    {g.proveedor ?? vacio}
                    {g.numeroDocumento && <div className="suave">{g.numeroDocumento}</div>}
                  </td>
                  <td className="numero nowrap">{valor(g.monto)}</td>
                  <td>
                    <Etiqueta mapa={ESTADOS} codigo={g.estado} />
                  </td>
                  <td className="centro nowrap">
                    <Boton tamano="chico" variante="fantasma" icono={Eye} soloIcono onClick={() => verDetalle(g.egresoId)}>
                      {`Ver el egreso ${g.descripcion}`}
                    </Boton>
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}

      {modal?.tipo === "nuevo" && (
        <FormularioGasto
          hoy={hoy}
          ultimoMesCerrado={ultimoMesCerrado}
          opciones={opciones}
          alCerrar={() => setModal(null)}
          alGuardar={(g) => actualizado(g.egresoId, `Gasto registrado: ${g.descripcion}.`)}
        />
      )}
      {modal?.tipo === "editar" && (
        <FormularioGasto
          hoy={hoy}
          ultimoMesCerrado={ultimoMesCerrado}
          opciones={opciones}
          gasto={modal.gasto}
          alCerrar={() => setModal({ tipo: "detalle", gasto: modal.gasto })}
          alGuardar={(g) => actualizado(g.egresoId, "Gasto actualizado.")}
        />
      )}
      {modal?.tipo === "detalle" && (
        <DetalleGasto
          gasto={modal.gasto}
          alAccion={(tipo) => setModal({ tipo, gasto: modal.gasto })}
          alCerrar={() => setModal(null)}
        />
      )}
      {modal?.tipo === "comprobante" && (
        <SubirComprobante
          gasto={modal.gasto}
          alCerrar={() => setModal({ tipo: "detalle", gasto: modal.gasto })}
          alGuardar={(g) => actualizado(g.egresoId, "Comprobante guardado.")}
        />
      )}
      {modal?.tipo === "anular" && (
        <Anular
          titulo={`Anular el gasto: ${modal.gasto.descripcion}`}
          descripcion="El gasto queda anulado con su motivo; sus comprobantes se conservan."
          anular={(motivo) => api.anular(modal.gasto.egresoId, motivo)}
          alCerrar={() => setModal({ tipo: "detalle", gasto: modal.gasto })}
          alAnulado={() => actualizado(modal.gasto.egresoId, "Gasto anulado.")}
        />
      )}
    </Pagina>
  );
}

function DetalleGasto({ gasto, alAccion, alCerrar }) {
  const { puede } = useSesion();
  const [error, setError] = useState(null);
  const edicion = edicionDeGasto(gasto);
  const editar = edicion.descripcion && puede(P, "EDITAR");
  const deCaja = esDeCaja(gasto);
  const anular = gasto.origen === "MANUAL" && !deCaja && gasto.estado === "VIGENTE" && !gasto.mesCerrado && puede(P, "ANULAR");

  const abrir = (accion, c) => async () => {
    setError(null);
    try {
      await accion(c);
    } catch (err) {
      setError(err);
    }
  };

  return (
    <Modal
      titulo={`Egreso · ${gasto.descripcion}`}
      alCerrar={alCerrar}
      ancho="ancho"
      pie={
        <>
          {anular && (
            <Boton variante="peligro" icono={Ban} onClick={() => alAccion("anular")}>
              Anular gasto
            </Boton>
          )}
          {editar && (
            <Boton icono={FileUp} onClick={() => alAccion("comprobante")}>
              {gasto.comprobante ? "Reemplazar comprobante" : "Agregar comprobante"}
            </Boton>
          )}
          {editar && (
            <Boton icono={Pencil} onClick={() => alAccion("editar")}>
              Editar
            </Boton>
          )}
          <Boton variante="primario" onClick={alCerrar}>
            Cerrar
          </Boton>
        </>
      }
    >
      <MensajeError error={error} />
      <dl className="egr-datos">
        <dt>Fecha</dt>
        <dd>{fecha(gasto.fecha)}</dd>
        <dt>Origen</dt>
        <dd>
          <Etiqueta mapa={ORIGENES} codigo={gasto.origen} />
          {gasto.origenReferencia && <span className="suave"> · {gasto.origenReferencia}</span>}
        </dd>
        <dt>Categoría</dt>
        <dd>{gasto.categoria}</dd>
        <dt>Monto</dt>
        <dd>
          <strong>{valor(gasto.monto)}</strong>
        </dd>
        <dt>Proveedor</dt>
        <dd>{gasto.proveedor ?? vacio}</dd>
        <dt>Número de documento</dt>
        <dd>{gasto.numeroDocumento ?? vacio}</dd>
        <dt>Estado</dt>
        <dd>
          <Etiqueta mapa={ESTADOS} codigo={gasto.estado} />
          {gasto.mesCerrado && <span className="suave"> · mes cerrado</span>}
        </dd>
        <dt>Registró</dt>
        <dd>
          {gasto.usuario} <span className="suave">· {fechaHora(gasto.fechaCreacion)}</span>
        </dd>
        {gasto.fechaModificacion && (
          <>
            <dt>Modificó</dt>
            <dd>
              {gasto.usuarioModificacion} <span className="suave">· {fechaHora(gasto.fechaModificacion)}</span>
            </dd>
          </>
        )}
        {gasto.estado === "ANULADO" && (
          <>
            <dt>Anuló</dt>
            <dd>
              {gasto.usuarioAnulacion} <span className="suave">· {fechaHora(gasto.fechaAnulacion)}</span>
            </dd>
            <dt>Motivo</dt>
            <dd>{gasto.motivoAnulacion}</dd>
          </>
        )}
      </dl>
      {gasto.origen !== "MANUAL" && (
        <Alerta tipo="info">Este egreso se maneja desde su origen (compra, factura o consumo): aquí solo se consulta.</Alerta>
      )}
      {deCaja && gasto.estado === "VIGENTE" && (
        <Alerta tipo="info">
          Este gasto salió del efectivo de una caja ({gasto.origenReferencia}): la fecha y el monto no cambian aquí, y se anula
          anulando la salida en Caja (FAC-05).
        </Alerta>
      )}
      {gasto.origen === "MANUAL" && !deCaja && edicion.descripcion && !edicion.fechaMonto && (
        <Alerta tipo="info">
          {gasto.mesCerrado
            ? "El mes del gasto está cerrado: solo se cambian la descripción y el comprobante."
            : "La fecha y el monto solo se editan en un gasto del mes en curso."}
        </Alerta>
      )}
      {gasto.origen === "MANUAL" && (
        <Tabla etiqueta="Comprobantes" hayFilas={(gasto.historial ?? []).length > 0} vacia="El gasto no tiene comprobante.">
          <thead>
            <tr>
              <th>Comprobante</th>
              <th>Tipo</th>
              <th>Subió</th>
              <th>Estado</th>
              <th className="centro">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {(gasto.historial ?? []).map((c) => (
              <tr key={c.comprobanteId} className={c.vigente ? "" : "egr-inactivo"}>
                <td>
                  <strong>{c.nombreArchivo}</strong>
                </td>
                <td>{tipoDeArchivo(c.tipoMime)}</td>
                <td>
                  {c.usuario} <span className="suave">· {fechaHora(c.fechaCreacion)}</span>
                </td>
                <td>
                  {c.vigente ? (
                    <span className="etiqueta etiqueta-exito">Vigente</span>
                  ) : (
                    <span className="suave">
                      Reemplazado · {c.usuarioReemplazo} · {fechaHora(c.fechaReemplazo)}
                    </span>
                  )}
                </td>
                <td className="centro nowrap">
                  <div className="grupo-botones">
                    <Boton tamano="chico" icono={Eye} onClick={abrir(verComprobante, c)}>
                      Ver
                    </Boton>
                    <Boton tamano="chico" icono={Download} soloIcono onClick={abrir(descargarComprobante, c)}>
                      {`Descargar ${c.nombreArchivo}`}
                    </Boton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}
    </Modal>
  );
}

function SubirComprobante({ gasto, alCerrar, alGuardar }) {
  const [archivo, setArchivo] = useState(null);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const errorArchivo = archivo ? errorDeComprobante(archivo) : null;

  async function subir(e) {
    e.preventDefault();
    if (!archivo || errorArchivo) return;
    setError(null);
    setEnviando(true);
    try {
      alGuardar(await api.comprobante(gasto.egresoId, archivo));
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={gasto.comprobante ? "Reemplazar comprobante" : "Agregar comprobante"} alCerrar={alCerrar}>
      <form className="formulario" noValidate onSubmit={subir}>
        {gasto.comprobante && (
          <Alerta tipo="info">El comprobante actual ({gasto.comprobante.nombreArchivo}) se conserva como reemplazado.</Alerta>
        )}
        <Campo id="ga-comprobante" etiqueta="Archivo (PDF, JPG o PNG, hasta 10 MB)" error={errorArchivo}>
          <input
            id="ga-comprobante"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
          />
        </Campo>
        <MensajeError error={error} />
        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={!archivo || Boolean(errorArchivo) || enviando}>
            {enviando ? "Guardando…" : "Guardar comprobante"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
