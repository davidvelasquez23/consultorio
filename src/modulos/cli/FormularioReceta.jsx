import { Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import { recetas as api } from "../../services/cli.js";
import { erroresDeReceta, fechaHora, lineasParaEnviar, lineaVacia } from "./cli.js";

// CLI-03 · CREAR: receta de una atención. Cada línea se escribe o se toma de los artículos; con
// artículo, la base copia su nombre y presentación (F4B-3). La receta no se edita: se anula y se hace otra.
export default function FormularioReceta({ atencion, alCerrar, alGuardado }) {
  const [lineas, setLineas] = useState([lineaVacia()]);
  const [texto, setTexto] = useState("");
  const [articulos, setArticulos] = useState(null);
  const [revisar, setRevisar] = useState(false);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const errores = erroresDeReceta(lineas);
  const erroresDe = (i) => errores.filter((e) => e.indice === i).map((e) => e.mensaje);
  const cambiar = (i, campo, valor) => setLineas((ls) => ls.map((l, j) => (j === i ? { ...l, [campo]: valor } : l)));
  const quitar = (i) => setLineas((ls) => ls.filter((_, j) => j !== i));

  function buscar() {
    api
      .articulos(texto)
      .then(setArticulos)
      .catch(setError);
  }

  // Toma el artículo en la primera línea vacía o en una nueva.
  function tomar(a) {
    const linea = { articuloId: a.articuloId, medicamento: a.nombre, presentacion: a.presentacion ?? "" };
    setLineas((ls) => {
      const i = ls.findIndex((l) => !l.articuloId && !l.medicamento.trim() && !l.indicaciones.trim());
      return i >= 0 ? ls.map((l, j) => (j === i ? { ...l, ...linea } : l)) : [...ls, { ...lineaVacia(), ...linea }];
    });
    setArticulos(null);
    setTexto("");
  }

  async function guardar(e) {
    e.preventDefault();
    setRevisar(true);
    if (errores.length) return;
    setError(null);
    setEnviando(true);
    try {
      alGuardado(await api.crear({ atencionId: atencion.atencionId, lineas: lineasParaEnviar(lineas) }));
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo="Nueva receta" alCerrar={alCerrar} ancho="ancho">
      <form className="formulario" noValidate onSubmit={guardar}>
        <p className="suave">
          Atención del {fechaHora(atencion.fecha)} · {atencion.medicoNombre}
        </p>

        <div className="pac-buscar">
          <div className="pac-buscar-fila">
            <Campo id="rec-articulo" etiqueta="Tomar de los artículos (opcional)">
              <input
                id="rec-articulo"
                value={texto}
                maxLength={100}
                placeholder="Nombre del medicamento"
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
          {articulos && (
            <div className="pac-resultados" role="list">
              {articulos.items.length === 0 && <p className="suave">No hay artículos activos con ese nombre.</p>}
              {articulos.items.map((a) => (
                <button key={a.articuloId} type="button" role="listitem" className="pac-resultado" onClick={() => tomar(a)}>
                  <strong>{a.nombre}</strong>
                  {a.presentacion && <span className="suave">{a.presentacion}</span>}
                </button>
              ))}
              {articulos.truncado && <p className="suave">Hay más resultados; escriba más del nombre.</p>}
            </div>
          )}
        </div>

        <ol className="cli-lineas">
          {lineas.map((l, i) => (
            <li key={l.clave} className="cli-linea">
              <div className="cli-linea-encabezado">
                <strong>Medicamento {i + 1}</strong>
                {l.articuloId && <span className="etiqueta etiqueta-info">Del inventario</span>}
                <Boton tamano="chico" variante="fantasma" icono={Trash2} soloIcono onClick={() => quitar(i)}>
                  Quitar medicamento
                </Boton>
              </div>
              <div className="cli-linea-campos">
                <Campo id={`rec-${l.clave}-med`} etiqueta="Medicamento" className="cli-linea-ancho">
                  <input
                    id={`rec-${l.clave}-med`}
                    value={l.medicamento}
                    maxLength={200}
                    readOnly={Boolean(l.articuloId)}
                    onChange={(e) => cambiar(i, "medicamento", e.target.value)}
                  />
                </Campo>
                <Campo id={`rec-${l.clave}-pres`} etiqueta="Presentación">
                  <input
                    id={`rec-${l.clave}-pres`}
                    value={l.presentacion}
                    maxLength={100}
                    readOnly={Boolean(l.articuloId)}
                    onChange={(e) => cambiar(i, "presentacion", e.target.value)}
                  />
                </Campo>
                <Campo id={`rec-${l.clave}-ind`} etiqueta="Dosis e indicaciones" className="cli-linea-ancho">
                  <input
                    id={`rec-${l.clave}-ind`}
                    value={l.indicaciones}
                    maxLength={500}
                    placeholder="1 tableta cada 8 horas"
                    onChange={(e) => cambiar(i, "indicaciones", e.target.value)}
                  />
                </Campo>
                <Campo id={`rec-${l.clave}-dur`} etiqueta="Duración">
                  <input
                    id={`rec-${l.clave}-dur`}
                    value={l.duracion}
                    maxLength={100}
                    placeholder="5 días"
                    onChange={(e) => cambiar(i, "duracion", e.target.value)}
                  />
                </Campo>
                <Campo id={`rec-${l.clave}-cant`} etiqueta="Cantidad">
                  <input
                    id={`rec-${l.clave}-cant`}
                    inputMode="numeric"
                    value={l.cantidad}
                    maxLength={4}
                    onChange={(e) => cambiar(i, "cantidad", e.target.value.replace(/\D/g, ""))}
                  />
                </Campo>
              </div>
              {revisar && erroresDe(i).length > 0 && <span className="campo-error">{erroresDe(i).join(" ")}</span>}
            </li>
          ))}
        </ol>
        {revisar && lineas.length === 0 && <Alerta tipo="error">La receta debe tener al menos un medicamento.</Alerta>}

        <div>
          <Boton icono={Plus} onClick={() => setLineas((ls) => [...ls, lineaVacia()])}>
            Agregar medicamento
          </Boton>
        </div>

        <MensajeError error={error} />
        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={enviando}>
            {enviando ? "Guardando…" : "Guardar receta"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
