import assert from "node:assert/strict";
import { test } from "node:test";
import { duracao, resumir } from "./resumo.ts";

const t = (iso: string) => ({ toDate: () => new Date(iso) });

test("conta abertas, concluídas hoje (Brasília) e o tempo médio", () => {
  const ordens = [
    { status: "aberta", aberta_em: t("2026-12-08T10:00:00Z"), concluida_em: null },
    { status: "concluida", aberta_em: t("2026-12-08T10:00:00Z"), concluida_em: t("2026-12-08T11:00:00Z") },
    // 02:00Z ainda é dia 7 em Brasília
    { status: "concluida", aberta_em: t("2026-12-08T00:00:00Z"), concluida_em: t("2026-12-08T02:00:00Z") },
  ];
  assert.deepEqual(resumir(ordens, new Date("2026-12-08T15:00:00Z")), { abertas: 1, hoje: 1, tempoMedio: "1 h 30 min" });
  assert.equal(resumir([]).tempoMedio, "—");
  assert.equal(duracao(50 * 3600000), "2 d 2 h");
});
