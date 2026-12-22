# Arquitectura

```
Celular (PWA) ──► Next.js en Vercel ──► Neon Postgres (tablas + vistas v_* + funciones)
                   │  Server Components (pg + Kysely)
                   │  Server Actions
                   │  Better Auth (/api/auth/*) ──► Google OAuth
                   │  /api/cron/*  ◄── Vercel Schedules (vercel.json)
                   └──► Web Push (APNs vía web-push) ──► PWA en el iPhone
```

## Decisiones

| Tema | Decisión | Por qué |
|---|---|---|
| Base de datos | Neon Postgres (plan Free, región São Paulo), creado desde Vercel Marketplace | El plan gratis de Supabase ya estaba lleno. Neon no pausa por inactividad: apaga el cómputo y lo prende solo en la próxima consulta. Las variables llegan solas a Vercel. |
| Lógica | Vistas y funciones SQL | Una sola fuente de verdad; el frontend queda simple. |
| Escrituras compuestas | Funciones de Postgres (`registrar_movimiento`, `cobrar`, `arqueo`) llamadas con `select fn(...)` | Atomicidad. |
| Auth | Better Auth con Google, ids uuid. Un hook rechaza crear usuarios con otro mail que `ALLOWED_EMAIL`; otro corre `sembrar()` en el primer login. `proxy.ts` (Fase 1) manda a /login si no hay sesión. | La URL es pública; solo yo entro. |
| Aislamiento | Sin RLS: toda consulta filtra por el `user_id` de la sesión | Un solo usuario y la base solo se toca desde el servidor. |
| Data fetching | Server Components con Kysely (`src/lib/db`), tipos de kysely-codegen | Menos JS en el celular; consultas tipadas. |
| Migraciones | `.sql` en `db/migrations/` + `scripts/migrar.mts` (tabla `_migraciones`) | SQL plano, sin herramienta extra. |
| Mutaciones | Server Actions + `revalidatePath` | Simple, sin API propia. |
| UI | Tailwind + shadcn/ui (Drawer, Sheet, Tabs, Toggle Group) | Componentes accesibles y lindos en mobile. |
| Gráficos | Recharts | Liviano y suficiente. |
| PWA | `app/manifest.ts`, íconos generados con `next/og` (`app/icon.tsx`, `app/apple-icon.tsx`) y `public/sw.js` propio (sin librería), registrado desde el layout raíz | Instalable, ícono, pantalla completa. El SW no cachea nada: los datos de plata tienen que estar siempre frescos; solo existe para instalar y recibir push. |
| Notificaciones | Web Push: Vercel Schedules (`push-semanal` domingo 21:00 y `push-diario` 10:00, hora Argentina) → `/api/cron/[tipo]` protegido con `CRON_SECRET` → la función `avisos(tipo)` arma los textos en la base → `push_envios` evita repetir → `web-push` (VAPID) a las suscripciones guardadas en `push_suscripciones` | Las quiero en el iPhone, no por mail. iOS 16.4+ con la PWA agregada a inicio; el permiso se pide desde un botón (gesto del usuario). Si una suscripción da 404/410, se borra. |
| Cargar por voz | Botón 🎙️ graba con `MediaRecorder` (audio corto) → Server Action → Gemini (plan gratis de la API, key de Google AI Studio) con el audio + mis cuentas, categorías y personas, y salida estructurada → borradores validados con los mismos esquemas zod de Cargar. Fallback: campo de texto (sirve el dictado del teclado del iPhone) → mismo camino, solo texto. | Cargar hablando es más rápido que tocar. Gemini entiende audio directo (sin paso de transcripción) y el volumen personal entra en el plan gratis. Implementado en `src/lib/gemini.ts` (REST, modelo `GEMINI_MODEL`, default `gemini-3.8-flash`), `src/lib/borradores.ts` (nombres → ids, con tests) y `cargar/voz.tsx`. Se muestra solo si existe `GEMINI_API_KEY`. "Guardar todo" usa `registrar_movimientos` (todo o nada). Pendiente de Walter: términos del plan gratis y la key. |
| Idempotencia | Cargar manda una `clave` uuid por carga; `registrar_movimiento(user, p, clave)` devuelve el movimiento ya creado si se reintenta | Si se corta la red al guardar, no se duplica. |
| Backups | Botón "Exportar CSV" en Ajustes (`/api/exportar`) + push mensual recordando bajarlo | El plan gratis no da backups para bajar; Neon tiene historial de restauración corto. |

## Estructura propuesta

```
src/
  app/
    (auth)/login/page.tsx
    (app)/
      layout.tsx            # barra inferior + botón ➕
      page.tsx              # Inicio
      cargar/page.tsx       # carga rápida
      movimientos/page.tsx
      personas/page.tsx
      freelance/page.tsx
      resumen/page.tsx
      ajustes/...
    api/cron/resumen-semanal/route.ts
    api/cron/recordatorio/route.ts
    api/auth/[...all]/route.ts   # Better Auth
    manifest.ts
  components/
    ui/                     # shadcn
    movimientos/            # formulario por tipo, lista, ítem
    dashboard/              # tarjetas de Inicio
  lib/
    db/index.ts             # pool pg + Kysely
    db/tipos.ts             # generado (npm run db:tipos)
    auth.ts                 # Better Auth (servidor)
    auth-client.ts          # Better Auth (cliente)
    sesion.ts               # obtenerUsuario()
    formato.ts              # dinero, fechas
    validaciones.ts         # esquemas zod por tipo de movimiento
  proxy.ts                  # (Next 16: ex middleware) redirige a /login sin sesión
db/
  migrations/               # 0000_auth, 0001_esquema_inicial, 0002_sembrar, ...
scripts/
  migrar.mts
```

## Modelo de datos (resumen)

- **Auth (Better Auth):** `user`, `session`, `account`, `verification`. Todas las tablas propias tienen `user_id uuid` con FK a `user`.
- **Catálogos:** `cuentas` (con `moneda`), `categorias` (tipo gasto/ingreso), `personas`, `clientes`, `gastos_fijos`.
- **`movimientos`**: un registro por cosa que pasó (ver tipos en `producto.md`). Constraints validan cada tipo; un trigger valida que la moneda coincida con la cuenta.
- **`movimiento_personas`**: con quién y por cuánto (compartidos, préstamos, deudas).
- **`cobros`**, **`metas`** (una activa por usuario), **`push_suscripciones`** (endpoint + claves de cada dispositivo) y **`push_envios`** (qué aviso se mandó, para no repetir).
- **Vistas:** `v_asientos` (efecto por cuenta), `v_saldos`, `v_gastos`, `v_resumen_mensual`, `v_gastos_por_categoria`, `v_ahorro_usd_mensual`, `v_deudas`, `v_gastos_fijos_mes` (con la moneda de su cuenta), `v_meta` (con proyección y fecha estimada), `v_resumen_comparado`, `v_ingresos_por_fuente`. Todas traen `user_id` para filtrar.
- **Funciones:** `registrar_movimiento`, `registrar_movimientos` (varios, todo o nada), `editar_movimiento`, `borrar_movimiento`, `arqueo`, `nuevo_cobro`, `cobrar`, `descobrar`, `sembrar`, `evolucion_mensual`, `serie_meta`, `avisos`. Triggers: moneda del movimiento = la de la cuenta; una cuenta con saldo no se archiva ni cambia de moneda con movimientos; los gastos fijos solo usan cuentas y categorías propias.
- **Probar SQL sin tocar datos reales:** `node --env-file=.env.local scripts/probar-sql.mts <migracion.sql|-> <consultas.sql>` (usuario falso + `sembrar()`, todo en `ROLLBACK`).

El esquema ya está probado: saldos, deudas, resumen, meta, y validación de moneda dan bien con casos de prueba, y sobre Neon `sembrar()` deja los saldos iniciales correctos.

## Variables de entorno

Ver `.env.example`.
