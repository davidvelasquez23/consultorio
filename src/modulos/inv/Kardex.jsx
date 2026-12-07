import { Printer, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { inventario, kardex as api } from "../../services/inv.js";
import { abrirImpresion, cantidad, costo, ESTADOS_EXISTENCIA, fechaHora, TIPOS_MOVIMIENTO } from "./inv.js";

const vacio = <span className="suave">—</span>;

// INV-04 Kárdex: movimientos de un artículo en la sucursal de la sesión, con su documento de origen,
// entradas, salidas y la existencia que dejó cada uno. Por defecto, el mes en curso. Se imprime.
export default function Kardex() {
  const { puede } = useSesion();
  const [params, setParams] = useSearchParams();
  const articuloId = params.get("articulo");
  const [texto, setTexto] = useState("");
  const [encontrados, setEncontrados] = useState(null);
  const [rango, setRango] = useState({ desde: "", hasta: "" });
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);

  const consultar = useCallback((id, r) => {
    setError(null);
    return api
      .consultar({ articuloId: id, desde: r.desde, hasta: r.hasta })
      .then((d) => {
        setDatos(d);
        setRango({ desde: d.desde, hasta: d.hasta });
      })
      .catch(setError);
  }, []);

  // Al elegir un artículo (o al llegar desde INV-01), el mes en curso
  useEffect(() => {
    if (!articuloId) return;
    api
      .consultar({ articuloId })
      .then((d) => {
        setDatos(d);
        setRango({ desde: d.desde, hasta: d.hasta });
      })
      .catch(setError);
  }, [articuloId]);

  function buscar() {
    setError(null);
    inventario.articulos(texto).then(setEncontrados).catch(setError);
  }

  function elegir(a) {
    setEncontrados(null);
    setTexto("");
    setParams({ articulo: a.articuloId });
  }

  // Solo los datos del artículo elegido (al cambiarlo, los anteriores no se muestran)
  const vigente = datos && String(datos.articulo.articuloId) === articuloId ? datos : null;
  const a = vigente?.articulo;
  const estado = a && ESTADOS_EXISTENCIA[a.estado];

  return (
    <Pagina>
      <Tarjeta>
        <div className="inv-buscar">
          <Campo id="kx-articulo" etiqueta="Artículo">
            <input
              id="kx-articulo"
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
          <div className="inv-resultados" role="list">
            {encontrados.items.length === 0 && <p className="suave">No hay artículos activos con ese texto.</p>}
            {encontrados.items.map((x) => (
              <button key={x.articuloId} type="button" role="listitem" className="inv-resultado" onClick={() => elegir(x)}>
                <span>
                  {x.codigo && <span className="suave">{x.codigo} · </span>}
                  <strong>{x.nombre}</strong>
                  {x.presentacion && <span className="suave"> · {x.presentacion}</span>}
                </span>
                <span className="suave nowrap">Existencia {cantidad(x.existencia)}</span>
              </button>
            ))}
            {encontrados.truncado && <p className="suave">Hay más resultados; escriba más del nombre.</p>}
          </div>
        )}
      </Tarjeta>

      <MensajeError error={error} />
      {!articuloId && !error && <Alerta tipo="info">Busque y elija un artículo para ver su kárdex.</Alerta>}

      {vigente && (
        <>
          <Tarjeta
            titulo={a.nombre}
            subtitulo={[a.codigo, a.presentacion, a.categoria].filter(Boolean).join(" · ")}
            acciones={
              puede("INV-04", "IMPRIMIR") && (
                <Boton
                  icono={Printer}
                  onClick={() => abrirImpresion("kardex", a.articuloId, { desde: vigente.desde, hasta: vigente.hasta })}
                >
                  Imprimir
                </Boton>
              )
            }
          >
            <dl className="inv-datos inv-datos-fila">
              <dt>Existencia</dt>
              <dd>
                <strong>{cantidad(a.existencia)}</strong>{" "}
                <span className={`etiqueta etiqueta-${estado.tipo}`}>{estado.texto}</span>
              </dd>
              <dt>Mínima</dt>
              <dd>{cantidad(a.existenciaMinima)}</dd>
              <dt>Costo promedio</dt>
              <dd>{costo(a.costoPromedio)}</dd>
            </dl>
            <form
              className="filtros"
              onSubmit={(e) => {
                e.preventDefault();
                consultar(a.articuloId, rango);
              }}
            >
              <Campo id="kx-desde" etiqueta="Desde">
                <input id="kx-desde" type="date" value={rango.desde} onChange={(e) => setRango({ ...rango, desde: e.target.value })} />
              </Campo>
              <Campo id="kx-hasta" etiqueta="Hasta">
                <input id="kx-hasta" type="date" value={rango.hasta} onChange={(e) => setRango({ ...rango, hasta: e.target.value })} />
              </Campo>
              <div className="filtros-acciones">
                <Boton type="submit" icono={Search}>
                  Consultar
                </Boton>
              </div>
            </form>
          </Tarjeta>

          <Tarjeta titulo="Movimientos" subtitulo={`${vigente.movimientos.totalFilas} en el rango`} sinRelleno>
            {vigente.movimientos.truncado && (
              <Alerta tipo="aviso" className="inv-aviso-tope">
                Mostrando {vigente.movimientos.items.length} de {vigente.movimientos.totalFilas}; acorte el rango de fechas.
              </Alerta>
            )}
            <Tabla etiqueta="Kárdex">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Movimiento</th>
                  <th>Documento</th>
                  <th className="numero">Entrada</th>
                  <th className="numero">Salida</th>
                  <th className="numero">Existencia</th>
                  <th className="numero">Costo</th>
                  <th>Usuario</th>
                </tr>
              </thead>
              <tbody>
                <tr className="inv-saldo">
                  <td colSpan={5}>Existencia al inicio del rango</td>
                  <td className="numero">
                    <strong>{cantidad(vigente.saldoInicial)}</strong>
                  </td>
                  <td colSpan={2} />
                </tr>
                {vigente.movimientos.items.map((m) => (
                  <tr key={m.movimientoId}>
                    <td className="nowrap">{fechaHora(m.fecha)}</td>
                    <td>{TIPOS_MOVIMIENTO[m.tipo] ?? m.tipo}</td>
                    <td>{m.documento ?? vacio}</td>
                    <td className="numero">{m.entrada ? cantidad(m.entrada) : vacio}</td>
                    <td className="numero">{m.salida ? cantidad(m.salida) : vacio}</td>
                    <td className={`numero ${m.existencia < 0 ? "inv-negativo" : ""}`}>
                      <strong>{cantidad(m.existencia)}</strong>
                    </td>
                    <td className="numero nowrap">{costo(m.costoUnitario)}</td>
                    <td>{m.usuario}</td>
                  </tr>
                ))}
                {vigente.movimientos.items.length === 0 && (
                  <tr>
                    <td colSpan={8} className="suave centro">
                      No hay movimientos en el rango.
                    </td>
                  </tr>
                )}
              </tbody>
            </Tabla>
          </Tarjeta>
        </>
      )}
    </Pagina>
  );
}
