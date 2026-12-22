import { test } from "node:test";
import assert from "node:assert/strict";
import { aDecimal, centavos, deCentavos, esquemaArqueo, esquemaMovimiento, repartir } from "./validaciones.ts";

const C1 = "3f0c1f0e-6a0b-4b5e-9d2a-1c2b3d4e5f60";
const C2 = "7a1d2e3f-4b5c-4d6e-8f70-819a2b3c4d5e";
const CAT = "9b8a7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";
const P = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
const f = "2026-12-22";

const valido = (m: unknown) => esquemaMovimiento.safeParse(m).success;
const mensaje = (m: unknown) => esquemaMovimiento.safeParse(m).error?.issues[0]?.message;

test("válidos por tipo", () => {
  assert.ok(valido({ tipo: "gasto", fecha: f, monto: "5000", cuenta_id: C1, categoria_id: CAT }));
  assert.ok(valido({ tipo: "gasto_compartido", fecha: f, monto: "12000", mi_parte: "4000", cuenta_id: C1, categoria_id: CAT,
    personas: [{ id: P, monto: "5000" }, { nombre: "Juana", monto: "3000" }] }));
  assert.ok(valido({ tipo: "ingreso", fecha: f, monto: "80000", cuenta_id: C1, categoria_id: CAT, cliente: { nombre: "Acme" } }));
  assert.ok(valido({ tipo: "transferencia", fecha: f, monto: "120000", cuenta_id: C1, cuenta_destino_id: C2, monto_destino: "100" }));
  for (const tipo of ["preste", "me_devolvieron", "le_pague"]) {
    assert.ok(valido({ tipo, fecha: f, monto: "1000", cuenta_id: C1, persona: { id: P } }), tipo);
  }
  assert.ok(valido({ tipo: "debo", fecha: f, monto: "7000", moneda: "ARS", categoria_id: CAT, persona: { nombre: "Beto" } }));
  assert.ok(esquemaArqueo.safeParse({ cuenta_id: C1, contado: "0", fecha: f }).success);
});

test("inválidos", () => {
  assert.equal(mensaje({ tipo: "gasto", fecha: f, monto: "0", cuenta_id: C1, categoria_id: CAT }), "El monto tiene que ser mayor a cero.");
  assert.equal(mensaje({ tipo: "gasto", fecha: f, monto: "1,5", cuenta_id: C1, categoria_id: CAT }), "Poné un monto válido.");
  assert.equal(mensaje({ tipo: "gasto", fecha: f, monto: "1.555", cuenta_id: C1, categoria_id: CAT }), "Poné un monto válido.");
  assert.equal(mensaje({ tipo: "gasto", fecha: f, monto: "10", categoria_id: CAT }), "Elegí una cuenta.");
  assert.equal(mensaje({ tipo: "gasto_compartido", fecha: f, monto: "1000", mi_parte: "200", cuenta_id: C1, categoria_id: CAT,
    personas: [{ id: P, monto: "500" }] }), "Las partes no suman el total.");
  assert.equal(mensaje({ tipo: "gasto_compartido", fecha: f, monto: "1000", mi_parte: "1000", cuenta_id: C1, categoria_id: CAT,
    personas: [] }), "Elegí con quién lo compartiste.");
  assert.equal(mensaje({ tipo: "transferencia", fecha: f, monto: "10", cuenta_id: C1, cuenta_destino_id: C1 }), "Elegí dos cuentas distintas.");
  assert.ok(!valido({ tipo: "preste", fecha: f, monto: "10", cuenta_id: C1, persona: { nombre: "  " } }));
  assert.ok(!valido({ tipo: "ajuste", fecha: f, monto: "10", cuenta_id: C1 }));
  assert.ok(!valido({ tipo: "debo", fecha: f, monto: "10", moneda: "EUR", categoria_id: CAT, persona: { id: P } }));
});

test("centavos, reparto y aDecimal", () => {
  assert.equal(centavos("2181.59"), 218159);
  assert.equal(centavos("15000"), 1500000);
  assert.equal(centavos("0.5"), 50);
  assert.equal(deCentavos(218159), "2181.59");
  assert.equal(deCentavos(-5), "-0.05");
  assert.deepEqual(repartir(1000, 3), [334, 333, 333]);
  assert.equal(repartir(100001, 4).reduce((a, b) => a + b), 100001);
  assert.equal(aDecimal("1500,5"), "1500.5");
  assert.equal(aDecimal("2181,59"), "2181.59");
});

test("catálogos de Ajustes", async () => {
  const { esquemasCatalogo: e } = await import("./validaciones.ts");
  assert.deepEqual(e.cuentas.parse({ nombre: " Banco ", moneda: "ARS", icono: "🏦", orden: "4" }), { nombre: "Banco", moneda: "ARS", icono: "🏦", orden: 4 });
  assert.ok(!e.cuentas.safeParse({ nombre: "", moneda: "ARS" }).success);
  assert.ok(!e.categorias.safeParse({ nombre: "X", tipo: "gasto", color: "rojo" }).success);
  assert.deepEqual(e.fijos.parse({ nombre: "Luz", monto_aprox: "", dia_pago: "10", cuenta_id: "", categoria_id: null }), { nombre: "Luz", monto_aprox: null, dia_pago: 10, cuenta_id: null, categoria_id: null });
  assert.equal(e.fijos.safeParse({ nombre: "Luz", dia_pago: "32" }).error?.issues[0]?.message, "El día va de 1 a 31.");
  assert.ok(e.meta.safeParse({ nombre: "Ahorro", objetivo: "20000", moneda: "USD", fecha_limite: "2027-12-31" }).success);
  assert.ok(!e.meta.safeParse({ nombre: "Ahorro", objetivo: "0", moneda: "USD", fecha_limite: "2027-12-31" }).success);
});
