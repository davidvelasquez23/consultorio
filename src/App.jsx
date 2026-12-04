import { useState } from "react";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5057";

function Login({ onLogin }) {
  const [nombreUsuario, setNombreUsuario] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setCargando(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombreUsuario, contrasena }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setError(json?.message ?? "Usuario o contraseña incorrectos.");
        return;
      }
      localStorage.setItem("token", json.data.token);
      onLogin(json.data.usuario);
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 320, margin: "80px auto", display: "flex", flexDirection: "column", gap: 12 }}>
      <h2>Iniciar sesión</h2>
      <input placeholder="Usuario" value={nombreUsuario} onChange={(e) => setNombreUsuario(e.target.value)} required />
      <input type="password" placeholder="Contraseña" value={contrasena} onChange={(e) => setContrasena(e.target.value)} required />
      <button type="submit" disabled={cargando}>{cargando ? "Entrando..." : "Entrar"}</button>
      {error && <p style={{ color: "crimson", margin: 0 }}>{error}</p>}
    </form>
  );
}

export default function App() {
  const [usuario, setUsuario] = useState(null);

  if (!usuario) return <Login onLogin={setUsuario} />;

  return (
    <div style={{ textAlign: "center", marginTop: 80 }}>
      <h1>Hola Mundo</h1>
      <p>Bienvenido, {usuario.nombreCompleto}</p>
      <button onClick={() => { localStorage.removeItem("token"); setUsuario(null); }}>Cerrar sesión</button>
    </div>
  );
}
