# 💰 Finanzas — app personal de Walter

App web mobile-first (PWA) para registrar y entender mis finanzas personales: ingresos y gastos en pesos, ahorro en dólares, plata que me deben o debo, cobros freelance pendientes, gastos fijos y una meta de ahorro. La uso yo solo, todos los días, desde el celular.

Antes de programar, leé:
- `docs/producto.md`: qué hace la app y las reglas de negocio (tipos de movimiento, cómo se calcula cada cosa).
- `docs/arquitectura.md`: stack, estructura de carpetas y decisiones técnicas.
- `docs/diseno.md`: lineamientos visuales y de UX.
- `docs/plan.md`: fases y tareas. **Trabajá en orden y marcá lo que se termina.**

## Stack

- Next.js (App Router) + TypeScript estricto, desplegado en Vercel.
- Tailwind CSS + shadcn/ui. Íconos: lucide-react. Gráficos: Recharts.
- Supabase: Postgres + Auth (Google) + RLS. Cliente: `@supabase/ssr`.
- Validación: zod. Formularios: react-hook-form.
- PWA instalable (manifest + service worker).
- Notificaciones: Web Push a la PWA instalada en el iPhone (Vercel Cron + `web-push` con claves VAPID). Sin mails.

## Reglas del proyecto

- **La lógica de negocio vive en Postgres.** Saldos, deudas, resúmenes, meta y gastos fijos salen de las vistas `v_*` de `supabase/migrations/`. El frontend lee esas vistas; no recalcula saldos en TypeScript.
- **Los cambios de base van en migraciones nuevas** en `supabase/migrations/` (nunca editar una migración ya aplicada). Después de cambiar el esquema, regenerar los tipos: `supabase gen types typescript --linked > src/lib/supabase/database.types.ts`.
- **Escrituras de más de una tabla = función de Postgres (RPC)**, para que sean atómicas. Ej: un gasto compartido inserta en `movimientos` y en `movimiento_personas`.
- **Seguridad:** todas las tablas tienen RLS por `user_id = auth.uid()`. Además, el middleware solo deja pasar al mail de `ALLOWED_EMAIL`. Nunca usar la service role key en el cliente.
- **Plata:** los montos son `numeric(14,2)`. Formatear siempre con `Intl.NumberFormat('es-AR')`: pesos como `$ 15.000`, dólares como `US$ 1.500`. No hacer cuentas con floats en el cliente más allá de mostrar.
- **Fechas:** zona horaria `America/Argentina/Buenos_Aires`. Formato visible `dd/mm/aaaa`.
- **Idioma:** toda la interfaz en español rioplatense (vos), corta y clara. El código (variables, funciones, componentes) puede ir en español para coincidir con la base (`movimientos`, `cuentas`...).
- Preferir Server Components y Server Actions. Client Components solo donde hay interacción.
- Mobile-first, pensado para **iPhone** (PWA en Safari): probar todo en 390px de ancho, respetar safe areas (notch y barra inferior). El botón principal (➕ Cargar) siempre a mano con el pulgar.
- Commits chicos y descriptivos en español.

## Comandos útiles

```bash
npm run dev                 # desarrollo
supabase db push            # aplicar migraciones al proyecto remoto
supabase db reset           # (local) recrear base + seed
supabase gen types typescript --linked > src/lib/supabase/database.types.ts
```

## Contexto

Esta app reemplaza una planilla de Google Sheets ("💰 Mis Finanzas") que armé antes con la misma lógica. Los datos iniciales (cuentas, categorías, personas, saldos al 21/12/2026, gasto fijo de iCloud y meta de US$ 20.000 a dic 2027) están en `supabase/seed.sql`.
