# Diseño y UX

## Principios
1. **Cargar en menos de 10 segundos.** Botón ➕ siempre visible (centro de la barra inferior). Teclado numérico para montos. Recordar la última cuenta usada por tipo. Fecha = hoy por defecto.
2. **Lo importante arriba.** Inicio muestra saldos, el mes y la meta sin scrollear.
3. **Una pantalla, una idea.** Nada de tablas anchas en mobile: listas y tarjetas.
4. **Feedback inmediato.** Toast "Cargado ✅" con opción "Deshacer". Estados vacíos amables con una acción ("Todavía no cargaste nada este mes → Cargar").
5. **Se tiene que sentir app nativa:** pantalla completa (PWA), transiciones suaves, drawers desde abajo, áreas táctiles de 44px mínimo.

## Estilo visual
- Modo claro y oscuro (seguir el sistema).
- Tipografía: Inter o Geist. Números con `tabular-nums`.
- Paleta (la misma que la planilla, así se reconoce):
  - Azul marino `#1F2A44` (marca, encabezados)
  - Teal `#0F766E` (acción principal)
  - Verde `#15803D` (ingresos, te deben, en ritmo)
  - Rojo `#B91C1C` (gastos, debés, vencido)
  - Ámbar `#B45309` (pendiente, personas)
  - Violeta `#7C3AED` (freelance)
  - Dorado `#CA8A04` (meta)
  - Rosa `#DB2777` (gastos fijos)
- Cada categoría tiene ícono (emoji) y color propios (ver `seed.sql`).
- Montos grandes y en negrita; etiquetas chicas en gris.

## Pantallas

### Inicio
- Saludo + fecha.
- Tarjeta grande "Tu plata": total en pesos y total en dólares; debajo, chips por cuenta.
- Tarjeta "Este mes": gastado vs. ingresado, mini barra por categoría (top 3).
- Tarjeta "Meta": barra de progreso, % y estado ("✅ Vas en ritmo" / "⚠️ Atrasado").
- Fila de chips: "Te deben $ X", "Por cobrar $ Y", "Fijos pendientes N" → cada uno lleva a su pantalla.
- Últimos 5 movimientos.

### Cargar (drawer o pantalla)
1. Selector de tipo con botones grandes con ícono: Gasto · Compartido · Ingreso · Transferencia · Presté · Me devolvieron · Debo · Le pagué · Arqueo.
2. Monto grande en el centro (teclado numérico).
3. Solo los campos del tipo elegido:
   - Gasto: cuenta (chips), categoría (grilla de íconos), ¿gasto fijo?, detalle.
   - Compartido: total, mi parte, personas (chips multi-selección, con "+ Nueva"), reparto editable, cuenta, categoría.
   - Ingreso: cuenta, fuente, cliente (si es freelance, con autocompletar).
   - Transferencia: desde → hacia, monto que llega si cambia la moneda (mostrar la cotización resultante).
   - Personas: persona, cuenta (opcional en "Debo"), categoría (solo "Debo").
   - Arqueo: cuenta, cuánto contaste → muestra la diferencia antes de confirmar.
4. Fecha (hoy, editable) y botón "Guardar".
5. **Voz:** botón 🎙️ arriba, al lado del selector de tipo. Mantener apretado para grabar (con un pulso que muestra que está escuchando y el tiempo); al soltar, "Entendiendo…" y aparecen los borradores como tarjetas de confirmación ("Presté · $ 1.000 · Mercado Pago · Nico"), cada una editable con un toque (abre el formulario de su tipo ya completo) y con ✕ para descartarla. Abajo, "Guardar todo". Lo que no quedó claro se marca en ámbar. Si falla, mostrar el texto que se entendió y el campo para escribir.

### Movimientos
Lista agrupada por día, con ícono de categoría, detalle, cuenta y monto con color por tipo. Filtros por mes, tipo, cuenta y categoría. Tocar abre el detalle para editar o borrar.

### Personas
Lista de personas con saldo (verde te debe / rojo le debés). Al tocar: historial con esa persona y botones "Me devolvió" / "Le pagué".

### Freelance
Pendientes (con botón "Cobrado" → elegir cuenta) y ranking de clientes.

### Resumen
Selector de mes. Ingresos por fuente, gastos por categoría (barras o dona), resultado, tasa de ahorro, ahorro en dólares. Comparación con el mes anterior. Gráfico de los últimos 12 meses.

### Ajustes
Cuentas, categorías (ícono y color), personas, clientes, gastos fijos, meta. Exportar todo a CSV.
