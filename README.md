# 💰 Finanzas

App personal para manejar mi plata: ingresos y gastos en pesos, ahorro en dólares, deudas con amigos, cobros freelance, gastos fijos y meta de ahorro. Next.js + Neon (Postgres) + Better Auth, desplegada en Vercel e instalable en el celular.

## Arrancar

1. Copiá `.env.example` a `.env.local` y completá las variables.
2. `npm install`
3. `npm run dev`

La base está en `db/migrations/` (`npm run db:migrar` las aplica, `npm run db:tipos` regenera los tipos). Los datos iniciales los carga `sembrar()` en el primer login.

Documentación: `docs/` (producto, arquitectura, diseño y plan).
