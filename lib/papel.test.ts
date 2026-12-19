import assert from "node:assert/strict";
import { test } from "node:test";
import { ehPapel, inicio, podeAcessar } from "./papel.ts";

test("admin acessa as duas áreas; os outros, só a própria", () => {
  assert.ok(podeAcessar("admin", "gestor") && podeAcessar("admin", "oficina"));
  assert.ok(podeAcessar("oficina", "oficina"));
  assert.ok(!podeAcessar("oficina", "gestor") && !podeAcessar("gestor", "oficina") && !podeAcessar(undefined, "gestor"));
  assert.ok(!ehPapel("editor"));
  assert.equal(inicio("admin"), "/gestor");
});
