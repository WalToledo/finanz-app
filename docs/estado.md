# Estado del proyecto y cómo seguir

Última actualización: 22/12/2026. Si Walter dice **"seguí con lo que queda"**, arrancá por acá.

## Dónde estamos

- **Fases 0, 1, 2 y 3 terminadas y en producción:** https://finanzas-theta-lyart.vercel.app
  - Login con Google (solo `ALLOWED_EMAIL`), Inicio, Cargar (9 tipos, arqueo, deshacer), Movimientos (lista, filtros, editar, borrar), Personas, Freelance (cobrar en otra moneda, descobrar), Gastos fijos y Más/Ajustes (solo links y "Salir").
- Migraciones aplicadas en Neon: `0000` a `0005` (`db/migrations/`).
- Último commit: "Fase 3: Movimientos, Personas, Freelance y Fijos + arreglos de revisión" en `main`.
- Walter ya usa la app con **datos reales**: hoy solo están los saldos iniciales (MP $ 52.000, Efectivo ARS $ 35.000, Efectivo USD US$ 1.000).

## Qué sigue, en este orden

1. **Verificar lo que quedó sin probar en la UI** (con datos de prueba que se borran después):
   - Borrar un movimiento desde `/movimientos/[id]`.
   - "Cobrado" y "Deshacer" en `/freelance`, incluido cobrar en otra moneda.
2. **Fase 4 — Resumen y meta** (ver `docs/plan.md`): resumen mensual con comparación, gráficos con Recharts (gastos por categoría, últimos 12 meses), pantalla Meta con proyección. Los cálculos van en vistas `v_*` nuevas (migración `0006_...`).
3. **Fase 5 — App y notificaciones:** PWA (manifest, íconos, service worker), Ajustes con CRUD y exportar CSV, Web Push con VAPID y crons de Vercel. Walter tiene que probar "Agregar a inicio" y las notificaciones en su iPhone.
4. **Fase 2b — Cargar por voz con Gemini:** queda al final porque necesita que Walter cree la API key en Google AI Studio y la cargue él (en `.env.local` y en Vercel). Antes, confirmar los términos vigentes del plan gratis.
5. **Pendientes técnicos** listados en `docs/plan.md` (Suspense por página, idempotencia al guardar, moneda de gastos fijos).

Al terminar cada fase: `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, revisar en 390px, marcar `docs/plan.md`, commit en español y `git push` (Vercel deploya `main` a producción solo).

## Reglas de trabajo que ya acordamos

- **Nunca tocar los datos reales de Walter.** Los tests de base van con un usuario falso dentro de una transacción con `ROLLBACK`. Si hace falta probar en la UI logueado, cargar algo chico, verificarlo y borrarlo por su id con `borrar_movimiento`; después confirmar que los saldos quedaron iguales.
- **No manejar secretos en el chat.** Leer valores de `.env.local` sin imprimirlos. Las claves que tenga que generar Walter (Gemini, etc.) las carga él.
- No aceptar términos ni permisos de OAuth en nombre de Walter sin que lo pida explícitamente.
- Walter prefiere que le pregunte con una recomendación y que avance solo en lo reversible.
- Para trabajo pesado se puede delegar en subagentes; **Codex** (`codex:codex-rescue`) está disponible como writer o revisor extra.
- Next 16 con `cacheComponents`: leer `node_modules/next/dist/docs/` antes de usar APIs de Next (ver `AGENTS.md`).

## Datos útiles

- Vercel: proyecto `finanzas` (región `gru1`), conectado al repo privado `WalToledo/finanzas`.
- Base: Neon `finanzas-db` (Vercel Marketplace). `npm run db:migrar` usa `DATABASE_URL_UNPOOLED` de `.env.local`; después `npm run db:tipos`.
- Google Cloud: proyecto `finanzas-518518`, cliente OAuth "Finanzas web" en modo Testing (Walter es el usuario de prueba). Redirects: `http://localhost:3000/api/auth/callback/google` y el de producción.
- Variables ya cargadas en Vercel y `.env.local`: base, Better Auth, Google, `ALLOWED_EMAIL`. Faltan (Fase 5 y 2b): `GEMINI_API_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`.
- Dev: `npm run dev` (config en `.claude/launch.json`). Para revisar logueado se usa el Chrome de Walter, que ya tiene la sesión de localhost.
