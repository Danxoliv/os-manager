import assert from "node:assert/strict";
import { test } from "node:test";
import { acharNome } from "./motorista.ts";

test("acha o motorista sem ligar para maiúsculas, acentos e espaços", () => {
  const lista = ["MARCOS EXEMPLO", "Fulano de Tal"];
  assert.equal(acharNome(lista, " marcos  exemplo "), "MARCOS EXEMPLO");
  assert.equal(acharNome(lista, "fulano de tal"), "Fulano de Tal");
  assert.equal(acharNome(lista, "marcos"), undefined);
});
