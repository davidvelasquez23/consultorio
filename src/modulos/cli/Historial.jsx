import { Printer, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { historial as api } from "../../services/cli.js";
import { abrirImpresion, ESTADOS_DOCUMENTO, fechaHora, TIPOS_HISTORIAL } from "./cli.js";

const P = "CLI-05";
const vacio = <span className="suave">—</span>;

// CLI-05 Historial: línea de tiempo del paciente por rango de fechas (sin tope; por omisión, el
// último año, que fija la API). Hoy: atenciones y recetas; las fases 6, 7 y 9 agregan facturas,
// pagos, insumos, notas y constancias. IMP-03 imprime el expediente del mismo rango.
export default function Historial({ paciente }) {
  const { puede } = useSesion();
  const [rango, setRango] = useState({ desde: "", hasta: "" });
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);

  const cargar = useCallback(
    (filtro) =>
      api
        .listar({ pacienteId: paciente.pacienteId, ...filtro })
        .then((h) => {
          setDatos(h);
          setRango({ desde: h.desde, hasta: h.hasta });
          setError(null);
        })
        .catch(setError),
    [paciente.pacienteId]
  );

  useEffect(() => {
    cargar({});
  }, [cargar]);

  const rangoInvalido = Boolean(rango.desde && rango.hasta && rango.hasta < rango.desde);
  const eventos = datos?.eventos;

  return (
    <>
      <Tarjeta>
        <form
          className="filtros"
          onSubmit={(e) => {
            e.preventDefault();
            cargar(rango);
          }}
        >
          <Campo id="his-desde" etiqueta="Desde">
            <input id="his-desde" type="date" value={rango.desde} onChange={(e) => setRango((r) => ({ ...r, desde: e.target.value }))} />
          </Campo>
          <Campo id="his-hasta" etiqueta="Hasta" error={rangoInvalido ? "No puede ser anterior a Desde." : null}>
            <input id="his-hasta" type="date" value={rango.hasta} onChange={(e) => setRango((r) => ({ ...r, hasta: e.target.value }))} />
          </Campo>
          <div className="filtros-acciones">
            <Boton type="submit" icono={Search} disabled={rangoInvalido}>
              Consultar
            </Boton>
            {puede(P, "IMPRIMIR") && datos && (
              <Boton
                icono={Printer}
                disabled={rangoInvalido}
                onClick={() => abrirImpresion("expediente", paciente.pacienteId, { desde: rango.desde, hasta: rango.hasta })}
              >
                Imprimir expediente
              </Boton>
            )}
          </div>
        </form>
      </Tarjeta>

      <MensajeError error={error} />
      {eventos?.truncado && (
        <Alerta tipo="aviso">
          Mostrando {eventos.items.length} de {eventos.totalFilas} eventos; acorte el rango de fechas para ver el resto.
        </Alerta>
      )}

      {eventos && (
        <Tarjeta titulo="Historial" subtitulo={`${eventos.totalFilas} eventos en el rango`} sinRelleno>
          <Tabla etiqueta="Historial" hayFilas={eventos.items.length > 0} vacia="No hay eventos en ese rango de fechas.">
            <thead>
              <tr>
                <th className="nowrap">Fecha</th>
                <th>Tipo</th>
                <th>Descripción</th>
                <th>Detalle</th>
                <th>Médico</th>
              </tr>
            </thead>
            <tbody>
              {eventos.items.map((e) => (
                <tr key={`${e.tipo}-${e.referenciaId}`}>
                  <td className="nowrap">{fechaHora(e.fecha)}</td>
                  <td>
                    <span className={`etiqueta etiqueta-${TIPOS_HISTORIAL[e.tipo]?.tipo ?? "neutra"}`}>{TIPOS_HISTORIAL[e.tipo]?.texto ?? e.tipo}</span>
                    {e.estado && e.estado !== "VIGENTE" && ESTADOS_DOCUMENTO[e.estado] && (
                      <span className={`etiqueta etiqueta-${ESTADOS_DOCUMENTO[e.estado].tipo} cli-etiqueta-extra`}>
                        {ESTADOS_DOCUMENTO[e.estado].texto}
                      </span>
                    )}
                  </td>
                  <td>{e.titulo}</td>
                  <td>{e.detalle ?? vacio}</td>
                  <td>{e.medicoNombre ?? vacio}</td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}
    </>
  );
}
