import { test } from "node:test";
import assert from "node:assert/strict";
import { mensajeCobro, mensajePersona } from "./mensajes.ts";

const h = [{ fecha: "2026-12-12", tipo: "preste", detalle: "entradas", monto: "3000", moneda: "ARS" }];

test("mensaje de persona: me deben / les debo", () => {
  const a = mensajePersona("Ana", "5000", "ARS", h);
  assert.match(a, /me debés \$\s?5\.000/);
  assert.match(a, /• 12\/12\/2026 · Presté · entradas · \$\s?3\.000/);
  assert.match(mensajePersona("Ana", "-5000", "ARS", []), /te debo \$\s?5\.000\.$/);
});

test("mensaje de cobro con y sin nota", () => {
  const c = { cliente: "Acme", trabajo: "landing", monto: "80000", moneda: "ARS", fecha: "2026-12-01" };
  assert.match(mensajeCobro(c), /pendiente de landing: \$\s?80\.000 \(desde el 01\/12\/2026\)\.$/);
  assert.match(mensajeCobro({ ...c, nota: "mitad al entregar" }), /\)\.\nmitad al entregar$/);
});
