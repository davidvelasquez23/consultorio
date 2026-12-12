import { Pencil, Plus, Power, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import { ESTADO_POR_OMISION } from "../../componentes/estado.js";
import FiltroEstado from "../../componentes/FiltroEstado.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tabla from "../../componentes/Tabla.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";

// Pantalla de un catálogo (MNT-01 a MNT-08, CFG-06): filtros, listado con tope, crear, editar y
// activar o desactivar (con EDITAR). Con estado, el filtro muestra los activos por omisión (Fase 9D). Cada pantalla define sus columnas y su formulario.
//
// props:
//   codigo, singular ("servicio"), plural ("Servicios"), genero ("o" | "a")
//   servicio: { listar(filtros), crear?(datos), editar(id, datos), cambiarEstado?(id, activo) }
//   idDe(item), nombreDe(item)
//   columnas: [{ titulo, celda(item), clase? }]
//   formulario({ item, alCerrar, alGuardar(datos) }): devuelve el elemento del formulario (item null = nuevo)
//   placeholder: texto del buscador
//   filtrosExtra: { valores, render(valores, cambiar) } (opcional)
//   bloqueoEstado(item): texto si no se puede desactivar (opcional)
//   accionesExtra(item, recargar): botones adicionales por fila (opcional)
//   antes: contenido sobre el listado (opcional)
export default function PantallaCatalogo({
  codigo,
  singular,
  plural,
  genero = "o",
  servicio,
  idDe,
  nombreDe,
  columnas,
  formulario: renderFormulario,
  placeholder = "Nombre",
  filtrosExtra,
  bloqueoEstado,
  accionesExtra,
  antes,
}) {
  const { puede } = useSesion();
  // Sin cambiarEstado (impuestos) el catálogo no tiene estado: no se filtra.
  const [filtros, setFiltros] = useState(() => ({
    texto: "",
    activo: servicio.cambiarEstado ? ESTADO_POR_OMISION : "",
    ...(filtrosExtra?.valores ?? {}),
  }));
  const [listado, setListado] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [formulario, setFormulario] = useState(null); // { item } (item null = nuevo)
  const [confirmar, setConfirmar] = useState(null); // item a activar o desactivar

  const buscar = useCallback(
    (f) =>
      servicio
        .listar(f)
        .then((l) => {
          setListado(l);
          setError(null);
        })
        .catch(setError),
    [servicio]
  );

  // La primera consulta usa los filtros iniciales (activos por omisión).
  const [inicial] = useState(filtros);
  useEffect(() => {
    buscar(inicial);
  }, [buscar, inicial]);

  const recargar = () => buscar(filtros);
  const crear = puede(codigo, "CREAR") && servicio.crear;
  const editar = puede(codigo, "EDITAR");
  const nuevoTexto = `Nuev${genero} ${singular}`;

  async function cambiarEstado(item) {
    setError(null);
    setAviso(null);
    try {
      await servicio.cambiarEstado(idDe(item), !item.activo);
      const prefijo = singular.charAt(0).toUpperCase() + singular.slice(1);
      setAviso(`${prefijo} ${item.activo ? `desactivad${genero}` : `activad${genero}`}.`);
      await recargar();
    } catch (e) {
      setError(e);
    }
  }

  return (
    <Pagina
      acciones={
        crear && (
          <Boton variante="primario" icono={Plus} onClick={() => setFormulario({ item: null })}>
            {nuevoTexto}
          </Boton>
        )
      }
    >
      {antes}
      <Tarjeta>
        <form
          className="filtros"
          onSubmit={(e) => {
            e.preventDefault();
            buscar(filtros);
          }}
        >
          <Campo id={`${codigo}-texto`} etiqueta="Buscar">
            <input
              id={`${codigo}-texto`}
              value={filtros.texto}
              onChange={(e) => setFiltros({ ...filtros, texto: e.target.value })}
              placeholder={placeholder}
              maxLength={100}
            />
          </Campo>
          {filtrosExtra?.render(filtros, (campo, valor) => setFiltros({ ...filtros, [campo]: valor }))}
          {servicio.cambiarEstado && (
            <FiltroEstado
              id={`${codigo}-estado`}
              valor={filtros.activo}
              alCambiar={(activo) => setFiltros({ ...filtros, activo })}
            />
          )}
          <div className="filtros-acciones">
            <Boton type="submit" icono={Search}>
              Buscar
            </Boton>
          </div>
        </form>
      </Tarjeta>

      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      {!formulario && <MensajeError error={error} />}
      {listado?.truncado && (
        <Alerta tipo="aviso">
          Mostrando {listado.items.length} de {listado.totalFilas}; ajuste los filtros.
        </Alerta>
      )}

      {listado && (
        <Tarjeta titulo={plural} subtitulo={`${listado.totalFilas} en total`} sinRelleno>
          <Tabla etiqueta={plural} hayFilas={listado.items.length > 0} vacia="No hay registros con esos filtros.">
            <thead>
              <tr>
                {columnas.map((c) => (
                  <th key={c.titulo} className={c.clase}>
                    {c.titulo}
                  </th>
                ))}
                {servicio.cambiarEstado && <th>Estado</th>}
                {(editar || accionesExtra) && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {listado.items.map((item) => {
                const bloqueo = item.activo ? bloqueoEstado?.(item) : null;
                return (
                  <tr key={idDe(item)}>
                    {columnas.map((c) => (
                      <td key={c.titulo} className={c.clase}>
                        {c.celda(item)}
                      </td>
                    ))}
                    {servicio.cambiarEstado && (
                      <td>
                        <span className={`etiqueta ${item.activo ? "etiqueta-exito" : "etiqueta-neutra"}`}>
                          {item.activo ? `Activ${genero}` : `Inactiv${genero}`}
                        </span>
                      </td>
                    )}
                    {(editar || accionesExtra) && (
                      <td>
                        <div className="grupo-botones">
                          {editar && (
                            <Boton tamano="chico" icono={Pencil} onClick={() => setFormulario({ item })}>
                              Editar
                            </Boton>
                          )}
                          {editar && servicio.cambiarEstado && (
                            <Boton
                              tamano="chico"
                              icono={Power}
                              variante={item.activo ? "peligro" : "secundario"}
                              disabled={Boolean(bloqueo)}
                              title={bloqueo ?? undefined}
                              onClick={() => setConfirmar(item)}
                            >
                              {item.activo ? "Desactivar" : "Activar"}
                            </Boton>
                          )}
                          {accionesExtra?.(item, recargar)}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </Tabla>
        </Tarjeta>
      )}

      {formulario && (
        renderFormulario({
          item: formulario.item,
          alCerrar: () => setFormulario(null),
          alGuardar: async (datos) => {
            const id = formulario.item ? idDe(formulario.item) : null;
            const guardado = id ? await servicio.editar(id, datos) : await servicio.crear(datos);
            setFormulario(null);
            setAviso(id ? "Cambios guardados." : `${singular.charAt(0).toUpperCase() + singular.slice(1)} cread${genero}.`);
            await recargar();
            return guardado;
          },
        })
      )}

      {confirmar && (
        <Modal
          titulo={confirmar.activo ? `Desactivar ${singular}` : `Activar ${singular}`}
          alCerrar={() => setConfirmar(null)}
          pie={
            <>
              <Boton onClick={() => setConfirmar(null)} autoFocus>
                Cancelar
              </Boton>
              <Boton
                variante={confirmar.activo ? "peligro" : "primario"}
                onClick={() => {
                  const item = confirmar;
                  setConfirmar(null);
                  cambiarEstado(item);
                }}
              >
                {confirmar.activo ? "Desactivar" : "Activar"}
              </Boton>
            </>
          }
        >
          <p>
            {confirmar.activo
              ? `¿Desactivar "${nombreDe(confirmar)}"? Ya no se podrá elegir en las operaciones nuevas.`
              : `¿Activar "${nombreDe(confirmar)}"?`}
          </p>
        </Modal>
      )}
    </Pagina>
  );
}

// Formulario en un modal con Guardar y Cancelar. valido: habilita Guardar.
export function FormularioModal({ titulo, valido = true, alCerrar, alEnviar, ancho, children }) {
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await alEnviar();
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={titulo} alCerrar={alCerrar} ancho={ancho}>
      <form className="formulario" onSubmit={enviar} noValidate>
        {children}
        <MensajeError error={error} />
        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={enviando || !valido}>
            {enviando ? "Guardando…" : "Guardar"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
