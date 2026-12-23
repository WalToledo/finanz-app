# Estado del proyecto y cómo seguir

Última actualización: 22/12/2026 (noche). Si Walter dice **"seguí con lo que queda"**, arrancá por acá.

## Dónde estamos

- **Fases 0 a 5 terminadas** (código), y la 2b (voz y capturas) con key cargada en Vercel (falta probar una captura real: el 22/12 Gemini estaba saturado): https://finanzapp-wt.vercel.app
  - Fase 4: `/resumen` (mes con comparación, dona por categoría, 12 meses) y `/meta` (proyección con plan y ritmo real).
  - Fase 5: PWA (manifest, íconos con `next/og`, `public/sw.js`), Ajustes con ABM (`/ajustes/[entidad]`), CSV (`/api/exportar`), Web Push (`push_suscripciones`, `push_envios`, función `avisos()`, `/api/cron/[tipo]`, `schedules` en `vercel.json`).
  - Pendientes técnicos resueltos: Suspense por página (`conCarga`), idempotencia al cargar (`clave`), fijos con moneda.
  - Voz y capturas: `src/lib/gemini.ts` + `src/lib/borradores.ts` + `cargar/voz.tsx`. Aparecen solo si existe `GEMINI_API_KEY`. La captura (comprobante o lista de movimientos de Mercado Pago/banco) se achica en el celular a JPEG de 2000 px antes de mandarla.
  - Emojis: Fluent Emoji servidos por `/emoji/[cp]` (`src/components/emoji.tsx`); íconos: Phosphor.
  - Lighthouse: correrlo contra `npm run build` + la config `prod` de `.claude/launch.json`, no contra dev. Accesibilidad, buenas prácticas y SEO dan 100; rendimiento 88–99 en pantallas logueadas por el retraso de 300 ms con que React revela el contenido en streaming.
- Migraciones aplicadas en Neon: `0000` a `0010`.
- Probado en la UI (22/12/2026, con datos de prueba borrados después y saldos confirmados iguales): borrar movimiento, cobrar en otra moneda y deshacer, ABM de clientes (bloqueo con cobros, renombrar, borrar), formulario de fijos, Resumen, Meta y CSV.
- Walter usa la app con **datos reales**.

## Qué sigue (todo depende de Walter)

1. **Variables en Vercel:** cargar `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` y `CRON_SECRET` (están en `.env.local`, generadas el 22/12) y redeployar. Sin eso, el push y los crons no andan en producción (el cron responde 401).
2. **En el iPhone:** Agregar a inicio, abrir desde el ícono, Menú → Activar notificaciones → "Mandar una de prueba". Revisar en el dashboard de Vercel → Schedules que estén `push-semanal` y `push-diario`.
3. **Voz (2b):** Walter confirma los términos del plan gratis de Gemini (puede usar los datos para entrenar), crea la key en Google AI Studio y la carga como `GEMINI_API_KEY` (opcional `GEMINI_MODEL`, default `gemini-3.8-flash`). Después: probar frases reales (ver `docs/plan.md`), el micrófono en la PWA y capturas reales de Mercado Pago (comprobante y lista de movimientos).

Al terminar cada cambio: `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, revisar en 390px, marcar `docs/plan.md`, commit en español y `git push` (Vercel deploya `main` a producción solo).

## Reglas de trabajo que ya acordamos

- **Nunca tocar los datos reales de Walter.** Los tests de base van con `scripts/probar-sql.mts` (usuario falso, todo en `ROLLBACK`). Si hace falta probar en la UI logueado, cargar algo chico, verificarlo y borrarlo por su id con `borrar_movimiento`; después confirmar que los saldos quedaron iguales.
- **No manejar secretos en el chat.** Leer valores de `.env.local` sin imprimirlos. Las claves que tenga que generar Walter (Gemini, etc.) las carga él.
- No aceptar términos ni permisos de OAuth en nombre de Walter sin que lo pida explícitamente.
- Walter prefiere que le pregunte con una recomendación y que avance solo en lo reversible.
- Para trabajo pesado se puede delegar en subagentes; **Codex** (`codex:codex-rescue`) está disponible como writer o revisor extra.
- Next 16 con `cacheComponents`: leer `node_modules/next/dist/docs/` antes de usar APIs de Next (ver `AGENTS.md`).

## Datos útiles

- Vercel: proyecto `finanzas` (región `gru1`), conectado al repo público `WalToledo/finanz-app` (datos personales reemplazados por genéricos en todo el historial).
- Base: Neon `finanzas-db` (Vercel Marketplace). `npm run db:migrar` usa `DATABASE_URL_UNPOOLED` de `.env.local`; después `npm run db:tipos`.
- Google Cloud: proyecto `finanzas-518518`, cliente OAuth "Finanzas web" en modo Testing (Walter es el usuario de prueba). Redirects: `http://localhost:3000/api/auth/callback/google` y el de producción.
- Variables ya cargadas en Vercel y `.env.local`: base, Better Auth, Google, `ALLOWED_EMAIL`. En `.env.local` también VAPID y `CRON_SECRET` (faltan en Vercel). Falta en los dos: `GEMINI_API_KEY`.
- Dev: `npm run dev` (config en `.claude/launch.json`). Para revisar logueado se usa el Chrome de Walter, que ya tiene la sesión de localhost.
