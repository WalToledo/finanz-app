# Arquitectura

```
Celular (PWA) ──► Next.js en Vercel ──► Neon Postgres (tablas + vistas v_* + funciones)
                   │  Server Components (pg + Kysely)
                   │  Server Actions
                   │  Better Auth (/api/auth/*) ──► Google OAuth
                   │  /api/cron/*  ◄── Vercel Cron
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
| PWA | `app/manifest.ts` + service worker (Serwist o similar) | Instalable, ícono, pantalla completa. |
| Notificaciones | Web Push: Vercel Cron → route handler protegido con `CRON_SECRET` → `web-push` (VAPID) a las suscripciones guardadas en `push_suscripciones` | Las quiero en el iPhone, no por mail. iOS 16.4+ con la PWA agregada a inicio; el permiso se pide desde un botón (gesto del usuario). Si una suscripción da 404/410, se borra. |
| Cargar por voz | Botón 🎙️ graba con `MediaRecorder` (audio corto) → Server Action → Gemini (plan gratis de la API, key de Google AI Studio) con el audio + mis cuentas, categorías y personas, y salida estructurada → borradores validados con los mismos esquemas zod de Cargar. Fallback: campo de texto (sirve el dictado del teclado del iPhone) → mismo camino, solo texto. | Cargar hablando es más rápido que tocar. Gemini entiende audio directo (sin paso de transcripción) y el volumen personal entra en el plan gratis. Antes de implementar: confirmar los términos vigentes del plan gratis (puede usar los datos para mejorar sus productos) y elegir el modelo. La key va solo en el servidor. |
| Backups | Botón "Exportar CSV" en Ajustes + push mensual recordando bajarlo | El plan gratis no da backups para bajar; Neon tiene historial de restauración corto. |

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
- **`cobros`**, **`metas`**, **`push_suscripciones`** (endpoint + claves de cada dispositivo; a crear en Fase 5).
- **Vistas:** `v_asientos` (efecto por cuenta), `v_saldos`, `v_gastos`, `v_resumen_mensual`, `v_gastos_por_categoria`, `v_ahorro_usd_mensual`, `v_deudas`, `v_gastos_fijos_mes`, `v_meta`. Todas traen `user_id` para filtrar.
- **Funciones:** `cobrar(cobro, cuenta, fecha)`, `sembrar(user_id)` (datos iniciales, se corre sola en el primer login). Falta: `registrar_movimiento(...)`, `editar_movimiento(...)`, `arqueo(...)`, `descobrar(...)` y que `cobrar()` acepte el monto real cuando la cuenta es de otra moneda (ver plan).

El esquema ya está probado: saldos, deudas, resumen, meta, y validación de moneda dan bien con casos de prueba, y sobre Neon `sembrar()` deja los saldos iniciales correctos.

## Variables de entorno

Ver `.env.example`.
