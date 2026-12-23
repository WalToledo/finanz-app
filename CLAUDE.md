# 💰 Finanzas — app personal de Walter

App web mobile-first (PWA) para registrar y entender mis finanzas personales: ingresos y gastos en pesos, ahorro en dólares, plata que me deben o debo, cobros freelance pendientes, gastos fijos y una meta de ahorro. La uso yo solo, todos los días, desde el celular.

**Para retomar el trabajo, empezá por `docs/estado.md`** (dónde estamos, qué sigue y las reglas acordadas). Si Walter dice "seguí con lo que queda", seguí el orden de ese archivo.

Antes de programar, leé:
- `docs/producto.md`: qué hace la app y las reglas de negocio (tipos de movimiento, cómo se calcula cada cosa).
- `docs/arquitectura.md`: stack, estructura de carpetas y decisiones técnicas.
- `docs/diseno.md`: lineamientos visuales y de UX.
- `docs/plan.md`: fases y tareas. **Trabajá en orden y marcá lo que se termina.**

## Stack

- Next.js (App Router) + TypeScript estricto, desplegado en Vercel.
- Tailwind CSS + shadcn/ui. Íconos: Phosphor (`@phosphor-icons/react`, `/ssr` en Server Components). Emojis: Fluent Emoji con `<Emoji>` (`src/components/emoji.tsx`), solo en categorías y estados vacíos; el resto de la interfaz usa Phosphor. Gráficos: Recharts.
- Postgres en Neon (creado desde Vercel Marketplace). Acceso solo desde el servidor con `pg` + Kysely (`src/lib/db`); tipos generados con kysely-codegen.
- Auth: Better Auth con Google (`src/lib/auth.ts`), ids uuid, solo entra `ALLOWED_EMAIL`.
- Validación: zod. Formularios: react-hook-form.
- PWA instalable (manifest + service worker).
- Notificaciones: Web Push a la PWA instalada en el iPhone (Vercel Cron + `web-push` con claves VAPID). Sin mails.

## Reglas del proyecto

- **La lógica de negocio vive en Postgres.** Saldos, deudas, resúmenes, meta y gastos fijos salen de las vistas `v_*` de `db/migrations/`. El frontend lee esas vistas; no recalcula saldos en TypeScript.
- **Los cambios de base van en migraciones nuevas** en `db/migrations/` (`NNNN_nombre.sql`, nunca editar una ya aplicada). Se aplican con `npm run db:migrar`; después, regenerar los tipos con `npm run db:tipos`.
- **Escrituras de más de una tabla = función de Postgres**, llamada con `select fn(...)` desde una Server Action, para que sean atómicas. Ej: un gasto compartido inserta en `movimientos` y en `movimiento_personas`.
- **Seguridad:** no hay RLS. La base solo se consulta desde el servidor y **toda consulta filtra por el `user_id` de la sesión** (`obtenerUsuario()` de `src/lib/sesion.ts`). Better Auth rechaza crear cualquier usuario cuyo mail no sea `ALLOWED_EMAIL`. Nunca importar `src/lib/db` ni `src/lib/auth.ts` desde un Client Component.
- **Plata:** los montos son `numeric(14,2)`. Formatear siempre con `Intl.NumberFormat('es-AR')`: pesos como `$ 15.000`, dólares como `US$ 1.500`. No hacer cuentas con floats en el cliente más allá de mostrar.
- **Fechas:** zona horaria `America/Argentina/Buenos_Aires`. Formato visible `dd/mm/aaaa`.
- **Idioma:** toda la interfaz en español rioplatense (vos), corta y clara. El código (variables, funciones, componentes) puede ir en español para coincidir con la base (`movimientos`, `cuentas`...).
- Preferir Server Components y Server Actions. Client Components solo donde hay interacción.
- Mobile-first, pensado para **iPhone** (PWA en Safari): probar todo en 390px de ancho, respetar safe areas (notch y barra inferior). El botón principal (➕ Cargar) siempre a mano con el pulgar.
- Commits chicos y descriptivos en español.

## Comandos útiles

```bash
npm run dev                 # desarrollo
npm run db:migrar          # aplicar las migraciones pendientes de db/migrations
npm run db:tipos           # regenerar src/lib/db/tipos.ts desde la base
npm test                   # tests (node:test)
vercel env pull .env.local # traer las variables de Vercel
```

## Contexto

Esta app reemplaza una planilla de Google Sheets ("💰 Mis Finanzas") que armé antes con la misma lógica. Los datos iniciales (cuentas, categorías, personas, saldos al 21/12/2026, gasto fijo de iCloud y meta de US$ 20.000 a dic 2027) salen de la función `sembrar()` (`db/migrations/0002_sembrar.sql`), que se corre sola en el primer login.
