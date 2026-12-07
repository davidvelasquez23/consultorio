// Mensaje de un ErrorApi con su lista de errores (validación o política de contraseñas).
export default function MensajeError({ error }) {
  if (!error) return null;
  return (
    <div className="alerta alerta-error" role="alert">
      {error.message}
      {error.errores?.length > 0 && (
        <ul>
          {error.errores.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
