import { Ban, Eye, Printer, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { documentos as api } from "../../services/fac.js";
import { obtenerFechaSistema } from "../../services/sistema.js";
import DetalleDocumento, { EtiquetaEstado } from "./DetalleDocumento.jsx";
import {
  dinero,
  ESTADOS_DOCUMENTO,
  fechaHora,
  filtrosIniciales,
  FORMATOS,
  rangoInvalido,
  rutaReimpresion,
  TIPOS_DOCUMENTO,
} from "./fac.js";

const P = "FAC-03";

// FAC-03 Consulta y reimpresión: documentos de la sucursal activa por número, fechas (por omisión, el mes en
// curso), paciente o cliente, estado y tipo, con tope. La reimpresión siempre es COPIA, en matricial o carta,
// y queda en la bitácora. "Anular" lleva a FAC-04 con el documento.
export default function Consulta() {
  const { puede } = useSesion();
  const navegar = useNavigate();
  const [filtros, setFiltros] = useState(null);
  const [listado, setListado] = useState(null);
  const [detalle, setDetalle] = useState(null);
  const [error, setError] = useState(null);

  const buscar = useCallback((f) => {
    setError(null);
    return api.listar(f).then(setListado).catch(setError);
  }, []);

  useEffect(() => {
    obtenerFechaSistema()
      .then((s) => {
        const f = filtrosIniciales(s.hoy);
        setFiltros(f);
        return buscar(f);
      })
      .catch(setError);
  }, [buscar]);

  const cambiar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });

  async function verDetalle(id) {
    setError(null);
    try {
      setDetalle(await api.obtener(id));
    } catch (err) {
      setError(err);
    }
  }

  const invalido = filtros ? rangoInvalido(filtros) : false;

  return (
    <Pagina>
      {filtros && (
        <Tarjeta>
          <form
            className="filtros"
            onSubmit={(e) => {
              e.preventDefault();
              buscar(filtros);
            }}
          >
            <Campo id="dc-numero" etiqueta="Número">
              <input id="dc-numero" value={filtros.numero} maxLength={25} onChange={cambiar("numero")} />
            </Campo>
            <Campo id="dc-desde" etiqueta="Desde">
              <input id="dc-desde" type="date" value={filtros.desde} onChange={cambiar("desde")} />
            </Campo>
            <Campo id="dc-hasta" etiqueta="Hasta" error={invalido ? "No puede ser anterior a Desde." : null}>
              <input id="dc-hasta" type="date" value={filtros.hasta} onChange={cambiar("hasta")} />
            </Campo>
            <Campo id="dc-cliente" etiqueta="Paciente o cliente">
              <input id="dc-cliente" value={filtros.cliente} maxLength={100} onChange={cambiar("cliente")} />
            </Campo>
            <Campo id="dc-tipo" etiqueta="Tipo">
              <select id="dc-tipo" value={filtros.tipo} onChange={cambiar("tipo")}>
                <option value="">Todos</option>
                {Object.entries(TIPOS_DOCUMENTO).map(([codigo, texto]) => (
                  <option key={codigo} value={codigo}>
                    {texto}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo id="dc-estado" etiqueta="Estado">
              <select id="dc-estado" value={filtros.estado} onChange={cambiar("estado")}>
                <option value="">Todos</option>
                {Object.entries(ESTADOS_DOCUMENTO).map(([codigo, e]) => (
                  <option key={codigo} value={codigo}>
                    {e.texto}
                  </option>
                ))}
              </select>
            </Campo>
            <div className="filtros-acciones">
              <Boton type="submit" icono={Search} disabled={invalido}>
                Buscar
              </Boton>
            </div>
          </form>
        </Tarjeta>
      )}

      <MensajeError error={error} />

      {listado && (
        <Tarjeta
          titulo="Documentos"
          subtitulo={`${listado.totalFilas} ${listado.totalFilas === 1 ? "documento" : "documentos"}`}
          sinRelleno
        >
          {listado.truncado && (
            <Alerta tipo="aviso" className="fac-aviso-tope">
              Mostrando {listado.items.length} de {listado.totalFilas}; ajuste los filtros.
            </Alerta>
          )}
          <Tabla etiqueta="Documentos" hayFilas={listado.items.length > 0} vacia="No hay documentos con esos filtros.">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Tipo</th>
                <th>Número</th>
                <th>Cliente</th>
                <th>Paciente</th>
                <th className="numero">Total</th>
                <th>Estado</th>
                <th>Emitió</th>
                <th className="centro">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {listado.items.map((d) => (
                <tr key={d.documentoId}>
                  <td className="nowrap">{fechaHora(d.fecha)}</td>
                  <td>{TIPOS_DOCUMENTO[d.tipo]}</td>
                  <td className="nowrap">
                    <strong>{d.numeroDocumento}</strong>
                  </td>
                  <td>{d.clienteNombre}</td>
                  <td>{d.pacienteNombre ?? <span className="suave">—</span>}</td>
                  <td className="numero nowrap">{dinero(d.total)}</td>
                  <td>
                    <EtiquetaEstado estado={d.estado} />
                  </td>
                  <td>{d.usuarioNombre}</td>
                  <td className="centro nowrap">
                    <Boton tamano="chico" variante="fantasma" icono={Eye} soloIcono onClick={() => verDetalle(d.documentoId)}>
                      {`Ver ${TIPOS_DOCUMENTO[d.tipo]} ${d.numeroDocumento}`}
                    </Boton>
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}

      {detalle && (
        <Modal
          titulo={`${TIPOS_DOCUMENTO[detalle.tipo]} ${detalle.numeroDocumento}`}
          alCerrar={() => setDetalle(null)}
          ancho="ancho"
          pie={
            <>
              {puede(P, "IMPRIMIR") &&
                FORMATOS.map((f) => (
                  <Boton
                    key={f.codigo}
                    icono={Printer}
                    onClick={() => window.open(rutaReimpresion(detalle.documentoId, f.codigo), "_blank")}
                  >
                    Copia {f.nombre.toLowerCase()}
                  </Boton>
                ))}
              {puede("FAC-04", "ANULAR") && detalle.estado === "VIGENTE" && (
                <Boton variante="peligro" icono={Ban} onClick={() => navegar(`/fac/FAC-04?id=${detalle.documentoId}`)}>
                  Anular
                </Boton>
              )}
              <Boton variante="primario" onClick={() => setDetalle(null)}>
                Cerrar
              </Boton>
            </>
          }
        >
          <DetalleDocumento d={detalle} />
        </Modal>
      )}
    </Pagina>
  );
}
