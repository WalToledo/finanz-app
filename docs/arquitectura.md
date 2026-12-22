# Arquitectura

```
Celular (PWA) ──► Next.js en Vercel ──► Supabase
                   │  Server Components      ├─ Postgres (tablas + vistas v_* + RPCs)
                   │  Server Actions         ├─ Auth (Google)
                   │  /api/cron/*  ◄── Vercel Cron
                   └──► Web Push (APNs vía web-push) ──► PWA en el iPhone
```

## Decisiones

| Tema | Decisión | Por qué |
|---|---|---|
| Base de datos | Supabase Postgres | Auth + RLS + dashboard en un solo lugar; plan gratis alcanza para uso personal. |
| Lógica | Vistas y funciones SQL | Una sola fuente de verdad; el frontend queda simple. |
| Escrituras compuestas | RPC (`registrar_movimiento`, `cobrar`, `arqueo`) | Atomicidad. |
| Auth | Supabase Auth con Google + allowlist por mail (`ALLOWED_EMAIL`) en middleware | La URL es pública; solo yo entro. |
| Data fetching | Server Components con `@supabase/ssr` | Menos JS en el celular. |
| Mutaciones | Server Actions + `revalidatePath` | Simple, sin API propia. |
| UI | Tailwind + shadcn/ui (Drawer, Sheet, Tabs, Toggle Group) | Componentes accesibles y lindos en mobile. |
| Gráficos | Recharts | Liviano y suficiente. |
| PWA | `app/manifest.ts` + service worker (Serwist o similar) | Instalable, ícono, pantalla completa. |
| Notificaciones | Web Push: Vercel Cron → route handler protegido con `CRON_SECRET` → `web-push` (VAPID) a las suscripciones guardadas en `push_suscripciones` | Las quiero en el iPhone, no por mail. iOS 16.4+ con la PWA agregada a inicio; el permiso se pide desde un botón (gesto del usuario). Si una suscripción da 404/410, se borra. |
| Backups | Botón "Exportar CSV" en Ajustes + push mensual recordando bajarlo | El plan gratis de Supabase no trae backups restaurables. |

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
    auth/callback/route.ts
    manifest.ts
  components/
    ui/                     # shadcn
    movimientos/            # formulario por tipo, lista, ítem
    dashboard/              # tarjetas de Inicio
  lib/
    supabase/{client,server,middleware}.ts
    supabase/database.types.ts
    formato.ts              # dinero, fechas
    validaciones.ts         # esquemas zod por tipo de movimiento
  middleware.ts
supabase/
  migrations/
  seed.sql
```

## Modelo de datos (resumen)

- **Catálogos:** `cuentas` (con `moneda`), `categorias` (tipo gasto/ingreso), `personas`, `clientes`, `gastos_fijos`.
- **`movimientos`**: un registro por cosa que pasó (ver tipos en `producto.md`). Constraints validan cada tipo; un trigger valida que la moneda coincida con la cuenta.
- **`movimiento_personas`**: con quién y por cuánto (compartidos, préstamos, deudas).
- **`cobros`**, **`metas`**, **`push_suscripciones`** (endpoint + claves de cada dispositivo; a crear en Fase 5).
- **Vistas:** `v_asientos` (efecto por cuenta), `v_saldos`, `v_gastos`, `v_resumen_mensual`, `v_gastos_por_categoria`, `v_ahorro_usd_mensual`, `v_deudas`, `v_gastos_fijos_mes`, `v_meta`. Todas con `security_invoker = true` (respetan RLS).
- **Funciones:** `cobrar(cobro, cuenta, fecha)`, `sembrar(user_id)` (datos iniciales). Falta: `registrar_movimiento(...)`, `editar_movimiento(...)`, `arqueo(...)`, `descobrar(...)` y que `cobrar()` acepte el monto real cuando la cuenta es de otra moneda (ver plan).

El esquema ya está probado: saldos, deudas, resumen, meta, validación de moneda y aislamiento por RLS dan bien con casos de prueba.

## Variables de entorno

Ver `.env.example`.
