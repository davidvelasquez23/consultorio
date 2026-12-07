import { Save, Undo2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { guardarParametros, listarParametros } from "../../services/cfg.js";
import { agruparParametros, alternarMultiple, DIAS_SEMANA, errorDeParametro, parametrosCambiados, valoresMultiples } from "./cfg.js";

const P = "CFG-04";
const valoresDe = (lista) => Object.fromEntries(lista.map((p) => [p.codigo, p.valor]));

// CFG-04 Parámetros generales, por grupo. Se guardan juntos; la bitácora lleva solo lo que cambió.
export default function Parametros() {
  const { puede } = useSesion();
  const [parametros, setParametros] = useState(null);
  const [valores, setValores] = useState({});
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    listarParametros()
      .then((l) => {
        setParametros(l);
        setValores(valoresDe(l));
      })
      .catch(setError);
  }, []);

  const grupos = useMemo(() => agruparParametros(parametros ?? []), [parametros]);
  const cambiados = parametros ? parametrosCambiados(parametros, valores) : [];
  const errores = Object.fromEntries((parametros ?? []).map((p) => [p.codigo, errorDeParametro(p, valores[p.codigo])]));
  const hayErrores = Object.values(errores).some(Boolean);
  const editar = puede(P, "EDITAR");

  async function guardar() {
    setError(null);
    setAviso(null);
    setEnviando(true);
    try {
      const l = await guardarParametros(cambiados);
      setParametros(l);
      setValores(valoresDe(l));
      setAviso("Parámetros guardados.");
    } catch (err) {
      setError(err);
    } finally {
      setEnviando(false);
    }
  }

  if (!parametros) return error ? <MensajeError error={error} /> : <div className="cargando">Cargando…</div>;

  return (
    <Pagina
      acciones={
        editar && (
          <>
            <Boton icono={Undo2} disabled={cambiados.length === 0 || enviando} onClick={() => setValores(valoresDe(parametros))}>
              Descartar cambios
            </Boton>
            <Boton variante="primario" icono={Save} disabled={cambiados.length === 0 || hayErrores || enviando} onClick={guardar}>
              {enviando ? "Guardando…" : "Guardar parámetros"}
            </Boton>
          </>
        )
      }
    >
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      <MensajeError error={error} />
      {cambiados.length > 0 && (
        <Alerta tipo="info">
          {cambiados.length === 1 ? "Hay 1 cambio sin guardar." : `Hay ${cambiados.length} cambios sin guardar.`}
        </Alerta>
      )}

      {grupos.map((g) => (
        <Tarjeta key={g.nombre} titulo={g.nombre}>
          <div className="parametros">
            {g.parametros.map((p) => (
              <Campo key={p.codigo} id={`p-${p.codigo}`} etiqueta={p.nombre} ayuda={p.descripcion} error={errores[p.codigo]}>
                <ControlParametro
                  parametro={p}
                  valor={valores[p.codigo] ?? ""}
                  editar={editar && !enviando}
                  alCambiar={(v) => {
                    setAviso(null);
                    setValores({ ...valores, [p.codigo]: v });
                  }}
                />
              </Campo>
            ))}
          </div>
        </Tarjeta>
      ))}
    </Pagina>
  );
}

// Nombre de una opción de selección múltiple: los días se muestran por nombre.
const nombreOpcion = (o) => DIAS_SEMANA.find((d) => d.codigo === o)?.corto ?? o;

function ControlParametro({ parametro: p, valor, editar, alCambiar }) {
  const id = `p-${p.codigo}`;
  if (p.tipo === "OPCION" && p.multiple) {
    const marcados = valoresMultiples(valor);
    return (
      <div id={id} className="parametro-multiple" role="group" aria-label={p.nombre}>
        {p.opciones.map((o) => (
          <label key={o} className="parametro-opcion">
            <input
              type="checkbox"
              checked={marcados.includes(o)}
              disabled={!editar}
              onChange={(e) => alCambiar(alternarMultiple(p, valor, o, e.target.checked))}
            />
            {nombreOpcion(o)}
          </label>
        ))}
      </div>
    );
  }
  if (p.tipo === "OPCION")
    return (
      <select id={id} value={valor} onChange={(e) => alCambiar(e.target.value)} disabled={!editar}>
        {p.opciones.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  if (p.tipo === "HORA")
    return <input id={id} type="time" value={valor} onChange={(e) => alCambiar(e.target.value)} disabled={!editar} />;
  return (
    <input
      id={id}
      type="number"
      inputMode="numeric"
      min={p.minimo}
      max={p.maximo}
      step={1}
      value={valor}
      onChange={(e) => alCambiar(e.target.value)}
      disabled={!editar}
    />
  );
}
