import { FileText, Pencil, Receipt } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import Alerta from "../../componentes/Alerta.jsx";
import Boton from "../../componentes/Boton.jsx";
import Campo from "../../componentes/Campo.jsx";
import MensajeError from "../../componentes/MensajeError.jsx";
import Modal from "../../componentes/Modal.jsx";
import Pagina from "../../componentes/Pagina.jsx";
import Tarjeta from "../../componentes/Tarjeta.jsx";
import { useSesion } from "../../seguridad/sesion.js";
import { editarTipoDocumento, listarTiposDocumento } from "../../services/cfg.js";
import { numeroRecibo } from "./cfg.js";

const P = "CFG-03";

// CFG-03 Tipos de documento: Factura SAR (numera con el CAI) y Recibo interno (serie propia).
// Solo se edita el nombre; del recibo también el prefijo y el correlativo, que solo sube.
export default function TiposDocumento() {
  const { puede } = useSesion();
  const [tipos, setTipos] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [editando, setEditando] = useState(null);

  const cargar = useCallback(
    () =>
      listarTiposDocumento()
        .then((t) => {
          setTipos(t);
          setError(null);
        })
        .catch(setError),
    []
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  return (
    <Pagina>
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      {!editando && <MensajeError error={error} />}
      <div className="tipos-documento">
        {tipos?.map((t) => {
          const Icono = t.esFiscal ? FileText : Receipt;
          return (
            <Tarjeta
              key={t.tipoDocumentoId}
              titulo={
                <span className="tipo-titulo">
                  <Icono size={20} aria-hidden="true" />
                  {t.nombre}
                </span>
              }
              subtitulo={t.esFiscal ? "Documento fiscal SAR" : "Documento interno, no fiscal"}
              acciones={
                puede(P, "EDITAR") && (
                  <Boton tamano="chico" icono={Pencil} onClick={() => setEditando(t)}>
                    Editar
                  </Boton>
                )
              }
            >
              <dl className="cai-datos">
                <div>
                  <dt>Próximo número</dt>
                  <dd className="tipo-numero">{t.proximoNumero ?? <span className="suave">Sin CAI activo</span>}</dd>
                </div>
                <div>
                  <dt>Numeración</dt>
                  <dd>
                    {t.esFiscal
                      ? "Establecimiento, punto de emisión, tipo y número del CAI (Parámetros SAR)."
                      : `Prefijo ${t.prefijo} y ${t.digitos} dígitos. Nunca consume números del rango SAR.`}
                  </dd>
                </div>
              </dl>
            </Tarjeta>
          );
        })}
      </div>

      {editando && (
        <FormularioTipo
          tipo={editando}
          alCerrar={() => setEditando(null)}
          alGuardar={async (datos) => {
            await editarTipoDocumento(editando.tipoDocumentoId, datos);
            setEditando(null);
            setAviso("Tipo de documento guardado.");
            await cargar();
          }}
        />
      )}
    </Pagina>
  );
}

function FormularioTipo({ tipo, alCerrar, alGuardar }) {
  const [nombre, setNombre] = useState(tipo.nombre);
  const [prefijo, setPrefijo] = useState(tipo.prefijo ?? "");
  const [numero, setNumero] = useState(tipo.numeroSiguiente ? String(tipo.numeroSiguiente) : "");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const recibo = !tipo.esFiscal;
  const n = Number(numero);
  const baja = recibo && n < tipo.numeroSiguiente;
  const prefijoOk = !recibo || /^[A-Z0-9-]{1,10}$/.test(prefijo);
  const numeroOk = !recibo || (n >= 1 && n <= 999999 && !baja);

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await alGuardar({
        nombre: nombre.trim(),
        prefijo: recibo && prefijo !== tipo.prefijo ? prefijo : null,
        numeroSiguiente: recibo && n !== tipo.numeroSiguiente ? n : null,
      });
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={`Editar ${tipo.nombre}`} alCerrar={alCerrar}>
      <form className="formulario" onSubmit={enviar} noValidate>
        <Campo id="t-nombre" etiqueta="Nombre">
          <input id="t-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={100} autoFocus />
        </Campo>
        {recibo && (
          <>
            <div className="cfg-rejilla">
              <Campo id="t-prefijo" etiqueta="Prefijo" ayuda="De 1 a 10 letras, números o guiones."
                error={prefijoOk ? null : "Prefijo no válido."}>
                <input id="t-prefijo" value={prefijo} onChange={(e) => setPrefijo(e.target.value.toUpperCase())} maxLength={10} />
              </Campo>
              <Campo id="t-numero" etiqueta="Número siguiente"
                ayuda={`Solo puede subir (actual: ${tipo.numeroSiguiente}).`}
                error={baja ? "El correlativo del recibo no puede bajar." : null}>
                <input id="t-numero" inputMode="numeric" value={numero} onChange={(e) => setNumero(e.target.value.replace(/\D/g, ""))} maxLength={6} />
              </Campo>
            </div>
            {prefijoOk && numeroOk && <Alerta tipo="info">Próximo recibo: {numeroRecibo(prefijo, n)}</Alerta>}
            {(n !== tipo.numeroSiguiente || prefijo !== tipo.prefijo) && (
              <Alerta tipo="aviso">
                El cambio queda en la bitácora. Si el correlativo sube, el reporte de recibos mostrará el salto con este cambio.
              </Alerta>
            )}
          </>
        )}
        <MensajeError error={error} />
        <div className="modal-pie">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={enviando || !nombre.trim() || !prefijoOk || !numeroOk}>
            {enviando ? "Guardando…" : "Guardar"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
