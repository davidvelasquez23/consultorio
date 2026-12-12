import { Search, Trash2, X } from "lucide-react";
import { useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import { consumos as api } from "../../services/egr.js";
import {
  cantidad,
  costo,
  erroresDeConsumo,
  fechaHora,
  limpiarCantidadConsumo,
  lineaDeConsumo,
  lineasDeConsumoParaEnviar,
  MAX_OBSERVACION,
  valor,
  valorDeConsumo,
} from "./egr.js";

// Búsqueda de pacientes (formulario y filtro de EGR-02). alElegir({ pacienteId, nombre }).
// todos: también inactivos (el filtro del listado); para registrar, solo activos (Fase 9D).
export function BuscarPaciente({ id, etiqueta = "Paciente", alElegir, todos = false }) {
  const [texto, setTexto] = useState("");
  const [encontrados, setEncontrados] = useState(null);
  const [error, setError] = useState(null);

  function buscar() {
    setError(null);
    api.pacientes(texto, todos).then(setEncontrados).catch(setError);
  }

  return (
    <div>
      <div className="egr-buscar">
        <Campo id={id} etiqueta={etiqueta}>
          <input
            id={id}
            value={texto}
            maxLength={100}
            placeholder="Nombre o identificación"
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
      <MensajeError error={error} />
      {encontrados && (
        <div className="egr-resultados" role="list">
          {encontrados.items.length === 0 && <p className="suave">No hay pacientes con ese texto.</p>}
          {encontrados.items.map((p) => (
            <button
              key={p.pacienteId}
              type="button"
              role="listitem"
              className="egr-resultado"
              onClick={() => {
                alElegir({ pacienteId: p.pacienteId, nombre: p.nombre });
                setEncontrados(null);
                setTexto("");
              }}
            >
              <strong>{p.nombre}</strong>
              {!p.activo && <span className="etiqueta etiqueta-neutra">Inactivo</span>}
              {p.identificacion && <span className="suave nowrap">{p.identificacion}</span>}
            </button>
          ))}
          {encontrados.truncado && (
            <p className="suave">
              Mostrando {encontrados.items.length} de {encontrados.totalFilas}; escriba más del nombre.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// EGR-02 · CREAR: insumos usados en la sucursal de la sesión, con la fecha de hoy. Paciente y atención
// opcionales (desde "Insumos usados" de CLI-02 llegan los dos). Hasta 100 artículos; sin existencia suficiente
// se rechaza. Se valora al costo promedio del momento y, si el valor es mayor que 0, genera su egreso.
export default function FormularioConsumo({ atencion = null, alCerrar, alGuardar }) {
  const [paciente, setPaciente] = useState(
    atencion ? { pacienteId: atencion.pacienteId, nombre: atencion.paciente } : null
  );
  const [ligada, setLigada] = useState(atencion);
  const [observacion, setObservacion] = useState("");
  const [lineas, setLineas] = useState([]);
  const [texto, setTexto] = useState("");
  const [encontrados, setEncontrados] = useState(null);
  const [revisar, setRevisar] = useState(false);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const errores = erroresDeConsumo(lineas, observacion);
  const errorDe = (i) => errores.find((e) => e.indice === i)?.mensaje;
  const generales = errores.filter((e) => e.indice === null);
  const cambiar = (i, valorNuevo) => setLineas((ls) => ls.map((l, j) => (j === i ? { ...l, cantidad: valorNuevo } : l)));
  const quitar = (i) => setLineas((ls) => ls.filter((_, j) => j !== i));

  function buscar() {
    setError(null);
    api.articulos(texto).then(setEncontrados).catch(setError);
  }

  function tomar(a) {
    setLineas((ls) => (ls.some((l) => l.articuloId === a.articuloId) ? ls : [...ls, lineaDeConsumo(a)]));
    setEncontrados(null);
    setTexto("");
  }

  function quitarPaciente() {
    setPaciente(null);
    setLigada(null);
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
          pacienteId: paciente?.pacienteId ?? null,
          atencionId: ligada?.atencionId ?? null,
          observacion: observacion.trim() || null,
          lineas: lineasDeConsumoParaEnviar(lineas),
        })
      );
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={ligada ? "Insumos usados en la atención" : "Nuevo consumo interno"} alCerrar={alCerrar} ancho="ancho">
      <form className="formulario" noValidate onSubmit={guardar}>
        {paciente ? (
          <div className="egr-paciente">
            <span>
              Paciente: <strong>{paciente.nombre}</strong>
              {ligada && <span className="suave"> · atención del {fechaHora(ligada.fecha)}</span>}
            </span>
            <Boton tamano="chico" variante="fantasma" icono={X} onClick={quitarPaciente}>
              Quitar
            </Boton>
          </div>
        ) : (
          <BuscarPaciente id="co-f-paciente" etiqueta="Paciente (opcional)" alElegir={setPaciente} />
        )}

        <Campo id="co-f-observacion" etiqueta="Observación (opcional)">
          <textarea
            id="co-f-observacion"
            rows={2}
            maxLength={MAX_OBSERVACION}
            value={observacion}
            onChange={(e) => setObservacion(e.target.value)}
          />
        </Campo>

        <div className="egr-buscar">
          <Campo id="co-f-articulo" etiqueta="Agregar artículo">
            <input
              id="co-f-articulo"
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
          <div className="egr-resultados" role="list">
            {encontrados.items.length === 0 && (
              <p className="suave">No hay artículos activos con control de inventario con ese texto.</p>
            )}
            {encontrados.items.map((a) => (
              <button
                key={a.articuloId}
                type="button"
                role="listitem"
                className="egr-resultado"
                disabled={a.existencia <= 0}
                onClick={() => tomar(a)}
              >
                <span>
                  {a.codigo && <span className="suave">{a.codigo} · </span>}
                  <strong>{a.nombre}</strong>
                  {a.presentacion && <span className="suave"> · {a.presentacion}</span>}
                </span>
                <span className="suave nowrap">
                  {a.existencia > 0 ? `Existencia ${cantidad(a.existencia)}` : "Sin existencia"} · Costo {costo(a.costoPromedio)}
                </span>
              </button>
            ))}
            {encontrados.truncado && (
              <p className="suave">
                Mostrando {encontrados.items.length} de {encontrados.totalFilas}; escriba más del nombre.
              </p>
            )}
          </div>
        )}

        <Tabla etiqueta="Artículos del consumo" hayFilas={lineas.length > 0} vacia="Aún no hay artículos en el consumo.">
          <thead>
            <tr>
              <th>Artículo</th>
              <th className="numero">Existencia</th>
              <th className="numero">Costo promedio</th>
              <th className="numero">Cantidad</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {lineas.map((l, i) => {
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
                      className="egr-cantidad"
                      aria-label={`Cantidad de ${l.nombre}`}
                      aria-invalid={Boolean(mensaje)}
                      inputMode="numeric"
                      value={l.cantidad}
                      placeholder="0"
                      onChange={(e) => cambiar(i, limpiarCantidadConsumo(e.target.value))}
                    />
                  </td>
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
          <p className="egr-total">
            Valor estimado al costo: <strong>{valor(valorDeConsumo(lineas))}</strong>
            {valorDeConsumo(lineas) === 0 && <span className="suave"> · sin egreso</span>}
          </p>
        )}

        {revisar && generales.map((e) => <Alerta key={e.mensaje} tipo="error">{e.mensaje}</Alerta>)}
        <MensajeError error={error} />

        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={enviando}>
            {enviando ? "Guardando…" : "Registrar consumo"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
