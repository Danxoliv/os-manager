import assert from "node:assert/strict";
import { test } from "node:test";
import { planoSincronizacao } from "./sincronizar.ts";

const it = (descricao: string, feito = false): { ordem: number; codigo: string; descricao: string; feito: boolean; obs?: string } => ({ ordem: 1, codigo: "1", descricao, feito });
const o = (id: string, itens?: ReturnType<typeof it>[]) => ({ id, itens });
const e = (id: string, status = "aberta", itens?: ReturnType<typeof it>[]) => ({ id, status, itens });
const rod = (abertas: ReturnType<typeof o>[], concluidas: string[] = []) => ({ abertas, concluidas: new Set(concluidas) });

test("cria só as Andamento que ainda não estão no banco e atualiza as abertas dos dois lados", () => {
  const p = planoSincronizacao(rod([o("erp1"), o("erp2")]), [e("erp1")]);
  assert.deepEqual(p.criar, [o("erp2")]);
  assert.deepEqual(p.atualizar?.map((x) => x.id), ["erp1"]);
});

test("fecha as abertas que o ERP concluiu e conta as que sumiram do arquivo", () => {
  const existentes = [e("erp1"), e("erp2"), e("erp3", "concluida"), e("abc"), e("erp4")];
  const p = planoSincronizacao(rod([o("erp1")], ["erp2", "erp3", "erp9"]), existentes);
  assert.deepEqual(p.fechar, ["erp2"]);
  assert.equal(p.sem_info, 1);
  assert.deepEqual(p.criar, []);
});

test("OS concluída no app não é reaberta nem recriada", () => {
  const p = planoSincronizacao(rod([o("erp1")]), [e("erp1", "concluida")]);
  assert.deepEqual([p.criar, p.atualizar, p.fechar], [[], [], []]);
});

test("atualizar mantém feito o que a oficina marcou e usa a lista nova do ERP", () => {
  const p = planoSincronizacao(rod([o("erp1", [it("A"), it("B")])]), [e("erp1", "aberta", [it("A", true)])]);
  assert.deepEqual((p.atualizar[0].dados.itens as { feito: boolean }[]).map((i) => i.feito), [true, false]);
});

test("atualizar mantém a observação da oficina", () => {
  const p = planoSincronizacao(rod([o("erp1", [it("A"), it("B")])]), [e("erp1", "aberta", [{ ...it("A"), obs: "pastilha gasta" }])]);
  assert.deepEqual((p.atualizar[0].dados.itens as { obs?: string }[]).map((i) => i.obs), ["pastilha gasta", undefined]);
});

test("trava: arquivo sem Andamento nem Concluída", () => {
  assert.ok(planoSincronizacao(rod([]), [e("erp1")]).erro);
  assert.equal(planoSincronizacao(rod([], ["erp1"]), [e("erp1")]).erro, undefined);
});

test("relatório simples só cria, não atualiza as existentes", () => {
  const p = planoSincronizacao(
    { abertas: [{ id: "erp10x1", itens: [{ ordem: 1, codigo: null, descricao: "A", setor: "", horas: null, feito: false, feito_em: null }] }, { id: "erp10x2" }] as never, concluidas: new Set(), simples: true },
    [{ id: "erp10x1", status: "aberta" }],
  );
  assert.deepEqual([p.criar.map((o) => o.id), p.atualizar.length], [["erp10x2"], 0]);
});
