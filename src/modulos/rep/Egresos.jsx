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
import { EgresosCuerpo } from "./Cuerpos.jsx";
import { useBase, useReporte } from "./ganchos.js";
import { abrirImpresion, AGRUPAR_EGRESOS, errorDeRango, ORIGENES, parametrosDeSucursal, rangoDelMes } from "./rep.js";

const P = "REP-02";

// REP-02 Egresos: los vigentes de los cuatro orígenes (manual, compra, no cobrado y consumo interno), agrupados por
// fecha, categoría, proveedor u origen, con el detalle (tope de 200 en pantalla; la impresión trae hasta 5,000).
export default function Egresos() {
  const { puede } = useSesion();
  const reporte = useReporte(reportes.egresos);
  const [filtros, setFiltros] = useState(null);
  const [catalogos, setCatalogos] = useState({ categorias: [], proveedores: [] });
  const base = useBase(reporte.setError, (b) => {
    const f = { ...rangoDelMes(b.hoy), origen: "", categoriaGastoId: "", proveedorId: "", agrupar: "CATEGORIA", sucursal: "" };
    setFiltros(f);
    reporte.ejecutar(parametros(f));
  });
  const { setError } = reporte;

  useEffect(() => {
    reportes.egresosOpciones().then(setCatalogos).catch(setError);
  }, [setError]);

  const cambiar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });

  function imprimir() {
    const p = reporte.parametros;
    const categoria = catalogos.categorias.find((c) => String(c.categoriaGastoId) === String(p.categoriaGastoId))?.nombre;
    const proveedor = catalogos.proveedores.find((x) => String(x.proveedorId) === String(p.proveedorId))?.nombre;
    abrirImpresion(P, { ...p, categoria, proveedor });
  }

  return (
    <Pagina>
      <Tarjeta>
        {filtros ? (
          <form
            className="filtros"
            onSubmit={(e) => {
              e.preventDefault();
              const error = errorDeRango(filtros.desde, filtros.hasta);
              if (error) reporte.setError({ message: error });
              else reporte.ejecutar(parametros(filtros));
            }}
          >
            <FiltroSucursal id="re-sucursal" opciones={base?.opciones} valor={filtros.sucursal}
              alCambiar={(v) => setFiltros({ ...filtros, sucursal: v })} />
            <Campo id="re-desde" etiqueta="Desde">
              <input id="re-desde" type="date" value={filtros.desde} max={base.hoy} onChange={cambiar("desde")} />
            </Campo>
            <Campo id="re-hasta" etiqueta="Hasta">
              <input id="re-hasta" type="date" value={filtros.hasta} max={base.hoy} onChange={cambiar("hasta")} />
            </Campo>
            <Campo id="re-origen" etiqueta="Origen">
              <select id="re-origen" value={filtros.origen} onChange={cambiar("origen")}>
                <option value="">Todos</option>
                {Object.entries(ORIGENES).map(([codigo, o]) => (
                  <option key={codigo} value={codigo}>
                    {o.texto}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo id="re-categoria" etiqueta="Categoría">
              <select id="re-categoria" value={filtros.categoriaGastoId} onChange={cambiar("categoriaGastoId")}>
                <option value="">Todas</option>
                {catalogos.categorias.map((c) => (
                  <option key={c.categoriaGastoId} value={c.categoriaGastoId}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo id="re-proveedor" etiqueta="Proveedor">
              <select id="re-proveedor" value={filtros.proveedorId} onChange={cambiar("proveedorId")}>
                <option value="">Todos</option>
                {catalogos.proveedores.map((x) => (
                  <option key={x.proveedorId} value={x.proveedorId}>
                    {x.nombre}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo id="re-agrupar" etiqueta="Agrupar">
              <select id="re-agrupar" value={filtros.agrupar} onChange={cambiar("agrupar")}>
                {Object.entries(AGRUPAR_EGRESOS).map(([codigo, texto]) => (
                  <option key={codigo} value={codigo}>
                    {texto}
                  </option>
                ))}
              </select>
            </Campo>
            <div className="filtros-acciones">
              <Boton type="submit" icono={Search}>
                Consultar
              </Boton>
              {puede(P, "IMPRIMIR") && <BotonImprimir disabled={!reporte.datos} onClick={imprimir} />}
            </div>
          </form>
        ) : (
          <div className="cargando">Cargando…</div>
        )}
      </Tarjeta>

      <MensajeError error={reporte.error} />

      {reporte.datos && (
        <Tarjeta titulo="Egresos" subtitulo={reporte.datos.sucursal.nombre}>
          <EgresosCuerpo r={reporte.datos} />
        </Tarjeta>
      )}
    </Pagina>
  );
}

function parametros(f) {
  return {
    ...parametrosDeSucursal(f.sucursal),
    desde: f.desde,
    hasta: f.hasta,
    origen: f.origen,
    categoriaGastoId: f.categoriaGastoId,
    proveedorId: f.proveedorId,
    agrupar: f.agrupar,
  };
}
