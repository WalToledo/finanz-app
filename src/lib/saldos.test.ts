import { test } from "node:test";
import assert from "node:assert/strict";
import { diferenciaSaldo } from "./saldos.ts";

test("diferencia contra el saldo actual", () => {
  assert.equal(diferenciaSaldo("47044.00", "50.044"), 300000);
  assert.equal(diferenciaSaldo("47044.00", "44.544,50"), -249950);
  assert.equal(diferenciaSaldo("-500.00", "0"), 50000);
});
test("vacío, inválido o igual no cambia nada", () => {
  assert.equal(diferenciaSaldo("100.00", ""), null);
  assert.equal(diferenciaSaldo("100.00", "abc"), null);
  assert.equal(diferenciaSaldo("100.00", "100"), null);
  assert.equal(diferenciaSaldo("100.00", "100,00"), null);
});
