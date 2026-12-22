# Plan de desarrollo

Marcar con [x] lo que se termina. Cada fase deja algo usable.

## Fase 0 — Setup
- [x] ~~Crear proyecto Supabase~~ → Base Neon `finanzas-db` (São Paulo, Free) creada desde Vercel Marketplace y conectada al proyecto.
- [x] Crear el proyecto Next.js (TypeScript, Tailwind, App Router, `src/`, ESLint). Ojo: `create-next-app` no acepta una carpeta con archivos; crearlo en una carpeta temporal y mover el contenido acá, sin pisar `CLAUDE.md`, `docs/`, `supabase/`, `.env.example` ni `.gitignore` (mergear el `.gitignore`).
- [x] Instalar shadcn/ui, better-auth, pg, Kysely, zod, react-hook-form, lucide-react, recharts.
- [x] Migraciones en `db/migrations/` aplicadas con `npm run db:migrar`.
- [x] Tipos generados con `npm run db:tipos`.
- [x] Repo privado en GitHub + proyecto en Vercel conectado (variables de Neon cargadas).
- [x] Variables en Vercel: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ALLOWED_EMAIL`.
- [x] Cliente OAuth de Google "Finanzas web" (proyecto `finanzas-518518`, modo prueba) con redirects de localhost y producción.

## Fase 1 — Login y Inicio
- [x] Pantalla de login con Google (Better Auth) y `proxy.ts` que manda a /login si no hay sesión. Rechazo de mails distintos de `ALLOWED_EMAIL` y `sembrar()` automático en el primer login.
- [x] Layout con barra inferior (Inicio, Movimientos, ➕, Personas, Más). Placeholders en las otras pestañas; "Salir" en Ajustes.
- [x] Inicio leyendo `v_saldos`, `v_resumen_mensual`, `v_meta`, `v_deudas`, cobros, fijos y últimos movimientos.
- [x] Deploy en producción: https://finanzas-theta-lyart.vercel.app (funciones en `gru1`, junto a la base).

## Fase 2 — Cargar (lo más importante)
- [x] Migración: función `registrar_movimiento(p jsonb)` que inserta el movimiento y sus `movimiento_personas` en una transacción, valida que en compartidos las partes sumen el total, y crea personas/clientes nuevos si vienen por nombre.
- [x] Migración: función `arqueo(p_cuenta, p_contado, p_fecha)` que crea el `ajuste` si hay diferencia y devuelve la diferencia.
- [x] Migración: función `editar_movimiento(p_user, p_id, p jsonb)` que reemplaza un movimiento y sus `movimiento_personas` en una transacción (0005).
- [x] Pantalla Cargar con todos los tipos (ver `diseno.md`), validación zod por tipo.
- [x] Recordar última cuenta por tipo (localStorage).
- [x] Toast con "Deshacer".

## Fase 2b — Cargar por voz
- [ ] Confirmar términos vigentes del plan gratis de la API de Gemini (uso de datos) y elegir modelo; crear la API key en Google AI Studio y cargarla en `.env.local` y Vercel (solo servidor).
- [x] Capturas: botón 📷 en Cargar para subir un comprobante o la lista de movimientos de Mercado Pago/banco; Gemini lee la imagen y salen los mismos borradores para confirmar.
- [x] Server Action `interpretarCarga(audio | imagen | texto)`: manda a Gemini el audio o el texto + cuentas, categorías y personas del usuario, pide salida estructurada (lista de movimientos) y la valida con los esquemas zod de Cargar. Límite de duración/tamaño del audio.
- [x] Botón 🎙️ en Cargar: grabar con `MediaRecorder` (mantener apretado), estados escuchando / entendiendo / error.
- [ ] Walter: probar en el iPhone como PWA (permiso de micrófono).
- [x] Pantalla de confirmación: borradores editables, descartar, campos dudosos en ámbar, "Guardar todo" con `registrar_movimiento` (todo o nada) y toast con "Deshacer".
- [x] Fallback por texto (campo + dictado del teclado) por el mismo camino.
- [ ] Casos de prueba con frases reales (necesita la key; el mapeo a borradores ya tiene tests en `src/lib/borradores.test.ts`): varios movimientos en una frase, "ayer", persona nueva, dólares, montos en palabras ("cinco lucas", "mil quinientos").

## Fase 3 — Consultar
- [x] Movimientos: lista por día, filtros (mes, grupo, cuenta), editar y borrar.
- [x] Personas: saldos, historial, "Me devolvió" / "Le pagué" (abren Cargar precargado).
- [x] Migración: `cobrar()` acepta un monto opcional para cuando la cuenta es de otra moneda que el cobro (hoy el trigger de moneda lo rechaza), y función `descobrar(p_cobro)`.
- [x] Freelance: cobros pendientes, "Cobrado" con `cobrar()` (y "Deshacer"), ranking por cliente.
- [x] Gastos fijos: estado del mes; al cargar un gasto, opción de elegir el gasto fijo.

## Fase 4 — Resumen y meta
- [x] Resumen mensual con selector de mes y comparación (`/resumen`, vistas `v_resumen_comparado` y `v_ingresos_por_fuente`).
- [x] Gráficos: gastos por categoría (dona) y últimos 12 meses (`evolucion_mensual`).
- [x] Pantalla Meta con proyección (`/meta`, `serie_meta` y columnas nuevas de `v_meta`).

## Fase 5 — App y notificaciones
- [x] PWA: manifest, íconos (apple-touch-icon), service worker, pantalla completa, safe areas.
- [ ] Walter: probar "Agregar a inicio" en el iPhone.
- [x] Ajustes: CRUD de cuentas, categorías, personas, clientes, gastos fijos y meta (`/ajustes/[entidad]`, se archiva en vez de borrar). Exportar CSV (`/api/exportar`).
- [x] Web Push: claves VAPID, migración `push_suscripciones` (con `user_id`), botón "Activar notificaciones" en Ajustes, handler `push`/`notificationclick` en el service worker.
- [x] Cron domingo 21:00 (hora Argentina): push con el resumen semanal (`vercel.json` → `schedules`).
- [x] Cron diario (10:00): push si pasan 3 días sin cargar (máximo una cada 3 días), push de gasto fijo que vence mañana, y el 1° del mes push "Bajá tu backup".
- [ ] Cargar `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` y `CRON_SECRET` en Vercel (ya están en `.env.local`) y que Walter active las notificaciones desde el iPhone.

## Pendientes técnicos
- [x] Suspense por página para las "navegaciones instantáneas" de Next 16 (`conCarga()` de `components/esqueleto.tsx`).
- [x] Protección contra doble envío si se corta la red al guardar (clave de idempotencia, migración 0009).
- [x] Gastos fijos con la moneda de su cuenta (`v_gastos_fijos_mes.moneda`).

## Ideas para después
- Modo offline: encolar cargas sin conexión y sincronizar.
- Cotización del dólar automática para ver patrimonio total.
- Adjuntar foto del ticket.
