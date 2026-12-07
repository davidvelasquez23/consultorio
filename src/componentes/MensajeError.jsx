import Alerta from "./Alerta.jsx";

// Mensaje de un ErrorApi con su lista de errores (validación o política de contraseñas).
export default function MensajeError({ error, className }) {
  if (!error) return null;
  return (
    <Alerta tipo="error" className={className}>
      {error.message}
      {error.errores?.length > 0 && (
        <ul>
          {error.errores.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
    </Alerta>
  );
}
