import { Pencil } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { categoriasArticulo, categoriasGasto, formasPago, impuestos, proveedores, servicios } from "../../services/cat.js";
import { aNumero, dinero, errorDePorcentaje, errorDePrecio, errorDeRtn, limpiarRtn, opcional, porcentaje } from "./mnt.js";
import PantallaCatalogo, { FormularioModal } from "./PantallaCatalogo.jsx";

const vacio = <span className="suave">—</span>;

// Formulario de los catálogos que solo tienen nombre.
function FormularioNombre({ titulo, item, alCerrar, alGuardar, ayuda }) {
  const [nombre, setNombre] = useState(item?.nombre ?? "");
  return (
    <FormularioModal
      titulo={item ? `Editar ${item.nombre}` : titulo}
      valido={nombre.trim() !== ""}
      alCerrar={alCerrar}
      alEnviar={() => alGuardar({ nombre: nombre.trim() })}
    >
      <Campo id="c-nombre" etiqueta="Nombre" ayuda={ayuda}>
        <input id="c-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={100} autoFocus />
      </Campo>
    </FormularioModal>
  );
}

// ---------- MNT-04 Categorías de artículos ----------

export function CategoriasArticulo() {
  return (
    <PantallaCatalogo
      codigo="MNT-04"
      singular="categoría"
      plural="Categorías de artículos"
      genero="a"
      servicio={categoriasArticulo}
      idDe={(c) => c.categoriaArticuloId}
      nombreDe={(c) => c.nombre}
      columnas={[
        { titulo: "Nombre", celda: (c) => <strong>{c.nombre}</strong> },
        { titulo: "Artículos activos", celda: (c) => c.articulosActivos, clase: "centro" },
      ]}
      bloqueoEstado={(c) =>
        c.articulosActivos > 0 ? `Tiene ${c.articulosActivos} artículo(s) activo(s): desactívelos o cámbielos de categoría.` : null
      }
      formulario={(p) => <FormularioNombre titulo="Nueva categoría de artículos" {...p} />}
    />
  );
}

// ---------- MNT-06 Formas de pago ----------

export function FormasPago() {
  return (
    <PantallaCatalogo
      codigo="MNT-06"
      singular="forma de pago"
      plural="Formas de pago"
      genero="a"
      servicio={formasPago}
      idDe={(f) => f.formaPagoId}
      nombreDe={(f) => f.nombre}
      columnas={[
        {
          titulo: "Nombre",
          celda: (f) => (
            <>
              <strong>{f.nombre}</strong>
              {f.esEfectivo && <span className="etiqueta etiqueta-info">Cuenta en la caja</span>}
            </>
          ),
        },
      ]}
      bloqueoEstado={(f) => (f.esEfectivo ? "La forma en efectivo no se desactiva: es la que cuenta en la caja." : null)}
      formulario={(p) => <FormularioNombre titulo="Nueva forma de pago" {...p} />}
    />
  );
}

// ---------- MNT-07 Categorías de gasto ----------

export function CategoriasGasto() {
  const { puede } = useSesion();
  return (
    <PantallaCatalogo
      codigo="MNT-07"
      singular="categoría"
      plural="Categorías de gasto"
      genero="a"
      servicio={categoriasGasto}
      idDe={(c) => c.categoriaGastoId}
      nombreDe={(c) => c.nombre}
      columnas={[
        {
          titulo: "Nombre",
          celda: (c) => (
            <>
              <strong>{c.nombre}</strong>
              {c.esSistema && <span className="etiqueta etiqueta-info">Del sistema</span>}
            </>
          ),
        },
      ]}
      bloqueoEstado={(c) => (c.esSistema ? "Las categorías del sistema no se desactivan." : null)}
      antes={
        puede("MNT-07", "VER") && (
          <Alerta tipo="info">
            Las categorías del sistema las usan las compras y el consumo de insumos: no se editan ni se usan en gastos manuales.
          </Alerta>
        )
      }
      formulario={({ item, ...p }) =>
        item?.esSistema ? (
          <FormularioModal titulo={item.nombre} valido={false} alCerrar={p.alCerrar} alEnviar={() => {}}>
            <Alerta tipo="aviso">Esta categoría es del sistema y no se edita.</Alerta>
          </FormularioModal>
        ) : (
          <FormularioNombre titulo="Nueva categoría de gasto" item={item} {...p} />
        )
      }
    />
  );
}

// ---------- MNT-08 Proveedores ----------

function FormularioProveedor({ item, alCerrar, alGuardar }) {
  const [datos, setDatos] = useState({
    nombre: item?.nombre ?? "",
    rtn: item?.rtn ?? "",
    telefono: item?.telefono ?? "",
    contacto: item?.contacto ?? "",
  });
  const cambiar = (campo, valor) => setDatos({ ...datos, [campo]: valor });
  const errorRtn = errorDeRtn(datos.rtn);

  return (
    <FormularioModal
      titulo={item ? `Editar ${item.nombre}` : "Nuevo proveedor"}
      valido={datos.nombre.trim() !== "" && !errorRtn}
      alCerrar={alCerrar}
      alEnviar={() =>
        alGuardar({
          nombre: datos.nombre.trim(),
          rtn: opcional(datos.rtn),
          telefono: opcional(datos.telefono),
          contacto: opcional(datos.contacto),
        })
      }
    >
      <Campo id="p-nombre" etiqueta="Nombre">
        <input id="p-nombre" value={datos.nombre} onChange={(e) => cambiar("nombre", e.target.value)} maxLength={150} autoFocus />
      </Campo>
      <div className="mnt-rejilla">
        <Campo id="p-rtn" etiqueta="RTN (opcional)" ayuda="14 dígitos, sin guiones." error={datos.rtn ? errorRtn : null}>
          <input id="p-rtn" inputMode="numeric" value={datos.rtn} onChange={(e) => cambiar("rtn", limpiarRtn(e.target.value))} />
        </Campo>
        <Campo id="p-telefono" etiqueta="Teléfono (opcional)">
          <input id="p-telefono" value={datos.telefono} onChange={(e) => cambiar("telefono", e.target.value)} maxLength={50} />
        </Campo>
      </div>
      <Campo id="p-contacto" etiqueta="Contacto (opcional)">
        <input id="p-contacto" value={datos.contacto} onChange={(e) => cambiar("contacto", e.target.value)} maxLength={150} />
      </Campo>
    </FormularioModal>
  );
}

export function Proveedores() {
  return (
    <PantallaCatalogo
      codigo="MNT-08"
      singular="proveedor"
      plural="Proveedores"
      servicio={proveedores}
      idDe={(p) => p.proveedorId}
      nombreDe={(p) => p.nombre}
      placeholder="Nombre, RTN o contacto"
      columnas={[
        { titulo: "Nombre", celda: (p) => <strong>{p.nombre}</strong> },
        { titulo: "RTN", celda: (p) => p.rtn ?? vacio, clase: "nowrap" },
        { titulo: "Teléfono", celda: (p) => p.telefono ?? vacio, clase: "nowrap" },
        { titulo: "Contacto", celda: (p) => p.contacto ?? vacio },
      ]}
      formulario={(p) => <FormularioProveedor {...p} />}
    />
  );
}

// ---------- MNT-02 Servicios ----------

function FormularioServicio({ item, alCerrar, alGuardar, impuestosDisponibles }) {
  const [nombre, setNombre] = useState(item?.nombre ?? "");
  const [precio, setPrecio] = useState(item ? String(item.precio) : "");
  const [impuestoId, setImpuestoId] = useState(item ? String(item.impuestoId) : "");
  const errorPrecio = errorDePrecio(precio);

  return (
    <FormularioModal
      titulo={item ? `Editar ${item.nombre}` : "Nuevo servicio"}
      valido={nombre.trim() !== "" && !errorPrecio && impuestoId !== ""}
      alCerrar={alCerrar}
      alEnviar={() => alGuardar({ nombre: nombre.trim(), precio: aNumero(precio), impuestoId: Number(impuestoId) })}
    >
      <Campo id="s-nombre" etiqueta="Nombre">
        <input id="s-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={150} autoFocus />
      </Campo>
      <div className="mnt-rejilla">
        <Campo id="s-precio" etiqueta="Precio sin ISV (L)" error={precio ? errorPrecio : null}
          ayuda="Un servicio gratis se factura con 100 % de descuento.">
          <input id="s-precio" inputMode="decimal" value={precio} onChange={(e) => setPrecio(e.target.value)} />
        </Campo>
        <Campo id="s-impuesto" etiqueta="Impuesto">
          <select id="s-impuesto" value={impuestoId} onChange={(e) => setImpuestoId(e.target.value)}>
            <option value="">Seleccione…</option>
            {impuestosDisponibles.map((i) => (
              <option key={i.impuestoId} value={i.impuestoId}>
                {i.nombre} ({porcentaje(i.porcentaje)})
              </option>
            ))}
          </select>
        </Campo>
      </div>
      <Alerta tipo="info">Los servicios nunca controlan inventario.</Alerta>
    </FormularioModal>
  );
}

export function Servicios() {
  const [opciones, setOpciones] = useState({ impuestos: [] });
  const [error, setError] = useState(null);
  useEffect(() => {
    servicios.opciones().then(setOpciones).catch(setError);
  }, []);

  return (
    <PantallaCatalogo
      codigo="MNT-02"
      singular="servicio"
      plural="Servicios"
      servicio={servicios}
      idDe={(s) => s.servicioId}
      nombreDe={(s) => s.nombre}
      antes={<MensajeError error={error} />}
      columnas={[
        { titulo: "Nombre", celda: (s) => <strong>{s.nombre}</strong> },
        { titulo: "Precio sin ISV", celda: (s) => dinero(s.precio), clase: "nowrap numero" },
        { titulo: "Impuesto", celda: (s) => s.impuestoNombre, clase: "nowrap" },
      ]}
      formulario={(p) => <FormularioServicio {...p} impuestosDisponibles={opciones.impuestos} />}
    />
  );
}

// ---------- MNT-05 Impuestos ----------

function FormularioImpuesto({ impuesto, alCerrar, alGuardar }) {
  const exento = impuesto.codigo === "EXENTO";
  const [nombre, setNombre] = useState(impuesto.nombre);
  const [valor, setValor] = useState(String(impuesto.porcentaje));
  const errorValor = errorDePorcentaje(valor, exento);

  return (
    <FormularioModal
      titulo={`Editar ${impuesto.nombre}`}
      valido={nombre.trim() !== "" && !errorValor}
      alCerrar={alCerrar}
      alEnviar={() => alGuardar({ nombre: nombre.trim(), porcentaje: aNumero(valor) })}
    >
      <Campo id="i-nombre" etiqueta="Nombre">
        <input id="i-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={50} autoFocus />
      </Campo>
      <Campo id="i-porcentaje" etiqueta="Porcentaje" error={errorValor}
        ayuda={exento ? "El impuesto exento siempre es 0 %." : "Mayor que 0 y hasta 100."}>
        <input id="i-porcentaje" inputMode="decimal" value={valor} disabled={exento} onChange={(e) => setValor(e.target.value)} />
      </Campo>
      <Alerta tipo="aviso">El cambio queda en la bitácora y aplica solo a los documentos nuevos.</Alerta>
    </FormularioModal>
  );
}

// No se crean ni se desactivan (F3B-4): solo se editan el nombre y el porcentaje.
export function Impuestos() {
  const { puede } = useSesion();
  const [lista, setLista] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [editando, setEditando] = useState(null);

  const cargar = useCallback(
    () =>
      impuestos
        .listar()
        .then((l) => {
          setLista(l);
          setError(null);
        })
        .catch(setError),
    []
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  const editar = puede("MNT-05", "EDITAR");
  const columna = { EXENTO: "Exento", ISV15: "Gravado 15 %", ISV18: "Gravado 18 %" };

  return (
    <Pagina>
      <Alerta tipo="info">
        Los impuestos no se crean ni se desactivan. Cada uno suma en su columna de los totales aunque cambie su porcentaje.
      </Alerta>
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      {!editando && <MensajeError error={error} />}
      {lista && (
        <Tarjeta titulo="Impuestos" sinRelleno>
          <Tabla etiqueta="Impuestos" hayFilas={lista.length > 0}>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Porcentaje</th>
                <th>Columna de los totales</th>
                {editar && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {lista.map((i) => (
                <tr key={i.impuestoId}>
                  <td>
                    <strong>{i.nombre}</strong>
                  </td>
                  <td className="nowrap numero">{porcentaje(i.porcentaje)}</td>
                  <td className="nowrap">{columna[i.codigo] ?? i.codigo}</td>
                  {editar && (
                    <td>
                      <Boton tamano="chico" icono={Pencil} onClick={() => setEditando(i)}>
                        Editar
                      </Boton>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}
      {editando && (
        <FormularioImpuesto
          impuesto={editando}
          alCerrar={() => setEditando(null)}
          alGuardar={async (datos) => {
            await impuestos.editar(editando.impuestoId, datos);
            setEditando(null);
            setAviso("Impuesto actualizado. El cambio aplica solo a los documentos nuevos.");
            await cargar();
          }}
        />
      )}
    </Pagina>
  );
}
