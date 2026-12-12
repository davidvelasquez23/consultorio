import { Ban, Eye, Plus, Search, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { consumos as api } from "../../services/egr.js";
import { obtenerFechaSistema } from "../../services/sistema.js";
import Anular from "../cli/Anular.jsx";
import { avisoMesCerrado, mesCerrado } from "../cfg/cierre.js";
import { cantidad, costo, ESTADOS, fecha, fechaHora, numeroConsumo, valor } from "./egr.js";
import FormularioConsumo, { BuscarPaciente } from "./FormularioConsumo.jsx";

const P = "EGR-02";
const vacio = <span className="suave">—</span>;

function EtiquetaEstado({ estado }) {
  const e = ESTADOS[estado] ?? { texto: estado, tipo: "neutra" };
  return <span className={`etiqueta etiqueta-${e.tipo}`}>{e.texto}</span>;
}

// EGR-02 Consumo interno de la sucursal de la sesión: lista, detalle, nuevo consumo y anulación con motivo (que
// devuelve la existencia y anula su egreso). Desde CLI-02 · "Insumos usados" llega ?atencion=id y abre el
// formulario con el paciente y la atención.
export default function Consumos() {
  const { puede } = useSesion();
  const [params, setParams] = useSearchParams();
  const atencionId = Number(params.get("atencion")) || null;
  const [filtros, setFiltros] = useState({ desde: "", hasta: "", estado: "" });
  const [paciente, setPaciente] = useState(null); // filtro { pacienteId, nombre }
  const [listado, setListado] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [ultimoMesCerrado, setUltimoMesCerrado] = useState(null); // "yyyy-MM" o null
  // { tipo: "nuevo", atencion } | { tipo: "detalle", consumo } | { tipo: "anular", consumo }
  const [modal, setModal] = useState(null);

  const buscar = useCallback((f, p) => {
    setError(null);
    return api
      .listar({ ...f, pacienteId: p?.pacienteId })
      .then(setListado)
      .catch(setError);
  }, []);

  useEffect(() => {
    api.listar({}).then(setListado).catch(setError);
    obtenerFechaSistema()
      .then((f) => setUltimoMesCerrado(f.ultimoMesCerrado ?? null))
      .catch(setError);
  }, []);

  // "Insumos usados" de CLI-02: la atención trae al paciente.
  useEffect(() => {
    if (!atencionId || !puede(P, "CREAR")) return;
    api
      .atencion(atencionId)
      .then((a) => setModal({ tipo: "nuevo", atencion: a }))
      .catch(setError)
      .finally(() => setParams({}, { replace: true }));
  }, [atencionId, puede, setParams]);

  const cambiar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });

  async function verDetalle(id) {
    setError(null);
    try {
      setModal({ tipo: "detalle", consumo: await api.obtener(id) });
    } catch (err) {
      setError(err);
    }
  }

  function alGuardar(consumo) {
    setModal({ tipo: "detalle", consumo });
    setAviso(`${numeroConsumo(consumo.consumoId)} registrado.`);
    buscar(filtros, paciente);
  }

  async function alAnular(consumo) {
    setAviso(`${numeroConsumo(consumo.consumoId)} anulado.`);
    buscar(filtros, paciente);
    try {
      setModal({ tipo: "detalle", consumo: await api.obtener(consumo.consumoId) });
    } catch (err) {
      setModal(null);
      setError(err);
    }
  }

  return (
    <Pagina
      acciones={
        puede(P, "CREAR") && (
          <Boton variante="primario" icono={Plus} onClick={() => setModal({ tipo: "nuevo", atencion: null })}>
            Nuevo consumo
          </Boton>
        )
      }
    >
      <Tarjeta>
        <form
          className="filtros"
          onSubmit={(e) => {
            e.preventDefault();
            buscar(filtros, paciente);
          }}
        >
          <Campo id="cn-desde" etiqueta="Desde">
            <input id="cn-desde" type="date" value={filtros.desde} onChange={cambiar("desde")} />
          </Campo>
          <Campo id="cn-hasta" etiqueta="Hasta">
            <input id="cn-hasta" type="date" value={filtros.hasta} onChange={cambiar("hasta")} />
          </Campo>
          <Campo id="cn-estado" etiqueta="Estado">
            <select id="cn-estado" value={filtros.estado} onChange={cambiar("estado")}>
              <option value="">Todos</option>
              {Object.entries(ESTADOS).map(([codigo, e]) => (
                <option key={codigo} value={codigo}>
                  {e.texto}
                </option>
              ))}
            </select>
          </Campo>
          {paciente && (
            <div className="egr-paciente">
              <span>
                Paciente: <strong>{paciente.nombre}</strong>
              </span>
              <Boton tamano="chico" variante="fantasma" icono={X} onClick={() => setPaciente(null)}>
                Quitar
              </Boton>
            </div>
          )}
          <div className="filtros-acciones">
            <Boton type="submit" icono={Search}>
              Buscar
            </Boton>
          </div>
        </form>
        {!paciente && <BuscarPaciente id="cn-paciente" etiqueta="Filtrar por paciente" alElegir={setPaciente} todos />}
      </Tarjeta>

      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      <MensajeError error={error} />

      {listado && (
        <Tarjeta
          titulo="Consumos internos"
          subtitulo={`${listado.totalFilas} ${listado.totalFilas === 1 ? "consumo" : "consumos"}`}
          sinRelleno
        >
          {listado.truncado && (
            <Alerta tipo="aviso" className="egr-aviso-tope">
              Mostrando {listado.items.length} de {listado.totalFilas}; ajuste los filtros.
            </Alerta>
          )}
          <Tabla etiqueta="Consumos internos" hayFilas={listado.items.length > 0} vacia="No hay consumos con esos filtros.">
            <thead>
              <tr>
                <th>Consumo</th>
                <th>Fecha</th>
                <th>Paciente</th>
                <th className="numero">Artículos</th>
                <th className="numero">Unidades</th>
                <th className="numero">Valor al costo</th>
                <th>Estado</th>
                <th>Registró</th>
                <th className="centro">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {listado.items.map((c) => (
                <tr key={c.consumoId} className={c.estado === "ANULADO" ? "egr-inactivo" : ""}>
                  <td className="nowrap">
                    <strong>N.º {c.consumoId}</strong>
                  </td>
                  <td className="nowrap">{fecha(c.fecha)}</td>
                  <td>
                    {c.paciente ?? vacio}
                    {c.atencionId && <div className="suave">Atención del {fechaHora(c.atencionFecha)}</div>}
                  </td>
                  <td className="numero">{cantidad(c.lineas)}</td>
                  <td className="numero">{cantidad(c.unidades)}</td>
                  <td className="numero nowrap">{valor(c.total)}</td>
                  <td>
                    <EtiquetaEstado estado={c.estado} />
                  </td>
                  <td>{c.usuario}</td>
                  <td className="centro nowrap">
                    <Boton tamano="chico" variante="fantasma" icono={Eye} soloIcono onClick={() => verDetalle(c.consumoId)}>
                      {`Ver el ${numeroConsumo(c.consumoId)}`}
                    </Boton>
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}

      {modal?.tipo === "nuevo" && (
        <FormularioConsumo atencion={modal.atencion} alCerrar={() => setModal(null)} alGuardar={alGuardar} />
      )}
      {modal?.tipo === "detalle" && (
        <DetalleConsumo
          consumo={modal.consumo}
          cerrado={modal.consumo.estado === "VIGENTE" && mesCerrado(modal.consumo.fecha, ultimoMesCerrado)}
          anular={
            puede(P, "ANULAR") && modal.consumo.estado === "VIGENTE" && !mesCerrado(modal.consumo.fecha, ultimoMesCerrado)
          }
          alAnular={() => setModal({ tipo: "anular", consumo: modal.consumo })}
          alCerrar={() => setModal(null)}
        />
      )}
      {modal?.tipo === "anular" && (
        <Anular
          titulo={`Anular el ${numeroConsumo(modal.consumo.consumoId)}`}
          descripcion="Las unidades vuelven a la existencia de esta sucursal al costo de cada línea y se anula su egreso."
          anular={(motivo) => api.anular(modal.consumo.consumoId, motivo)}
          alCerrar={() => setModal({ tipo: "detalle", consumo: modal.consumo })}
          alAnulado={() => alAnular(modal.consumo)}
        />
      )}
    </Pagina>
  );
}

function DetalleConsumo({ consumo, cerrado, anular, alAnular, alCerrar }) {
  return (
    <Modal
      titulo={numeroConsumo(consumo.consumoId)}
      alCerrar={alCerrar}
      ancho="ancho"
      pie={
        <>
          {anular && (
            <Boton variante="peligro" icono={Ban} onClick={alAnular}>
              Anular consumo
            </Boton>
          )}
          <Boton variante="primario" onClick={alCerrar}>
            Cerrar
          </Boton>
        </>
      }
    >
      {cerrado && <Alerta tipo="info">{avisoMesCerrado(consumo.fecha, "el consumo no se puede anular.")}</Alerta>}
      <dl className="egr-datos">
        <dt>Fecha</dt>
        <dd>{fecha(consumo.fecha)}</dd>
        <dt>Paciente</dt>
        <dd>
          {consumo.paciente ?? vacio}
          {consumo.atencionId && <span className="suave"> · atención del {fechaHora(consumo.atencionFecha)}</span>}
        </dd>
        {consumo.observacion && (
          <>
            <dt>Observación</dt>
            <dd>{consumo.observacion}</dd>
          </>
        )}
        <dt>Estado</dt>
        <dd>
          <EtiquetaEstado estado={consumo.estado} />
        </dd>
        <dt>Egreso</dt>
        <dd>
          {consumo.egresoId
            ? `Consumo de insumos · ${consumo.egresoEstado === "ANULADO" ? "anulado" : "vigente"}`
            : "Sin egreso (valor en 0)"}
        </dd>
        <dt>Registró</dt>
        <dd>
          {consumo.usuario} <span className="suave">· {fechaHora(consumo.fechaCreacion)}</span>
        </dd>
        {consumo.estado === "ANULADO" && (
          <>
            <dt>Anuló</dt>
            <dd>
              {consumo.usuarioAnulacion} <span className="suave">· {fechaHora(consumo.fechaAnulacion)}</span>
            </dd>
            <dt>Motivo</dt>
            <dd>{consumo.motivoAnulacion}</dd>
          </>
        )}
      </dl>
      <Tabla etiqueta="Artículos del consumo" hayFilas={(consumo.detalle ?? []).length > 0}>
        <thead>
          <tr>
            <th>Artículo</th>
            <th className="numero">Cantidad</th>
            <th className="numero">Costo unitario</th>
            <th className="numero">Importe</th>
            <th className="numero">Existencia que dejó</th>
          </tr>
        </thead>
        <tbody>
          {(consumo.detalle ?? []).map((l) => (
            <tr key={l.articuloId}>
              <td>
                {l.codigo && <span className="suave">{l.codigo} · </span>}
                <strong>{l.nombre}</strong>
                {l.presentacion && <span className="suave"> · {l.presentacion}</span>}
              </td>
              <td className="numero">{cantidad(l.cantidad)}</td>
              <td className="numero nowrap">{costo(l.costoUnitario)}</td>
              <td className="numero nowrap">{valor(l.importe)}</td>
              <td className="numero">{l.existenciaResultante === null ? vacio : cantidad(l.existenciaResultante)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan={3}>Total al costo</th>
            <th className="numero nowrap">{valor(consumo.total)}</th>
            <th />
          </tr>
        </tfoot>
      </Tabla>
    </Modal>
  );
}
