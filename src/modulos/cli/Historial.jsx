import { Eye, Printer, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { atenciones as apiAtenciones, historial as api } from "../../services/cli.js";
import { DetalleAtencion } from "./Atenciones.jsx";
import { muestraSelectorSucursal } from "../../seguridad/sucursales.js";
import { abrirImpresion, detalleDeEvento, ESTADOS_DOCUMENTO, fechaHora, TIPOS_HISTORIAL } from "./cli.js";

const P = "CLI-05";
const vacio = <span className="suave">—</span>;

// CLI-05 Historial: línea de tiempo del paciente por rango de fechas (sin tope; por omisión, el
// último año, que fija la API). Atenciones y recetas; facturas y recibos con su total y sus pagos
// (de todas las sucursales) solo para quien tiene FAC-03 · VER; los insumos usados (EGR-02, de todas las
// sucursales) con sus artículos, cantidades y valor al costo, sin acciones, solo para quien tiene EGR-02 · VER.
// Las notas aclaratorias (su referencia es la atención: "Ver" la abre) y las constancias e incapacidades (las vigentes
// se imprimen con CLI-02 · IMPRIMIR) llegan en la Fase 9A. IMP-03 imprime el expediente del mismo rango (sin montos). Cada atención
// se puede ver e imprimir (IMP-02), y cada receta vigente, imprimir (IMP-01).
export default function Historial({ paciente }) {
  const { puede, usuario } = useSesion();
  const [rango, setRango] = useState({ desde: "", hasta: "" });
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const [detalle, setDetalle] = useState(null); // { atencion, signos }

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

  async function verAtencion(id) {
    try {
      const [atencion, opciones] = await Promise.all([apiAtenciones.obtener(id), apiAtenciones.opciones()]);
      setDetalle({ atencion, signos: opciones.signos });
    } catch (err) {
      setError(err);
    }
  }

  const acciones = (e) => {
    const botones = [];
    if (e.tipo === "ATENCION") {
      if (puede("CLI-02", "VER"))
        botones.push(
          <Boton key="ver" tamano="chico" icono={Eye} onClick={() => verAtencion(e.referenciaId)}>
            Ver
          </Boton>
        );
      if (puede("CLI-02", "IMPRIMIR"))
        botones.push(
          <Boton key="imp" tamano="chico" icono={Printer} soloIcono onClick={() => abrirImpresion("atencion", e.referenciaId)}>
            Imprimir atención
          </Boton>
        );
    }
    if (e.tipo === "NOTA" && puede("CLI-02", "VER"))
      botones.push(
        <Boton key="ver" tamano="chico" icono={Eye} onClick={() => verAtencion(e.referenciaId)}>
          Ver atención
        </Boton>
      );
    if (e.tipo === "CONSTANCIA" && e.estado === "VIGENTE" && puede("CLI-02", "IMPRIMIR"))
      botones.push(
        <Boton key="imp" tamano="chico" icono={Printer} onClick={() => abrirImpresion("constancia", e.referenciaId)}>
          Imprimir
        </Boton>
      );
    if (e.tipo === "RECETA" && e.estado === "VIGENTE" && puede("CLI-03", "IMPRIMIR"))
      botones.push(
        <Boton key="imp" tamano="chico" icono={Printer} onClick={() => abrirImpresion("receta", e.referenciaId)}>
          Imprimir receta
        </Boton>
      );
    return botones.length ? <div className="grupo-botones cli-acciones">{botones}</div> : vacio;
  };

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
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {eventos.items.map((e, i) => (
                // Las notas de una misma atención comparten la referencia: el índice desempata.
                <tr key={`${e.tipo}-${e.referenciaId}-${i}`}>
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
                  <td>{detalleDeEvento(e, { conSucursal: muestraSelectorSucursal(usuario) }) ?? vacio}</td>
                  <td>{e.medicoNombre ?? vacio}</td>
                  <td>{acciones(e)}</td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}

      {detalle && <DetalleAtencion atencion={detalle.atencion} signos={detalle.signos} alCerrar={() => setDetalle(null)} />}
    </>
  );
}
