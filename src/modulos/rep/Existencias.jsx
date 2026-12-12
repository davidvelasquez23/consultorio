import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { reportes } from "../../services/rep.js";
import { BotonImprimir, FiltroSucursal } from "./Comunes.jsx";
import { ExistenciasCuerpo } from "./CuerposInventario.jsx";
import { useBase, useReporte } from "./ganchos.js";
import { abrirImpresion, parametrosDeSucursal } from "./rep.js";

const P = "REP-07";

// REP-07 Existencias valorizadas: la existencia actual distinta de cero × el costo promedio, por categoría y por
// artículo. Las existencias negativas salen aparte y sin valor. Sin fechas: es la foto de hoy.
export default function Existencias() {
  const { puede } = useSesion();
  const reporte = useReporte(reportes.existencias);
  const [filtros, setFiltros] = useState(null);
  const [categorias, setCategorias] = useState([]);
  const base = useBase(reporte.setError, () => {
    const f = { categoriaArticuloId: "", texto: "", sucursal: "" };
    setFiltros(f);
    reporte.ejecutar(parametros(f));
  });
  const { setError } = reporte;

  useEffect(() => {
    reportes.existenciasOpciones().then(setCategorias).catch(setError);
  }, [setError]);

  const cambiar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });

  return (
    <Pagina>
      <Tarjeta>
        {filtros ? (
          <form
            className="filtros"
            onSubmit={(e) => {
              e.preventDefault();
              reporte.ejecutar(parametros(filtros));
            }}
          >
            <FiltroSucursal id="rx-sucursal" opciones={base?.opciones} valor={filtros.sucursal}
              alCambiar={(v) => setFiltros({ ...filtros, sucursal: v })} />
            <Campo id="rx-categoria" etiqueta="Categoría">
              <select id="rx-categoria" value={filtros.categoriaArticuloId} onChange={cambiar("categoriaArticuloId")}>
                <option value="">Todas</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo id="rx-texto" etiqueta="Artículo">
              <input id="rx-texto" value={filtros.texto} maxLength={100} placeholder="Código, nombre o presentación"
                onChange={cambiar("texto")} />
            </Campo>
            <div className="filtros-acciones">
              <Boton type="submit" icono={Search}>
                Consultar
              </Boton>
              {puede(P, "IMPRIMIR") && (
                <BotonImprimir disabled={!reporte.datos} onClick={() => abrirImpresion(P, reporte.parametros)} />
              )}
            </div>
          </form>
        ) : (
          <div className="cargando">Cargando…</div>
        )}
      </Tarjeta>

      <MensajeError error={reporte.error} />

      {reporte.datos && (
        <Tarjeta titulo="Existencias valorizadas" subtitulo={reporte.datos.sucursal.nombre}>
          <ExistenciasCuerpo r={reporte.datos} />
        </Tarjeta>
      )}
    </Pagina>
  );
}

function parametros(f) {
  return { ...parametrosDeSucursal(f.sucursal), categoriaArticuloId: f.categoriaArticuloId, texto: f.texto.trim() };
}
