# Primer mensaje para Claude Code

Copiá y pegá esto apenas abras `claude` en esta carpeta.

---

Hola. Vamos a construir "Finanzas", mi app personal de finanzas. Te paso el contexto completo antes de arrancar.

## Quién soy y qué necesito
Soy Walter, desarrollador fullstack en Argentina. Tengo ingresos en dos monedas y de varias fuentes, manejo mucho efectivo y comparto gastos con amigos, así que nunca sé cuánta plata tengo. Quiero una app propia, instalable en el celular (PWA), para registrar todo y saber en cada momento:
- Cuánto tengo en cada cuenta.
- Cuánto gasté este mes y en qué.
- Cuánto ahorro en dólares y cómo voy con mi meta.
- Quién me debe plata y a quién le debo.
- Qué trabajos freelance me falta cobrar.
- Qué gastos fijos me faltan pagar este mes.
La prioridad número uno es que cargar un movimiento tarde menos de 10 segundos. Si cargar es lento, dejo de usarla.

## Mi situación
- Cuentas: Mercado Pago (pesos), Efectivo ARS y Efectivo USD. No uso tarjeta de crédito.
- Ingresos: sueldo en dólares en efectivo (lo ahorro todo), freelance de programación (pesos, a veces dólares), plata de mis viejos y otros.
- Categorías de gasto: Comida/Súper, Suscripciones, Servicios, Transporte, Facultad, Salidas, Cena, Salud, Tecnología, Otros.
- Personas frecuentes: Nico, Beto, Caro, Diego, Eli (y aparecen otras).
- Gasto fijo: iCloud 50 GB, unos $2.181,59 el día 5, con Mercado Pago.
- Meta: US$ 20.000 para el 31/12/2027. Hoy tengo US$1.000 y planeo ahorrar unos US$2.000 por mes.
- Saldos iniciales al 21/12/2026: Mercado Pago $52.000, Efectivo ARS $ 35.000, Efectivo USD US$1.000.
- No quiero presupuestos por categoría.

## Antecedente
Ya tengo una planilla de Google Sheets ("💰 Mis Finanzas") con esta misma lógica. Esta app la reemplaza con una base de datos real.

## Decisiones ya tomadas
- Stack: Next.js (App Router) + TypeScript + Tailwind + shadcn/ui, desplegado en Vercel.
- Base: Postgres en Neon + Better Auth con Google (reemplazó a Supabase, que no tenía cupo gratis). Solo puede entrar mi mail (ALLOWED_EMAIL).
- La lógica de negocio vive en Postgres (vistas v_* y funciones). El frontend solo lee y muestra.
- Las escrituras de más de una tabla van como funciones RPC, para que sean atómicas.
- Notificaciones push al iPhone (PWA) con Vercel Cron: resumen semanal los domingos a las 21:00 (hora de Argentina) y recordatorio si pasan 3 días sin cargar. Sin mails.
- Interfaz en español rioplatense (vos), mobile-first, con la paleta definida en docs/diseno.md.

## Qué hay en esta carpeta
- CLAUDE.md: reglas del proyecto.
- docs/producto.md: reglas de negocio y los 10 tipos de movimiento (gasto, gasto_compartido, ingreso, transferencia, preste, me_devolvieron, debo, le_pague, ajuste, saldo_inicial), con el efecto de cada uno en saldos, gastos y deudas.
- docs/arquitectura.md: stack, decisiones y estructura de carpetas.
- docs/diseno.md: principios de UX, paleta y detalle de cada pantalla.
- docs/plan.md: fases 0 a 5 con checklist.
- supabase/migrations/20261221000000_esquema_inicial.sql: el esquema completo (tablas, constraints, trigger de moneda, vistas, función cobrar() y RLS). Ya lo probé en Postgres con casos reales: saldos, deudas, resumen, meta, validaciones y aislamiento por RLS dan bien. No lo reescribas; si hay que cambiar algo, hacelo en una migración nueva.
- supabase/seed.sql: función sembrar(user_id) que carga mis cuentas, categorías, personas, saldos iniciales, iCloud y la meta.

## Cómo quiero trabajar
- Leé CLAUDE.md y todos los docs antes de escribir código.
- Seguí docs/plan.md en orden y marcá [x] lo que vas terminando.
- Antes de cada fase, contame en pocas líneas qué vas a hacer. Preguntame antes de cualquier cosa que toque servicios externos (crear el proyecto de Supabase, Vercel, GitHub, claves).
- Commits chicos y descriptivos en español.
- Todo tiene que verse y andar bien en el celular (390px de ancho).

## Para arrancar
Fase 0: creá el proyecto Next.js en esta carpeta sin pisar lo que ya hay (create-next-app no acepta carpetas con archivos: crealo en una carpeta temporal y mové el contenido, mergeando el .gitignore). Instalá las dependencias del stack e inicializá git. Cuando termines, decime qué necesitás de mí para conectar Supabase.
