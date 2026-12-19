import assert from "node:assert/strict";
import { test } from "node:test";
import { decodificar, extrairCadastros, extrairHistorico } from "./csv.ts";

const COLUNAS =
  "OS;Data de abertura;Status da OS;Placa do cavalo;Carreta 1;Carreta 2;Dolly;Motorista;CPF do motorista";

test("extrai pares únicos, normaliza e descarta o CPF", () => {
  const csv = [
    COLUNAS,
    "1;01/12/2026;Aberta;abc-1d23;;;;Fulano  de Tal;111.111.111-11",
    "2;02/12/2026;Aberta;ABC1D23;;;;FULANO DE TAL;111.111.111-11",
    "3;03/12/2026;Aberta;ABC1D23;;;;Beltrana Exemplo;222.222.222-22",
    "4;04/12/2026;Aberta;;;;;Sem Placa;333.333.333-33",
    ";;;;;;;;",
  ].join("\r\n");
  const { cadastros, ignoradas } = extrairCadastros(csv);
  assert.deepEqual(
    cadastros.map(({ placa, motorista }) => [placa, motorista]),
    [["ABC1D23", "Fulano de Tal"], ["ABC1D23", "Beltrana Exemplo"]],
  );
  assert.equal(ignoradas, 1);
  assert.doesNotMatch(JSON.stringify(cadastros), /111|222|cpf/i);
});

test("aceita separador vírgula", () => {
  const { cadastros } = extrairCadastros("Placa do cavalo,Motorista\nXYZ9A88,Ana\n");
  assert.equal(cadastros.length, 1);
});

test("coluna obrigatória ausente é erro", () => {
  assert.throws(() => extrairCadastros("Placa;Nome\nABC1D23;Ana\n"), /placa do cavalo, motorista/);
});

test("lê acentos em UTF-8 e em windows-1252", () => {
  assert.equal(decodificar(new TextEncoder().encode("João").buffer), "João");
  assert.equal(decodificar(new Uint8Array([0x4a, 0x6f, 0xe3, 0x6f]).buffer), "João");
});

test("histórico mantém o número da OS e descarta o CPF", () => {
  const csv = [
    COLUNAS,
    "12|3456;2025-01-02;Concluída;abc-1d23;DEF-2E34;;;Ciclana  Exemplo;111.111.111-11",
    "12|3457;data ruim;Concluída;ABC1D23;;;;Ana;111.111.111-11",
  ].join("\n");
  const { ordens, ignoradas } = extrairHistorico(csv);
  assert.deepEqual(ordens, [
    { id: "12%7C3456", os: "12|3456", numero: "3456", aberta: "2025-01-02", status: "Concluída", placa: "ABC1D23", carretas: ["DEF2E34"], motorista: "Ciclana Exemplo" },
  ]);
  assert.equal(ignoradas, 1);
});

test("lê o relatório novo do ERP, com serviço e sem CPF", () => {
  const csv = [
    "OS,Data de abertura,Data de liberação,Status,Tipo da OS,Execução,Placa cavalo,Placa carreta 1,Motorista,CPF",
    "10|30000,2026-07-01 08:30:00,2026-07-01 11:00:00,Concluída,Mecânica,Troca de lona CPF 222.222.222-22,ABC1D23,DEF2E34,Ana,111.111.111-11",
  ].join("\n");
  const [ordem] = extrairHistorico(csv).ordens;
  assert.equal(ordem.placa, "ABC1D23");
  assert.equal(ordem.status, "Concluída");
  assert.equal(ordem.liberada, "2026-07-01 11:00:00");
  assert.equal(ordem.execucao, "Troca de lona CPF [CPF]");
  assert.deepEqual(ordem.carretas, ["DEF2E34"]);
  assert.doesNotMatch(JSON.stringify(ordem), /111\.111|222\.222/);
  assert.equal(extrairCadastros(csv).cadastros.length, 1);
});
