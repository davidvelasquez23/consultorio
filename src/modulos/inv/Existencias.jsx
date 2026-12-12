import { ScrollText, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { inventario } from "../../services/inv.js";
import { cantidad, costo, ESTADOS_EXISTENCIA } from "./inv.js";

const vacio = <span className="suave">—</span>;

// INV-01 Existencias (alertas = false) e INV-05 Alertas (alertas = true): existencia de la sucursal de
// la sesión, costo promedio (global) y estado. Alertas: activos bajo mínimo o agotados (solo los que tuvieron
// movimientos en la sucursal, V042), primero los agotados.
export default function Existencias({ alertas = false }) {
  const { puede } = useSesion();
  const navigate = useNavigate();
  const [categorias, setCategorias] = useState([]);
  const [filtros, setFiltros] = useState({ texto: "", categoriaArticuloId: "", estado: "" });
  const [listado, setListado] = useState(null);
  const [error, setError] = useState(null);

  const buscar = useCallback(
    (f) => {
      setError(null);
      const pedido = alertas
        ? inventario.alertas({ texto: f.texto, categoriaArticuloId: f.categoriaArticuloId })
        : inventario.existencias(f);
      return pedido.then(setListado).catch(setError);
    },
    [alertas]
  );

  useEffect(() => {
    inventario
      .opciones()
      .then((o) => setCategorias(o.categorias))
      .catch(setError);
    (alertas ? inventario.alertas({}) : inventario.existencias({})).then(setListado).catch(setError);
  }, [alertas]);

  const cambiar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });
  const verKardex = puede("INV-04", "VER");

  return (
    <Pagina>
      <Tarjeta>
        <form
          className="filtros"
          onSubmit={(e) => {
            e.preventDefault();
            buscar(filtros);
          }}
        >
          <Campo id="ex-texto" etiqueta="Artículo">
            <input
              id="ex-texto"
              value={filtros.texto}
              maxLength={100}
              placeholder="Código, nombre o presentación"
              onChange={cambiar("texto")}
            />
          </Campo>
          <Campo id="ex-categoria" etiqueta="Categoría">
            <select id="ex-categoria" value={filtros.categoriaArticuloId} onChange={cambiar("categoriaArticuloId")}>
              <option value="">Todas</option>
              {categorias.map((c) => (
                <option key={c.categoriaArticuloId} value={c.categoriaArticuloId}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </Campo>
          {!alertas && (
            <Campo id="ex-estado" etiqueta="Estado">
              <select id="ex-estado" value={filtros.estado} onChange={cambiar("estado")}>
                <option value="">Todos</option>
                {Object.entries(ESTADOS_EXISTENCIA).map(([codigo, e]) => (
                  <option key={codigo} value={codigo}>
                    {e.texto}
                  </option>
                ))}
              </select>
            </Campo>
          )}
          <div className="filtros-acciones">
            <Boton type="submit" icono={Search}>
              Buscar
            </Boton>
          </div>
        </form>
      </Tarjeta>

      <MensajeError error={error} />

      {listado && (
        <Tarjeta
          titulo={alertas ? "Bajo mínimo o agotados" : "Existencias"}
          subtitulo={`${listado.totalFilas} ${listado.totalFilas === 1 ? "artículo" : "artículos"}`}
          sinRelleno
        >
          {listado.truncado && (
            <Alerta tipo="aviso" className="inv-aviso-tope">
              Mostrando {listado.items.length} de {listado.totalFilas}; ajuste los filtros.
            </Alerta>
          )}
          <Tabla
            etiqueta={alertas ? "Alertas de inventario" : "Existencias"}
            hayFilas={listado.items.length > 0}
            vacia={alertas ? "No hay artículos bajo mínimo ni agotados." : "No hay artículos con esos filtros."}
          >
            <thead>
              <tr>
                <th>Código</th>
                <th>Artículo</th>
                <th>Categoría</th>
                <th className="numero">Existencia</th>
                <th className="numero">Mínima</th>
                <th className="numero">Costo promedio</th>
                <th>Estado</th>
                {verKardex && <th className="centro">Kárdex</th>}
              </tr>
            </thead>
            <tbody>
              {listado.items.map((a) => {
                const estado = ESTADOS_EXISTENCIA[a.estado];
                return (
                  <tr key={a.articuloId}>
                    <td className="nowrap">{a.codigo ?? vacio}</td>
                    <td>
                      <strong>{a.nombre}</strong>
                      {a.presentacion && <span className="suave"> · {a.presentacion}</span>}
                      {!a.activo && <span className="etiqueta etiqueta-neutra inv-separado">Inactivo</span>}
                    </td>
                    <td>{a.categoria}</td>
                    <td className="numero">
                      <strong>{cantidad(a.existencia)}</strong>
                    </td>
                    <td className="numero">{cantidad(a.existenciaMinima)}</td>
                    <td className="numero nowrap">{costo(a.costoPromedio)}</td>
                    <td>
                      <span className={`etiqueta etiqueta-${estado.tipo}`}>{estado.texto}</span>
                    </td>
                    {verKardex && (
                      <td className="centro">
                        <Boton
                          tamano="chico"
                          variante="fantasma"
                          icono={ScrollText}
                          soloIcono
                          onClick={() => navigate(`/inv/INV-04?articulo=${a.articuloId}`)}
                        >
                          {`Kárdex de ${a.nombre}`}
                        </Boton>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}
    </Pagina>
  );
}
