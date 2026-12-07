import { useEffect, useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import { articulos } from "../../services/cat.js";
import { aNumero, dinero, errorDeCosto, errorDeMinima, errorDePrecio, opcional, porcentaje } from "./mnt.js";
import PantallaCatalogo, { FormularioModal } from "./PantallaCatalogo.jsx";

const vacio = <span className="suave">—</span>;

// Costo promedio con 2 decimales (se guarda con 6).
const costo = (n) => dinero(n);

function FormularioArticulo({ item, alCerrar, alGuardar, opciones }) {
  const [datos, setDatos] = useState({
    codigo: item?.codigo ?? "",
    nombre: item?.nombre ?? "",
    presentacion: item?.presentacion ?? "",
    categoriaArticuloId: item ? String(item.categoriaArticuloId) : "",
    impuestoId: item ? String(item.impuestoId) : "",
    precio: item ? String(item.precio) : "",
    costoPromedio: item ? String(item.costoPromedio) : "0",
    controlaInventario: item?.controlaInventario ?? true,
    existenciaMinima: item ? String(item.existenciaMinima) : "0",
  });
  const cambiar = (campo, valor) => setDatos((d) => ({ ...d, [campo]: valor }));
  const conMovimientos = Boolean(item?.tieneMovimientos);

  // Categorías activas, más la actual del artículo aunque esté inactiva
  const categorias = opciones.categorias.filter((c) => c.activo || String(c.id) === datos.categoriaArticuloId);
  const errores = {
    precio: errorDePrecio(datos.precio),
    costo: errorDeCosto(datos.costoPromedio),
    minima: errorDeMinima(datos.existenciaMinima, datos.controlaInventario),
  };
  const valido =
    datos.nombre.trim() !== "" &&
    datos.categoriaArticuloId !== "" &&
    datos.impuestoId !== "" &&
    !errores.precio &&
    !errores.costo &&
    !errores.minima;

  return (
    <FormularioModal
      titulo={item ? `Editar ${item.nombre}` : "Nuevo artículo"}
      ancho="ancho"
      valido={valido}
      alCerrar={alCerrar}
      alEnviar={() =>
        alGuardar({
          codigo: opcional(datos.codigo),
          nombre: datos.nombre.trim(),
          presentacion: opcional(datos.presentacion),
          categoriaArticuloId: Number(datos.categoriaArticuloId),
          impuestoId: Number(datos.impuestoId),
          precio: aNumero(datos.precio),
          costoPromedio: aNumero(datos.costoPromedio),
          controlaInventario: datos.controlaInventario,
          existenciaMinima: Number(datos.existenciaMinima),
        })
      }
    >
      <div className="mnt-rejilla mnt-rejilla-3">
        <Campo id="a-codigo" etiqueta="Código (opcional)" ayuda="Único si se llena.">
          <input id="a-codigo" value={datos.codigo} onChange={(e) => cambiar("codigo", e.target.value)} maxLength={30} autoFocus />
        </Campo>
        <Campo id="a-nombre" etiqueta="Nombre" className="mnt-dos-columnas">
          <input id="a-nombre" value={datos.nombre} onChange={(e) => cambiar("nombre", e.target.value)} maxLength={150} />
        </Campo>
        <Campo id="a-presentacion" etiqueta="Presentación (opcional)" ayuda="Tableta, frasco, caja…">
          <input id="a-presentacion" value={datos.presentacion} onChange={(e) => cambiar("presentacion", e.target.value)} maxLength={50} />
        </Campo>
        <Campo id="a-categoria" etiqueta="Categoría">
          <select id="a-categoria" value={datos.categoriaArticuloId} onChange={(e) => cambiar("categoriaArticuloId", e.target.value)}>
            <option value="">Seleccione…</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
                {c.activo ? "" : " (inactiva)"}
              </option>
            ))}
          </select>
        </Campo>
        <Campo id="a-impuesto" etiqueta="Impuesto">
          <select id="a-impuesto" value={datos.impuestoId} onChange={(e) => cambiar("impuestoId", e.target.value)}>
            <option value="">Seleccione…</option>
            {opciones.impuestos.map((i) => (
              <option key={i.impuestoId} value={i.impuestoId}>
                {i.nombre} ({porcentaje(i.porcentaje)})
              </option>
            ))}
          </select>
        </Campo>
        <Campo id="a-precio" etiqueta="Precio sin ISV (L)" error={datos.precio ? errores.precio : null}>
          <input id="a-precio" inputMode="decimal" value={datos.precio} onChange={(e) => cambiar("precio", e.target.value)} />
        </Campo>
        <Campo id="a-costo" etiqueta="Costo promedio (L)" error={errores.costo}
          ayuda={conMovimientos ? "Ya tiene movimientos: lo recalculan las compras." : "0 para muestras médicas."}>
          <input id="a-costo" inputMode="decimal" value={datos.costoPromedio} disabled={conMovimientos}
            onChange={(e) => cambiar("costoPromedio", e.target.value)} />
        </Campo>
        <Campo id="a-minima" etiqueta="Existencia mínima" error={errores.minima}
          ayuda={datos.controlaInventario ? "Avisa cuando la existencia baja de aquí." : "Solo con control de inventario."}>
          <input id="a-minima" inputMode="numeric" value={datos.existenciaMinima} disabled={!datos.controlaInventario}
            onChange={(e) => cambiar("existenciaMinima", e.target.value.replace(/\D/g, ""))} />
        </Campo>
      </div>
      <label className="mnt-casilla">
        <input
          type="checkbox"
          checked={datos.controlaInventario}
          disabled={conMovimientos}
          onChange={(e) =>
            setDatos((d) => ({ ...d, controlaInventario: e.target.checked, existenciaMinima: e.target.checked ? d.existenciaMinima : "0" }))
          }
        />
        Controla inventario
      </label>
      {conMovimientos ? (
        <Alerta tipo="info">El artículo ya tiene movimientos: el costo promedio y el control de inventario ya no se editan.</Alerta>
      ) : (
        <Alerta tipo="info">La existencia no se edita aquí: se carga con un ajuste "Inventario inicial" en Inventario.</Alerta>
      )}
    </FormularioModal>
  );
}

// MNT-03 Artículos.
export default function Articulos() {
  const [opciones, setOpciones] = useState({ categorias: [], impuestos: [] });
  const [error, setError] = useState(null);

  useEffect(() => {
    articulos.opciones().then(setOpciones).catch(setError);
  }, []);

  return (
    <PantallaCatalogo
      codigo="MNT-03"
      singular="artículo"
      plural="Artículos"
      servicio={articulos}
      idDe={(a) => a.articuloId}
      nombreDe={(a) => a.nombre}
      placeholder="Código, nombre o presentación"
      antes={<MensajeError error={error} />}
      filtrosExtra={{
        valores: { categoriaArticuloId: "" },
        render: (filtros, cambiar) => (
          <Campo id="MNT-03-categoria" etiqueta="Categoría">
            <select id="MNT-03-categoria" value={filtros.categoriaArticuloId}
              onChange={(e) => cambiar("categoriaArticuloId", e.target.value)}>
              <option value="">Todas</option>
              {opciones.categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </Campo>
        ),
      }}
      columnas={[
        { titulo: "Código", celda: (a) => a.codigo ?? vacio, clase: "nowrap" },
        {
          titulo: "Nombre",
          celda: (a) => (
            <>
              <strong>{a.nombre}</strong>
              {a.presentacion && <span className="suave"> · {a.presentacion}</span>}
            </>
          ),
        },
        { titulo: "Categoría", celda: (a) => a.categoriaNombre },
        { titulo: "Precio sin ISV", celda: (a) => dinero(a.precio), clase: "nowrap numero" },
        { titulo: "Costo promedio", celda: (a) => costo(a.costoPromedio), clase: "nowrap numero" },
        { titulo: "Impuesto", celda: (a) => a.impuestoNombre, clase: "nowrap" },
        {
          titulo: "Inventario",
          celda: (a) => (a.controlaInventario ? `Mínima ${a.existenciaMinima}` : <span className="suave">No controla</span>),
          clase: "nowrap",
        },
      ]}
      formulario={(p) => <FormularioArticulo {...p} opciones={opciones} />}
    />
  );
}
