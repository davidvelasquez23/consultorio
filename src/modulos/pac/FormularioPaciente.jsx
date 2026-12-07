import { useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import { pacientes } from "../../services/pac.js";
import {
  errorDeCorreo,
  errorDeIdentificacion,
  errorDeNacimiento,
  errorDeRtnPaciente,
  formatearIdentidad,
  limpiarIdentificacion,
  TIPOS_IDENTIFICACION,
  TIPOS_SANGRE,
} from "./pac.js";

const opcional = (t) => (t?.trim() ? t.trim() : null);

// Crear o editar un paciente (PAC-01; también desde la agenda). item null = nuevo.
// Si la base avisa de un posible duplicado (409 DUPLICADO), muestra el aviso con el paciente
// existente y deja "Guardar de todos modos" (F4A-2).
export default function FormularioPaciente({ item, hoy, alCerrar, alGuardado }) {
  const [d, setD] = useState({
    tipoIdentificacion: item?.tipoIdentificacion ?? "",
    numeroIdentificacion:
      item?.tipoIdentificacion === "IDENTIDAD" ? formatearIdentidad(item.numeroIdentificacion) : (item?.numeroIdentificacion ?? ""),
    nombres: item?.nombres ?? "",
    apellidos: item?.apellidos ?? "",
    fechaNacimiento: item?.fechaNacimiento ?? "",
    sexo: item?.sexo ?? "",
    tipoSangre: item?.tipoSangre ?? "",
    telefono: item?.telefono ?? "",
    correo: item?.correo ?? "",
    direccion: item?.direccion ?? "",
    contactoEmergenciaNombre: item?.contactoEmergenciaNombre ?? "",
    contactoEmergenciaTelefono: item?.contactoEmergenciaTelefono ?? "",
    rtn: item?.rtn ?? "",
  });
  const [error, setError] = useState(null);
  const [duplicado, setDuplicado] = useState(null); // mensaje del aviso
  const [enviando, setEnviando] = useState(false);

  const cambiar = (campo, valor) => {
    setDuplicado(null);
    setD((x) => ({ ...x, [campo]: valor }));
  };

  const errores = {
    identificacion: errorDeIdentificacion(d.tipoIdentificacion, d.numeroIdentificacion),
    nacimiento: d.fechaNacimiento ? errorDeNacimiento(d.fechaNacimiento, hoy) : null,
    correo: errorDeCorreo(d.correo),
    rtn: errorDeRtnPaciente(d.rtn),
  };
  const valido =
    d.nombres.trim() !== "" &&
    d.apellidos.trim() !== "" &&
    d.fechaNacimiento !== "" &&
    d.sexo !== "" &&
    Object.values(errores).every((e) => !e);

  async function guardar(confirmarDuplicado) {
    setError(null);
    setEnviando(true);
    const numero = limpiarIdentificacion(d.numeroIdentificacion);
    const datos = {
      tipoIdentificacion: d.tipoIdentificacion && numero ? d.tipoIdentificacion : null,
      numeroIdentificacion: d.tipoIdentificacion && numero ? numero : null,
      nombres: d.nombres.trim(),
      apellidos: d.apellidos.trim(),
      fechaNacimiento: d.fechaNacimiento,
      sexo: d.sexo,
      tipoSangre: d.tipoSangre || null,
      telefono: opcional(d.telefono),
      correo: opcional(d.correo),
      direccion: opcional(d.direccion),
      contactoEmergenciaNombre: opcional(d.contactoEmergenciaNombre),
      contactoEmergenciaTelefono: opcional(d.contactoEmergenciaTelefono),
      rtn: opcional(d.rtn),
      confirmarDuplicado,
    };
    try {
      const guardado = item ? await pacientes.editar(item.pacienteId, datos) : await pacientes.crear(datos);
      alGuardado(guardado);
    } catch (err) {
      if (err.esConfirmacion && err.confirmacion === "DUPLICADO") setDuplicado(err.message);
      else setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={item ? `Editar ${item.nombres} ${item.apellidos}` : "Nuevo paciente"} ancho="ancho" alCerrar={alCerrar}>
      <form
        className="formulario"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          guardar(false);
        }}
      >
        <div className="pac-rejilla">
          <Campo id="p-nombres" etiqueta="Nombres">
            <input id="p-nombres" value={d.nombres} onChange={(e) => cambiar("nombres", e.target.value)} maxLength={100} autoFocus />
          </Campo>
          <Campo id="p-apellidos" etiqueta="Apellidos">
            <input id="p-apellidos" value={d.apellidos} onChange={(e) => cambiar("apellidos", e.target.value)} maxLength={100} />
          </Campo>
          <Campo id="p-nacimiento" etiqueta="Fecha de nacimiento" error={errores.nacimiento}>
            <input id="p-nacimiento" type="date" value={d.fechaNacimiento} min="1900-01-01" max={hoy}
              onChange={(e) => cambiar("fechaNacimiento", e.target.value)} />
          </Campo>
          <Campo id="p-sexo" etiqueta="Sexo">
            <select id="p-sexo" value={d.sexo} onChange={(e) => cambiar("sexo", e.target.value)}>
              <option value="">Seleccione…</option>
              <option value="F">Femenino</option>
              <option value="M">Masculino</option>
            </select>
          </Campo>
          <Campo id="p-tipo-id" etiqueta="Identificación (opcional)">
            <select
              id="p-tipo-id"
              value={d.tipoIdentificacion}
              onChange={(e) => {
                const tipo = e.target.value;
                cambiar("tipoIdentificacion", tipo);
                if (tipo === "IDENTIDAD") cambiar("numeroIdentificacion", formatearIdentidad(d.numeroIdentificacion));
              }}
            >
              <option value="">Sin identificación</option>
              {TIPOS_IDENTIFICACION.map((t) => (
                <option key={t.codigo} value={t.codigo}>
                  {t.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="p-numero-id" etiqueta="Número" error={errores.identificacion}
            ayuda={d.tipoIdentificacion === "IDENTIDAD" ? "0801-1990-12345" : d.tipoIdentificacion ? "Letras y números" : null}>
            <input
              id="p-numero-id"
              value={d.numeroIdentificacion}
              disabled={!d.tipoIdentificacion}
              maxLength={d.tipoIdentificacion === "IDENTIDAD" ? 15 : 24}
              inputMode={d.tipoIdentificacion === "IDENTIDAD" ? "numeric" : "text"}
              onChange={(e) =>
                cambiar(
                  "numeroIdentificacion",
                  d.tipoIdentificacion === "IDENTIDAD" ? formatearIdentidad(e.target.value) : e.target.value.toUpperCase()
                )
              }
            />
          </Campo>
          <Campo id="p-sangre" etiqueta="Tipo de sangre (opcional)">
            <select id="p-sangre" value={d.tipoSangre} onChange={(e) => cambiar("tipoSangre", e.target.value)}>
              <option value="">No indicado</option>
              {TIPOS_SANGRE.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="p-telefono" etiqueta="Teléfono (opcional)">
            <input id="p-telefono" type="tel" value={d.telefono} onChange={(e) => cambiar("telefono", e.target.value)} maxLength={50} />
          </Campo>
          <Campo id="p-correo" etiqueta="Correo (opcional)" error={errores.correo}>
            <input id="p-correo" type="email" value={d.correo} onChange={(e) => cambiar("correo", e.target.value)} maxLength={150} />
          </Campo>
          <Campo id="p-direccion" etiqueta="Dirección (opcional)" className="pac-ancho-completo">
            <input id="p-direccion" value={d.direccion} onChange={(e) => cambiar("direccion", e.target.value)} maxLength={300} />
          </Campo>
          <Campo id="p-contacto" etiqueta="Contacto de emergencia (opcional)">
            <input id="p-contacto" value={d.contactoEmergenciaNombre}
              onChange={(e) => cambiar("contactoEmergenciaNombre", e.target.value)} maxLength={150} placeholder="Nombre" />
          </Campo>
          <Campo id="p-contacto-tel" etiqueta="Teléfono del contacto">
            <input id="p-contacto-tel" type="tel" value={d.contactoEmergenciaTelefono}
              onChange={(e) => cambiar("contactoEmergenciaTelefono", e.target.value)} maxLength={50} />
          </Campo>
          <Campo id="p-rtn" etiqueta="RTN (opcional)" error={errores.rtn} ayuda="Para facturar; puede ser el de un familiar.">
            <input id="p-rtn" inputMode="numeric" value={d.rtn} maxLength={14}
              onChange={(e) => cambiar("rtn", e.target.value.replace(/\D/g, ""))} />
          </Campo>
        </div>

        {duplicado && (
          <Alerta tipo="aviso">
            {duplicado}
            <div className="grupo-botones pac-confirmar">
              <Boton tamano="chico" onClick={() => setDuplicado(null)}>
                Revisar
              </Boton>
              <Boton tamano="chico" variante="primario" disabled={enviando} onClick={() => guardar(true)}>
                Guardar de todos modos
              </Boton>
            </div>
          </Alerta>
        )}
        <MensajeError error={error} />
        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={enviando || !valido || Boolean(duplicado)}>
            {enviando ? "Guardando…" : "Guardar"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
