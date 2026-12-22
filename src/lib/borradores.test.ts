import { test } from "node:test";
import assert from "node:assert/strict";
import { aBorradores, type SalidaVoz } from "./borradores.ts";

const MP = "3f0c1f0e-6a0b-4b5e-9d2a-1c2b3d4e5f60";
const EF = "7a1d2e3f-4b5c-4d6e-8f70-819a2b3c4d5e";
const USD = "8b2e3f40-5c6d-4e7f-9a81-92ab3c4d5e6f";
const SUPER = "9b8a7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";
const NICO = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
const c = {
  cuentas: [{ id: MP, nombre: "Mercado Pago", moneda: "ARS" }, { id: EF, nombre: "Efectivo ARS", moneda: "ARS" }, { id: USD, nombre: "Efectivo USD", moneda: "USD" }],
  categorias: [{ id: SUPER, nombre: "Comida / Súper", tipo: "gasto" }],
  personas: [{ id: NICO, nombre: "Nico" }],
  clientes: [],
};
const hoy = "2026-12-22";
const mov = (m: Partial<SalidaVoz["movimientos"][number]>): SalidaVoz["movimientos"][number] => ({
  tipo: "gasto", monto: null, cuenta: null, cuenta_destino: null, monto_destino: null, categoria: null, personas: [],
  mi_parte: null, cliente: null, moneda: null, fecha: null, detalle: null, dudas: [], ...m,
});

test("frase con dos movimientos", () => {
  const [a, b] = aBorradores({ transcripcion: "", movimientos: [
    mov({ tipo: "preste", monto: 1000, cuenta: "mercado pago", personas: [{ nombre: "nico", monto: null }] }),
    mov({ tipo: "gasto", monto: 5000, cuenta: "Efectivo ARS", categoria: "Comida / Super", fecha: "2026-12-21" }),
  ] }, c, hoy);
  assert.deepEqual(a.datos, { tipo: "preste", fecha: hoy, monto: "1000.00", detalle: undefined, cuenta_id: MP, persona: { id: NICO } });
  assert.equal(a.error, null);
  assert.equal(b.datos.categoria_id, SUPER);
  assert.equal(b.datos.fecha, "2026-12-21");
  assert.equal(b.error, null);
});

test("dudas, persona nueva, fecha futura y compartido parejo", () => {
  const [a, b] = aBorradores({ transcripcion: "", movimientos: [
    mov({ tipo: "gasto", monto: 300, fecha: "2027-01-01" }),
    mov({ tipo: "gasto_compartido", monto: 9000.01, cuenta: "Mercado Pago", categoria: "Comida / Súper",
      personas: [{ nombre: "Nico", monto: null }, { nombre: "Juana", monto: null }] }),
  ] }, c, hoy);
  assert.equal(a.datos.fecha, hoy);
  assert.deepEqual(a.dudas.sort(), ["categoria", "cuenta"]);
  assert.ok(a.error);
  assert.equal(b.error, null);
  assert.deepEqual(b.datos.personas, [{ id: NICO, monto: "3000.01" }, { nombre: "Juana", monto: "3000.00" }]);
  assert.equal(b.datos.mi_parte, "3000.00");
});

test("transferencia en dólares", () => {
  const [t] = aBorradores({ transcripcion: "", movimientos: [
    mov({ tipo: "transferencia", monto: 1200000, cuenta: "Mercado Pago", cuenta_destino: "Efectivo USD", monto_destino: 1000 }),
  ] }, c, hoy);
  assert.equal(t.datos.monto_destino, "1000.00");
  assert.equal(t.error, null);
});
