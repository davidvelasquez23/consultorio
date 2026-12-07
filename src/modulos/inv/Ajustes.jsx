import { Eye, Plus, Printer, Search } from "lucide-react";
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
import { ajustes as api, inventario } from "../../services/inv.js";
import FormularioAjuste from "./FormularioAjuste.jsx";
import { abrirImpresion, cantidad, cantidadConSigno, costo, fechaHora, numeroAjuste, valor } from "./inv.js";

const P = "INV-03";
const vacio = <span className="suave">—</span>;

// INV-03 Ajustes de la sucursal de la sesión: lista, detalle, nuevo ajuste e impresión. Los ajustes no
// se editan ni se anulan; un error se corrige con otro ajuste.
export default function Ajustes() {
  const { puede } = useSesion();
  const [motivos, setMotivos] = useState([]);
  const [filtros, setFiltros] = useState({ desde: "", hasta: "", motivo: "" });
  const [listado, setListado] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [modal, setModal] = useState(null); // { tipo: "nuevo" } | { tipo: "detalle", ajuste }

  const buscar = useCallback((f) => {
    setError(null);
    return api.listar(f).then(setListado).catch(setError);
  }, []);

  useEffect(() => {
    inventario
      .opciones()
      .then((o) => setMotivos(o.motivos))
      .catch(setError);
    api.listar({}).then(setListado).catch(setError);
  }, []);

  const cambiar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });

  async function verDetalle(id) {
    setError(null);
    try {
      setModal({ tipo: "detalle", ajuste: await api.obtener(id) });
    } catch (err) {
      setError(err);
    }
  }

  function alGuardar(ajuste) {
    setModal({ tipo: "detalle", ajuste });
    setAviso(`Ajuste ${numeroAjuste(ajuste.numero)} registrado.`);
    buscar(filtros);
  }

  return (
    <Pagina
      acciones={
        puede(P, "CREAR") && (
          <Boton variante="primario" icono={Plus} onClick={() => setModal({ tipo: "nuevo" })}>
            Nuevo ajuste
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
          <Campo id="aj-desde" etiqueta="Desde">
            <input id="aj-desde" type="date" value={filtros.desde} onChange={cambiar("desde")} />
          </Campo>
          <Campo id="aj-hasta" etiqueta="Hasta">
            <input id="aj-hasta" type="date" value={filtros.hasta} onChange={cambiar("hasta")} />
          </Campo>
          <Campo id="aj-motivo" etiqueta="Motivo">
            <select id="aj-motivo" value={filtros.motivo} onChange={cambiar("motivo")}>
              <option value="">Todos</option>
              {motivos.map((m) => (
                <option key={m.codigo} value={m.codigo}>
                  {m.nombre}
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
      </Tarjeta>

      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      <MensajeError error={error} />

      {listado && (
        <Tarjeta
          titulo="Ajustes"
          subtitulo={`${listado.totalFilas} ${listado.totalFilas === 1 ? "ajuste" : "ajustes"}`}
          sinRelleno
        >
          {listado.truncado && (
            <Alerta tipo="aviso" className="inv-aviso-tope">
              Mostrando {listado.items.length} de {listado.totalFilas}; ajuste los filtros.
            </Alerta>
          )}
          <Tabla etiqueta="Ajustes" hayFilas={listado.items.length > 0} vacia="No hay ajustes con esos filtros.">
            <thead>
              <tr>
                <th>Número</th>
                <th>Fecha</th>
                <th>Motivo</th>
                <th className="numero">Artículos</th>
                <th className="numero">Suman</th>
                <th className="numero">Restan</th>
                <th className="numero">Valor</th>
                <th>Usuario</th>
                <th className="centro">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {listado.items.map((a) => (
                <tr key={a.ajusteId}>
                  <td className="nowrap">
                    <strong>{numeroAjuste(a.numero)}</strong>
                  </td>
                  <td className="nowrap">{fechaHora(a.fecha)}</td>
                  <td>
                    {a.motivoNombre}
                    {a.observacion && <div className="suave inv-observacion">{a.observacion}</div>}
                  </td>
                  <td className="numero">{cantidad(a.lineas)}</td>
                  <td className="numero">{a.unidadesSuman ? cantidadConSigno(a.unidadesSuman) : vacio}</td>
                  <td className="numero">{a.unidadesRestan ? cantidadConSigno(-a.unidadesRestan) : vacio}</td>
                  <td className="numero nowrap">{valor(a.valor)}</td>
                  <td>{a.usuario}</td>
                  <td className="centro nowrap">
                    <Boton tamano="chico" variante="fantasma" icono={Eye} soloIcono onClick={() => verDetalle(a.ajusteId)}>
                      {`Ver el ajuste ${numeroAjuste(a.numero)}`}
                    </Boton>
                    {puede(P, "IMPRIMIR") && (
                      <Boton
                        tamano="chico"
                        variante="fantasma"
                        icono={Printer}
                        soloIcono
                        onClick={() => abrirImpresion("ajuste", a.ajusteId)}
                      >
                        {`Imprimir el ajuste ${numeroAjuste(a.numero)}`}
                      </Boton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}

      {modal?.tipo === "nuevo" && (
        <FormularioAjuste motivos={motivos} alCerrar={() => setModal(null)} alGuardar={alGuardar} />
      )}
      {modal?.tipo === "detalle" && (
        <DetalleAjuste ajuste={modal.ajuste} imprimir={puede(P, "IMPRIMIR")} alCerrar={() => setModal(null)} />
      )}
    </Pagina>
  );
}

function DetalleAjuste({ ajuste, imprimir, alCerrar }) {
  return (
    <Modal
      titulo={`Ajuste ${numeroAjuste(ajuste.numero)}`}
      alCerrar={alCerrar}
      ancho="ancho"
      pie={
        <>
          {imprimir && (
            <Boton icono={Printer} onClick={() => abrirImpresion("ajuste", ajuste.ajusteId)}>
              Imprimir
            </Boton>
          )}
          <Boton variante="primario" onClick={alCerrar}>
            Cerrar
          </Boton>
        </>
      }
    >
      <dl className="inv-datos">
        <dt>Fecha</dt>
        <dd>{fechaHora(ajuste.fecha)}</dd>
        <dt>Motivo</dt>
        <dd>{ajuste.motivoNombre}</dd>
        <dt>Registró</dt>
        <dd>{ajuste.usuario}</dd>
        {ajuste.observacion && (
          <>
            <dt>Observación</dt>
            <dd>{ajuste.observacion}</dd>
          </>
        )}
      </dl>
      <Tabla etiqueta="Líneas del ajuste" hayFilas={(ajuste.detalle ?? []).length > 0}>
        <thead>
          <tr>
            <th>Artículo</th>
            <th className="numero">Cantidad</th>
            <th className="numero">Costo</th>
            <th className="numero">Valor</th>
            <th className="numero">Existencia que dejó</th>
          </tr>
        </thead>
        <tbody>
          {(ajuste.detalle ?? []).map((l) => (
            <tr key={l.orden}>
              <td>
                {l.codigo && <span className="suave">{l.codigo} · </span>}
                <strong>{l.nombre}</strong>
                {l.presentacion && <span className="suave"> · {l.presentacion}</span>}
              </td>
              <td className="numero">
                <strong>{cantidadConSigno(l.cantidad)}</strong>
              </td>
              <td className="numero nowrap">{costo(l.costoUnitario)}</td>
              <td className="numero nowrap">{valor(l.valor)}</td>
              <td className="numero">{l.existenciaResultante === null ? vacio : cantidad(l.existenciaResultante)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan={3}>Total</th>
            <th className="numero nowrap">{valor(ajuste.valor)}</th>
            <th />
          </tr>
        </tfoot>
      </Tabla>
    </Modal>
  );
}
