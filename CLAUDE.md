# Consultorio médico: Frontend (React + Vite)

Frontend de un sistema de gestión de consultorio médico en Honduras.
**Proyecto nuevo, construido desde cero.** Se publica en Render como Static Site.

La especificación y las reglas generales están en el backend:
- `C:\proyectos\consultorios\consultorio backend\consultorio-api\CLAUDE.md`
- `C:\proyectos\consultorios\consultorio backend\consultorio-api\docs\especificacion.md`

## Estructura

- React + Vite + React Router.
- Una carpeta por módulo (`seg`, `cfg`, `mnt`, `pac`, `cli`, `inv`, `fac`, `egr`, `rep`, `dsh`); cada módulo es un chunk cargado con `React.lazy`.
- Rutas `/<módulo>/<código>` (por ejemplo `/fac/FAC-01`).
- Menú lateral izquierdo construido según los permisos del usuario.
- Llamadas a la API solo desde `services/*.js` mediante un cliente `api()` que agrega el token.
- URL de la API en una variable de entorno de Vite (`VITE_API_URL`), nunca escrita en código.
- "Hoy" y el último mes cerrado vienen de `GET /api/sistema/fecha`, nunca del reloj del navegador.
- Impresiones en otra pestaña (HTML + CSS `@page`); la sesión se copia por `sessionStorage`.
- **Colores:** solo variables CSS de `src/tema/tema.css` (`--color-primario`, `--color-secundario`, `--color-texto-primario`, `--color-texto-secundario` y las neutras). Ningún componente usa colores fijos (lo verifica `src/tema/sinColoresFijos.test.js`). Los colores del consultorio se aplican al cargar, antes del login, desde `GET /api/sistema/consultorio-publico`.
- Listados con tope: mostrar "Mostrando N de M; ajusta los filtros" cuando `truncado` es verdadero.

## Reglas

- Antes de cada commit: `npm run lint`, `npm test` y `npm run build` limpios.
- Rama `dav_cambios`. Nunca commit ni push a `main`. No hacer push sin autorización.
- Hook local `.githooks/pre-commit` (activo con `git config core.hooksPath .githooks`): rechaza cualquier commit en `main`. Detalles y cómo se desactiva en la Fase 10, en el `CLAUDE.md` del backend (sección Git).
- Prefijo de commit igual al del backend cuando el cambio va junto: `fase<N>(<pantalla>): ...`.
