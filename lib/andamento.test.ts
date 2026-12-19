import assert from "node:assert/strict";
import { test } from "node:test";
import { paraOsAberta } from "./andamento.ts";

test("mantém o número do ERP, a hora de Brasília e aponta o veículo quando não é o cavalo", () => {
  const os = paraOsAberta({
    os: "10|10001", numero: "10001", aberta: "2026-12-08 06:28:00", status: "Andamento",
    placa: "ABC1D23", carretas: [], motorista: "Ana", tipo: "Mecânica", setor: "MANUTENÇÃO", veiculo: "DEF2E34",
  });
  assert.equal(os.id, "erp10x10001");
  assert.equal(os.numero, 10001);
  assert.equal(os.aberta_em.toISOString(), "2026-12-08T09:28:00.000Z");
  assert.equal(os.problema, "Veículo DEF2E34: Mecânica · MANUTENÇÃO (sem descrição no ERP)");
});
