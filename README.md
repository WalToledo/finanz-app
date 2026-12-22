<p align="center">
  <img src="docs/icono.png" width="96" alt="Ícono de Finanzas: una alcancía con una moneda" />
</p>

<h1 align="center">Finanzas</h1>

<p align="center">
  Mi plata, al día. Una app web personal, instalable en el iPhone, para saber en todo momento cuánto tengo, en qué gasto, quién me debe y cómo voy con el ahorro.
</p>

<p align="center">
  <a href="https://finanzas-theta-lyart.vercel.app">finanzas-theta-lyart.vercel.app</a> ·
  Next.js 16 · Neon Postgres · Better Auth · Vercel
</p>

---

## Qué hace

| | |
|---|---|
| ➕ **Cargar en menos de 10 segundos** | 9 tipos de movimiento: gasto, compartido (con reparto editable), ingreso, transferencia (también compra/venta de dólares), presté, me devolvieron, debo, le pagué y arqueo de efectivo. Toast con "Deshacer". |
| 🎙️ **Cargar hablando** | Mantenés apretado, decís "le presté mil a Nico y gasté cinco lucas en el súper" y aparecen los borradores para confirmar. Nunca guarda solo. (Gemini; se activa con `GEMINI_API_KEY`.) |
| 📷 **Cargar con una captura** | Subís el comprobante o la captura de movimientos de Mercado Pago y te propone los movimientos para confirmar. (Gemini.) |
| 🏠 **Inicio** | Plata en pesos y en dólares, cuentas, el mes, la meta y lo pendiente. |
| 📊 **Resumen** | Mes contra el anterior, gastos por categoría, ingresos por fuente, tasa de ahorro y últimos 12 meses. |
| 🎯 **Meta** | Progreso, cuánto necesitás por mes y la proyección con tu plan y con tu ritmo real. |
| 🤝 **Personas** | Un saldo neto por persona y moneda: quién te debe y a quién le debés. |
| 🧑‍💻 **Freelance** | Cobros pendientes, cobrar en otra moneda, deshacer, ranking por cliente. |
| 📌 **Gastos fijos** | Qué falta pagar este mes, y al cargarlo se completa solo. |
| 🔔 **Notificaciones** | Push en el iPhone: resumen del domingo, recordatorio si no cargás, fijos por vencer y backup del mes. |
| ⚙️ **Ajustes** | Cuentas, categorías, personas, clientes, fijos y meta. Exportar todo a CSV. |

## Cómo está hecha

```
iPhone (PWA) ──► Next.js en Vercel ──► Neon Postgres (tablas + vistas v_* + funciones)
                  │  Server Components (pg + Kysely)
                  │  Server Actions
                  │  Better Auth ──► Google OAuth (solo entra ALLOWED_EMAIL)
                  │  /api/cron/*  ◄── Vercel Schedules
                  │  Gemini (voz y capturas)
                  └──► Web Push (VAPID) ──► PWA en el iPhone
```

- **La lógica de negocio vive en Postgres.** Saldos, deudas, resúmenes, meta y avisos salen de vistas y funciones (`db/migrations/`). El frontend solo muestra.
- **Escrituras atómicas:** todo lo que toca más de una tabla es una función SQL (`registrar_movimiento`, `cobrar`, `arqueo`, `registrar_movimientos`…).
- **Seguridad:** la base solo se consulta desde el servidor y toda consulta filtra por el `user_id` de la sesión.
- **Plata sin floats:** montos `numeric(14,2)` que viajan como texto; en el cliente se cuenta en centavos enteros.
- **Mobile-first para iPhone:** safe areas, pulgar cerca del ➕, teclado numérico, drawers desde abajo, modo claro y oscuro.

Más detalle en [`docs/`](docs): [producto](docs/producto.md) (reglas de negocio), [arquitectura](docs/arquitectura.md), [diseño](docs/diseno.md), [plan](docs/plan.md) y [estado](docs/estado.md).

## Stack

Next.js 16 (App Router, Cache Components) · TypeScript estricto · Tailwind CSS 4 + shadcn/ui · Recharts · Neon Postgres + `pg` + Kysely (tipos con kysely-codegen) · Better Auth · zod · web-push · Vercel (región `gru1`).

## Correrla en local

```bash
npm install
vercel env pull .env.local   # o copiá .env.example y completalo
npm run db:migrar            # aplica las migraciones pendientes
npm run db:tipos             # regenera src/lib/db/tipos.ts
npm run dev
```

Los datos iniciales (cuentas, categorías, personas, saldos y meta) los carga `sembrar()` sola en el primer login.

| Variable | Para qué |
|---|---|
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Neon (la llena Vercel Marketplace) |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL` | Sesiones |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ALLOWED_EMAIL` | Login con Google, solo para un mail |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Web Push |
| `CRON_SECRET` | Protege `/api/cron/*` |
| `GEMINI_API_KEY` (y opcional `GEMINI_MODEL`) | Carga por voz y por captura |

## Tests

```bash
npm test              # validaciones, formato, CSV y borradores de voz (node:test)
node --env-file=.env.local scripts/probar-sql.mts <migracion.sql|-> <consultas.sql>
```

`probar-sql` crea un usuario falso, corre las consultas y termina en `ROLLBACK`: sirve para probar vistas y funciones contra la base real sin tocar datos.

## Estructura

```
db/migrations/        SQL numerado: esquema, vistas, funciones (nunca se edita uno aplicado)
scripts/              migrar.mts, probar-sql.mts
src/app/(app)/        pantallas: inicio, cargar, movimientos, personas, freelance, fijos, resumen, meta, ajustes
src/app/api/          auth, cron (push) y exportar (CSV)
src/lib/              db, auth, sesión, consultas, validaciones, push, gemini, borradores
public/sw.js          service worker (instalación y push)
```

---

Uso personal. Reemplaza la planilla "💰 Mis Finanzas".
