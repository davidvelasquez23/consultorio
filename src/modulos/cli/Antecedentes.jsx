import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { antecedentes as api } from "../../services/cli.js";
import { fechaCorta } from "../cfg/cfg.js";
import { deshabilitadoSiInactivo } from "../pac/pac.js";
import { agruparAntecedentes, TIPOS_ANTECEDENTE } from "./cli.js";

const P = "CLI-01";

// CLI-01 Antecedentes: alergias, enfermedades crónicas, cirugías y medicamentos. No se borran: se
// marcan como no vigentes. La lista la carga el expediente (también alimenta la alerta de alergias).
export default function Antecedentes({ paciente, antecedentes, alCambiarAntecedentes }) {
  const { puede } = useSesion();
  const [formulario, setFormulario] = useState(null); // { item } (null = nuevo)
  const [aviso, setAviso] = useState(null);

  if (!antecedentes) return <div className="cargando">Cargando…</div>;
  const grupos = agruparAntecedentes(antecedentes);
  const editar = puede(P, "EDITAR");

  return (
    <>
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      <Tarjeta
        titulo="Antecedentes"
        subtitulo="Las alergias vigentes se muestran siempre al abrir el expediente."
        sinRelleno
        acciones={
          puede(P, "CREAR") && (
            // Fase 9D: a un paciente inactivo no se le agregan antecedentes (la base los rechaza); sí se editan
            <Boton
              variante="primario"
              icono={Plus}
              {...deshabilitadoSiInactivo(paciente)}
              onClick={() => setFormulario({ item: null })}
            >
              Nuevo antecedente
            </Boton>
          )
        }
      >
        <Tabla etiqueta="Antecedentes" hayFilas={grupos.length > 0} vacia="El paciente no tiene antecedentes registrados.">
          <thead>
            <tr>
              <th>Descripción</th>
              <th>Notas</th>
              <th>Estado</th>
              <th className="nowrap">Registrado</th>
              {editar && <th>Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {grupos.map((g) => [
              <tr key={g.codigo} className="fila-grupo">
                <th colSpan={editar ? 5 : 4}>{g.grupo}</th>
              </tr>,
              ...g.items.map((a) => (
                <tr key={a.antecedenteId} className={a.vigente ? "" : "cli-inactivo"}>
                  <td>
                    <strong>{a.descripcion}</strong>
                  </td>
                  <td>{a.notas ?? <span className="suave">—</span>}</td>
                  <td>
                    <span className={`etiqueta etiqueta-${a.vigente ? "exito" : "neutra"}`}>{a.vigente ? "Vigente" : "No vigente"}</span>
                  </td>
                  <td className="nowrap">{fechaCorta(a.fechaCreacion)}</td>
                  {editar && (
                    <td>
                      <Boton tamano="chico" icono={Pencil} onClick={() => setFormulario({ item: a })}>
                        Editar
                      </Boton>
                    </td>
                  )}
                </tr>
              )),
            ])}
          </tbody>
        </Tabla>
      </Tarjeta>

      {formulario && (
        <FormularioAntecedente
          pacienteId={paciente.pacienteId}
          item={formulario.item}
          alCerrar={() => setFormulario(null)}
          alGuardado={() => {
            setAviso(formulario.item ? "Cambios guardados." : "Antecedente registrado.");
            setFormulario(null);
            alCambiarAntecedentes();
          }}
        />
      )}
    </>
  );
}

function FormularioAntecedente({ pacienteId, item, alCerrar, alGuardado }) {
  const [d, setD] = useState({
    tipo: item?.tipo ?? "",
    descripcion: item?.descripcion ?? "",
    notas: item?.notas ?? "",
    vigente: item?.vigente ?? true,
  });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const cambiar = (campo, valor) => setD((x) => ({ ...x, [campo]: valor }));
  const valido = d.tipo && d.descripcion.trim();

  async function guardar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    const datos = { tipo: d.tipo, descripcion: d.descripcion.trim(), notas: d.notas.trim() || null };
    try {
      if (item) await api.editar(item.antecedenteId, { ...datos, vigente: d.vigente });
      else await api.crear({ ...datos, pacienteId });
      alGuardado();
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={item ? "Editar antecedente" : "Nuevo antecedente"} alCerrar={alCerrar}>
      <form className="formulario" noValidate onSubmit={guardar}>
        <Campo id="ant-tipo" etiqueta="Tipo">
          <select id="ant-tipo" value={d.tipo} onChange={(e) => cambiar("tipo", e.target.value)} autoFocus>
            <option value="">Seleccione…</option>
            {TIPOS_ANTECEDENTE.map((t) => (
              <option key={t.codigo} value={t.codigo}>
                {t.nombre}
              </option>
            ))}
          </select>
        </Campo>
        <Campo id="ant-descripcion" etiqueta="Descripción" ayuda={d.tipo === "ALERGIA" ? "Por ejemplo: Penicilina" : null}>
          <input id="ant-descripcion" value={d.descripcion} maxLength={300} onChange={(e) => cambiar("descripcion", e.target.value)} />
        </Campo>
        <Campo id="ant-notas" etiqueta="Notas (opcional)">
          <textarea id="ant-notas" rows={3} value={d.notas} maxLength={500} onChange={(e) => cambiar("notas", e.target.value)} />
        </Campo>
        {item && (
          <label className="cli-casilla">
            <input type="checkbox" checked={d.vigente} onChange={(e) => cambiar("vigente", e.target.checked)} />
            Vigente
          </label>
        )}
        <MensajeError error={error} />
        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={enviando || !valido}>
            {enviando ? "Guardando…" : "Guardar"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
