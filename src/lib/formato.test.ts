import { test } from "node:test";
import assert from "node:assert/strict";
import { formatearFecha, formatearMonto, partesMonto } from "./formato.ts";

test("formatearMonto", () => {
  assert.equal(formatearMonto(15000, "ARS"), "$ 15.000");
  assert.equal(formatearMonto(1500, "USD"), "US$ 1.500");
  assert.equal(formatearMonto(2181.59, "ARS"), "$ 2.181,59");
  assert.equal(formatearMonto("52000.00", "ARS"), "$ 52.000");
  assert.equal(formatearMonto(-3500.5, "ARS"), "−$ 3.500,50");
  assert.equal(formatearMonto(0, "USD"), "US$ 0");
  assert.equal(formatearMonto(-0.001, "ARS"), "$ 0");
  assert.throws(() => formatearMonto("abc", "ARS"));
});

test("partesMonto", () => {
  assert.deepEqual(partesMonto("2181.59", "ARS"), {
    signo: "",
    prefijo: "$",
    entero: "2.181",
    decimales: "59",
  });
});

test("formatearFecha", () => {
  assert.equal(formatearFecha("2026-12-21"), "21/12/2026");
  // 02:00 UTC del 22 todavía es 21 en Argentina
  assert.equal(formatearFecha("2026-12-22T02:00:00Z"), "21/12/2026");
  assert.equal(formatearFecha(new Date("2026-01-05T15:00:00Z")), "05/01/2026");
});
