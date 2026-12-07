import { Ban, Eye, Printer } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { recetas as api } from "../../services/cli.js";
import Anular from "./Anular.jsx";
import { abrirImpresion, ESTADOS_DOCUMENTO, fechaHora } from "./cli.js";

const P = "CLI-03";
const vacio = <span className="suave">—</span>;

// CLI-03 Recetas del paciente: lista, reimprime y anula con motivo. La receta no se edita; se crea
// desde la atención (CLI-02). Una anulada no se imprime.
export default function Recetas({ paciente }) {
  const { puede } = useSesion();
  const [listado, setListado] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [modal, setModal] = useState(null); // { tipo: "detalle" | "anular", receta }

  const cargar = useCallback(
    () =>
      api
        .listar({ pacienteId: paciente.pacienteId })
        .then((l) => {
          setListado(l);
          setError(null);
        })
        .catch(setError),
    [paciente.pacienteId]
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  if (!listado) return error ? <MensajeError error={error} /> : <div className="cargando">Cargando…</div>;

  return (
    <>
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      <MensajeError error={error} />
      {listado.truncado && (
        <Alerta tipo="aviso">
          Mostrando las {listado.items.length} recetas más recientes de {listado.totalFilas}.
        </Alerta>
      )}
      <Tarjeta titulo="Recetas" subtitulo="Se crean desde la atención. Para corregir una, anúlela y haga otra." sinRelleno>
        <Tabla etiqueta="Recetas" hayFilas={listado.items.length > 0} vacia="El paciente no tiene recetas.">
          <thead>
            <tr>
              <th className="nowrap">N.º</th>
              <th className="nowrap">Fecha</th>
              <th>Médico</th>
              <th>Medicamentos</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {listado.items.map((r) => (
              <tr key={r.recetaId}>
                <td className="nowrap">{r.numero}</td>
                <td className="nowrap">{fechaHora(r.fecha)}</td>
                <td>{r.medicoNombre}</td>
                <td>{r.lineas.map((l) => l.medicamento).join(", ")}</td>
                <td>
                  <span className={`etiqueta etiqueta-${ESTADOS_DOCUMENTO[r.estado].tipo}`}>{ESTADOS_DOCUMENTO[r.estado].texto}</span>
                </td>
                <td>
                  <div className="grupo-botones cli-acciones">
                    <Boton tamano="chico" icono={Eye} onClick={() => setModal({ tipo: "detalle", receta: r })}>
                      Ver
                    </Boton>
                    {r.estado === "VIGENTE" && puede(P, "IMPRIMIR") && (
                      <Boton tamano="chico" icono={Printer} onClick={() => abrirImpresion("receta", r.recetaId)}>
                        Imprimir
                      </Boton>
                    )}
                    {r.estado === "VIGENTE" && puede(P, "ANULAR") && (
                      <Boton tamano="chico" variante="peligro" icono={Ban} onClick={() => setModal({ tipo: "anular", receta: r })}>
                        Anular
                      </Boton>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      </Tarjeta>

      {modal?.tipo === "detalle" && <DetalleReceta receta={modal.receta} alCerrar={() => setModal(null)} />}
      {modal?.tipo === "anular" && (
        <Anular
          titulo={`Anular receta n.º ${modal.receta.numero}`}
          descripcion="La receta anulada queda en el expediente con su motivo y ya no se imprime."
          anular={(motivo) => api.anular(modal.receta.recetaId, motivo)}
          alCerrar={() => setModal(null)}
          alAnulado={() => {
            setAviso(`Receta n.º ${modal.receta.numero} anulada.`);
            setModal(null);
            cargar();
          }}
        />
      )}
    </>
  );
}

function DetalleReceta({ receta: r, alCerrar }) {
  return (
    <Modal titulo={`Receta n.º ${r.numero}`} alCerrar={alCerrar} ancho="ancho" pie={<Boton onClick={alCerrar}>Cerrar</Boton>}>
      <p className="suave">
        {fechaHora(r.fecha)} · {r.medicoNombre} ·{" "}
        <span className={`etiqueta etiqueta-${ESTADOS_DOCUMENTO[r.estado].tipo}`}>{ESTADOS_DOCUMENTO[r.estado].texto}</span>
      </p>
      {r.estado === "ANULADA" && (
        <Alerta tipo="aviso">
          Anulada el {fechaHora(r.fechaAnulacion)}: {r.motivoAnulacion}
        </Alerta>
      )}
      <Tabla etiqueta="Medicamentos de la receta">
        <thead>
          <tr>
            <th>Medicamento</th>
            <th>Indicaciones</th>
            <th>Duración</th>
            <th className="centro">Cantidad</th>
          </tr>
        </thead>
        <tbody>
          {r.lineas.map((l) => (
            <tr key={l.orden}>
              <td>
                <strong>{l.medicamento}</strong>
                {l.presentacion && <div className="suave">{l.presentacion}</div>}
              </td>
              <td>{l.indicaciones}</td>
              <td>{l.duracion ?? vacio}</td>
              <td className="centro">{l.cantidad ?? vacio}</td>
            </tr>
          ))}
        </tbody>
      </Tabla>
    </Modal>
  );
}
