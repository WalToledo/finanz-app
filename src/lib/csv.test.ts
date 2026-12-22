import { test } from "node:test";
import assert from "node:assert/strict";
import { aCsv } from "./csv.ts";

test("aCsv escapa y protege fórmulas", () => {
  const csv = aCsv(
    [{ a: 'Dijo "hola", chau', b: null, c: "=1+1", d: "-1500.50" }],
    ["a", "b", "c", "d"],
  );
  assert.equal(csv, '\uFEFFa,b,c,d\r\n"Dijo ""hola"", chau",,\'=1+1,-1500.50\r\n');
});
