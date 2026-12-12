import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from "react-router";
import { ConsultorioContext } from "./consultorio.js";
import Layout from "./layout/Layout.jsx";
import { alSesionInvalida } from "./services/api.js";
import { obtenerSesion } from "./services/sesion.js";

// Cada módulo es un chunk propio. Rutas: /<módulo>/<código>; las pantallas llegan por fases.
const Login = lazy(() => import("./modulos/seg/Login.jsx"));
const Inicio = lazy(() => import("./modulos/inicio/Inicio.jsx"));
const Seg = lazy(() => import("./modulos/seg/Seg.jsx"));
const Cfg = lazy(() => import("./modulos/cfg/Cfg.jsx"));
const Mnt = lazy(() => import("./modulos/mnt/Mnt.jsx"));
const Pac = lazy(() => import("./modulos/pac/Pac.jsx"));
const Cli = lazy(() => import("./modulos/cli/Cli.jsx"));
const Inv = lazy(() => import("./modulos/inv/Inv.jsx"));
const Fac = lazy(() => import("./modulos/fac/Fac.jsx"));
const Egr = lazy(() => import("./modulos/egr/Egr.jsx"));
const Rep = lazy(() => import("./modulos/rep/Rep.jsx"));
const Dsh = lazy(() => import("./modulos/dsh/Dsh.jsx"));
// Impresiones clínicas: pestaña propia, fuera del layout (la API valida el permiso IMPRIMIR).
const Impresion = lazy(() => import("./modulos/cli/Impresion.jsx"));
// Impresiones de inventario (ajuste y kárdex).
const ImpresionInv = lazy(() => import("./modulos/inv/ImpresionInv.jsx"));
// Hoja matricial de facturación (FAC-02).
const ImpresionFac = lazy(() => import("./modulos/fac/ImpresionFac.jsx"));
// Cuadre o corte parcial de caja (FAC-05).
const ImpresionCaja = lazy(() => import("./modulos/fac/ImpresionCaja.jsx"));
// Impresiones de reportes (REP-01 a REP-10).
const ImpresionRep = lazy(() => import("./modulos/rep/ImpresionRep.jsx"));

function RutaProtegida({ children }) {
  return obtenerSesion()?.token ? children : <Navigate to="/login" replace />;
}

function RutaPublica({ children }) {
  return obtenerSesion()?.token ? <Navigate to="/" replace /> : children;
}

// Si la API responde 401 (sesión vencida, usuario o rol desactivado), vuelve al login.
function VigilanteSesion() {
  const navigate = useNavigate();
  useEffect(() => {
    alSesionInvalida(() => navigate("/login", { replace: true }));
  }, [navigate]);
  return null;
}

export default function App({ consultorio }) {
  return (
    <ConsultorioContext.Provider value={consultorio}>
      <BrowserRouter>
        <VigilanteSesion />
        <Suspense fallback={<div className="cargando">Cargando…</div>}>
          <Routes>
            <Route path="/login" element={<RutaPublica><Login /></RutaPublica>} />
            <Route path="/imprimir/:tipo/:id" element={<RutaProtegida><Impresion /></RutaProtegida>} />
            <Route path="/imprimir/inv/:tipo/:id" element={<RutaProtegida><ImpresionInv /></RutaProtegida>} />
            <Route path="/imprimir/fac/:id" element={<RutaProtegida><ImpresionFac /></RutaProtegida>} />
            <Route path="/imprimir/fac/:id/copia" element={<RutaProtegida><ImpresionFac reimpresion /></RutaProtegida>} />
            <Route path="/imprimir/fac/caja/:id" element={<RutaProtegida><ImpresionCaja /></RutaProtegida>} />
            <Route path="/imprimir/rep/:codigo" element={<RutaProtegida><ImpresionRep /></RutaProtegida>} />
            <Route path="/" element={<RutaProtegida><Layout /></RutaProtegida>}>
              <Route index element={<Inicio />} />
              <Route path="seg/*" element={<Seg />} />
              <Route path="cfg/*" element={<Cfg />} />
              <Route path="mnt/*" element={<Mnt />} />
              <Route path="pac/*" element={<Pac />} />
              <Route path="cli/*" element={<Cli />} />
              <Route path="inv/*" element={<Inv />} />
              <Route path="fac/*" element={<Fac />} />
              <Route path="egr/*" element={<Egr />} />
              <Route path="rep/*" element={<Rep />} />
              <Route path="dsh/*" element={<Dsh />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ConsultorioContext.Provider>
  );
}
