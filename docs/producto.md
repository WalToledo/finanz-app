# Producto y reglas de negocio

## Para qué es

Tengo ingresos en dos monedas y de varias fuentes, gasto mucho en efectivo y comparto gastos con amigos. Nunca sé cuánta plata tengo. La app tiene que decirme en todo momento:

- Cuánto tengo en cada cuenta.
- Cuánto gasté este mes y en qué.
- Cuánto ahorro en dólares y cómo voy con la meta.
- Quién me debe plata y a quién le debo.
- Qué trabajos freelance me falta cobrar.
- Qué gastos fijos me faltan pagar este mes.

Prioridad absoluta: **cargar un movimiento tiene que tardar menos de 10 segundos.** Si cargar es lento, dejo de usarla.

## Mi situación

- **Cuentas:** Mercado Pago (pesos), Efectivo ARS y Efectivo USD. No uso tarjeta de crédito.
- **Ingresos:** sueldo en dólares (en efectivo, lo ahorro todo), freelance de programación (pesos, a veces dólares), plata de mis viejos y otros.
- **Personas frecuentes:** Nico, Beto, Caro, Diego, Eli (y otros que aparecen).
- **Gasto fijo:** iCloud 50 GB, ~$ 2.181,59, el día 5, con Mercado Pago.
- **Meta:** US$ 20.000 para el 31/12/2027. Hoy tengo US$ 1.000. Plan: ahorrar ~US$ 2.000 por mes.
- No quiero presupuestos por categoría.
- Uso **iPhone**. La app arranca de cero con los saldos al 21/12/2026: no se importa el historial de la planilla.

## Tipos de movimiento

La moneda de un movimiento siempre es la de su cuenta.

| Tipo (`tipo_movimiento`) | Cuándo | Efecto en cuentas | Cuenta como gasto | Deudas |
|---|---|---|---|---|
| `gasto` | Pagué algo yo solo | − monto en la cuenta | monto | — |
| `gasto_compartido` | Pagué algo entre varios | − monto total en la cuenta | solo `mi_parte` | cada persona me debe su parte (`movimiento_personas`) |
| `ingreso` | Me entró plata | + monto | — (es ingreso, por `categoria` = fuente) | — |
| `transferencia` | Entre mis cuentas o compra/venta de dólares | − monto en origen, + `monto_destino` (o monto) en destino | — | — |
| `preste` | Presté plata | − monto | — | la persona me debe + |
| `me_devolvieron` | Me devuelven (puede ser parcial) | + monto | — | la persona me debe − |
| `debo` | Otro pagó algo mío | ninguno (sin cuenta) | monto | le debo + |
| `le_pague` | Le devuelvo a alguien | − monto | — | le debo − |
| `ajuste` | Arqueo: conté el efectivo y no coincide | ± diferencia | — | — |
| `saldo_inicial` | Arranque de una cuenta | + monto | — | — |

### Gasto compartido
- Se carga una sola vez: total pagado, mi parte, personas.
- Por defecto, lo que no es mío se divide en partes iguales entre las personas elegidas. La UI permite ajustar el monto de cada una (partes desiguales).
- Validación: la suma de las partes de las personas + mi parte = total.
- Se puede editar después (función `editar_movimiento`, reemplaza el movimiento y sus personas en una transacción).

### Deudas
- Por persona se ve **un solo saldo neto por moneda** (`v_deudas`): si Nico me debe $ 5.000 y yo le debo $ 3.000, aparece "te debe $ 2.000".
- Si pago algo entero para otro (un regalo que me devuelven) es un `preste`, no un compartido.
- Si alguien me compensa pagando algo mío en vez de devolverme plata, se carga `debo` y el neto lo resuelve.
- Los amigos no ven nada: la app es solo mía.

### Arqueo
- Elijo una cuenta de efectivo, escribo cuánto conté.
- La app compara con el saldo de `v_saldos` y, si hay diferencia, crea un `ajuste` con esa diferencia y detalle "Arqueo: contaste X, la app decía Y".

### Cobros freelance
- Cargo trabajos pendientes: cliente, trabajo, monto, moneda.
- Al marcar "Cobrado" elijo la cuenta → la función `cobrar()` crea el `ingreso` (fuente Freelance, con cliente) y marca el cobro.
- Si me pagan en otra moneda de la que anoté (anoté US$ y me cayeron pesos en Mercado Pago), al cobrar pongo cuánto entró de verdad en la moneda de la cuenta.
- Un "Cobrado" se puede deshacer (`descobrar`): borra el ingreso y vuelve el cobro a pendiente.
- "Ganancias por cliente" = suma de ingresos con ese `cliente_id`.

### Gastos fijos
- Todos mensuales. Lista con nombre, monto aproximado, día de pago, cuenta y categoría. El monto varía (iCloud va atado al dólar): se precarga el aproximado y se edita al pagar.
- Estado del mes (`v_gastos_fijos_mes`): pagado si hay un movimiento con ese `gasto_fijo_id` este mes; vencido si pasó el día; si no, pendiente.
- Al cargar un gasto puedo elegir "¿Es un gasto fijo?" y se completan monto, cuenta y categoría solos.

### Meta de ahorro (`v_meta`)
- Ahorrado = saldo total de cuentas en la moneda de la meta (USD). Los pesos no cuentan.
- Mostrar: progreso %, cuánto falta, meses restantes, cuánto necesito por mes, proyección con mi plan (`ahorro_planeado`), ritmo real (promedio de los 3 meses completos anteriores) y fecha estimada a ese ritmo.

### Resumen mensual
- Ingresos por fuente y moneda, gastos por categoría, resultado y tasa de ahorro en pesos, ahorro neto en dólares (`v_ahorro_usd_mensual`).
- Comparación con el mes anterior y evolución de los últimos 12 meses. En valores nominales: no se ajusta por inflación.

### Cargar por voz
Para cargar todavía más rápido: aprieto 🎙️, digo lo que pasó y la app arma los movimientos.
- Ejemplo: *"le presté mil pesos de Mercado Pago a Nico y gasté cinco mil en el súper con efectivo"* → dos movimientos: `preste` $ 1.000 · Mercado Pago · Nico, y `gasto` $ 5.000 · Comida / Súper · Efectivo ARS.
- **Nunca guarda solo.** Muestra lo que entendió como borradores del formulario de Cargar; corrijo lo que haga falta y confirmo con "Guardar". Si el monto o la cuenta no quedan claros, el borrador lo marca para que lo complete.
- Una frase puede traer varios movimientos; se confirman todos juntos (o se descarta alguno).
- Usa mis cuentas, categorías y personas reales para elegir. Si nombro a alguien que no existe, propone crearlo (como el "+ Nueva" de la carga manual).
- Fecha: hoy, salvo que diga otra ("ayer", "el viernes").
- La moneda sale de la cuenta, como siempre. Si digo "dólares" y no hay cuenta en USD que encaje, el borrador queda para que elija.
- Si no hay señal o falla, queda el texto transcripto (o el campo de texto) para cargar a mano.

## Notificaciones (push en el iPhone, no mail)
Requieren la app agregada a inicio (iOS 16.4+) y activarlas desde Ajustes. Son textos cortos; tocarlas abre la pantalla que corresponde.
- **Domingo 21:00:** "Esta semana gastaste $ X · te deben $ Y · faltan N fijos" → abre Resumen.
- **Recordatorio:** si pasan 3 días sin cargar nada → "Hace 3 días que no cargás nada" → abre Cargar (no más de una cada 3 días).
- **Gasto fijo por vencer:** el día anterior al día de pago, si no está pagado.
- **Backup:** el 1° de cada mes, "Bajá tu backup" → abre Ajustes → Exportar CSV.
