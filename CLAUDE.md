# Consultorio médico: Frontend (React + Vite)

Frontend del sistema de gestión de consultorio médico. Publicado en Render como Static Site.

## Contexto de la Fase 10

La Fase 10 migra el backend de SQL Server a PostgreSQL. **Este repo cambia lo mínimo.**
La especificación y las reglas de trabajo están en el backend:

- `C:\proyectos\consultorios\consultorio backend\consultorio-api\CLAUDE.md`
- `C:\proyectos\consultorios\consultorio backend\consultorio-api\docs\plan-fase10-postgresql.md`

## Estructura

- Una carpeta por módulo; cada módulo es un chunk cargado con `React.lazy`.
- Rutas `/<módulo>/<código>` (por ejemplo `/fac/FAC-01`).
- Llamadas a la API en `services/*.js` mediante `api()` con token.
- "Hoy" y el último mes cerrado vienen de `GET /api/sistema/fecha`, nunca del reloj del navegador.
- Impresiones en otra pestaña; la sesión se copia por `sessionStorage`.

## Reglas

- No cambiar pantallas, flujos ni contratos salvo que el backend lo exija.
- Contratos fijos: `{ success, data, message, errors }` y `{ items, totalFilas, limite, truncado }`.
- La URL de la API sale de variable de entorno de Vite (`VITE_...`), nunca escrita en código.
- Antes de cada commit: `npm run lint` y `npm run build` limpios.
- Rama `fase-10-postgresql`. Nunca commit ni push a `main`. No hacer push sin autorización.
- Prefijo de commit igual al del backend cuando el cambio va junto: `fase10(<pantalla>): ...`.
