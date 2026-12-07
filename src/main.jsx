import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { obtenerConsultorioPublico } from "./services/sistema.js";
import { aplicarColores } from "./tema/colores.js";
import "./tema/tema.css";
import "./estilos/base.css";

const raiz = createRoot(document.getElementById("root"));

// Los colores del consultorio se aplican antes de mostrar cualquier pantalla (también el login).
// Si la API no responde, quedan los predeterminados de tema.css.
obtenerConsultorioPublico()
  .catch(() => null)
  .then((consultorio) => {
    if (consultorio) {
      aplicarColores(consultorio);
      document.title = consultorio.nombre;
    }
    raiz.render(
      <StrictMode>
        <App consultorio={consultorio} />
      </StrictMode>
    );
  });
