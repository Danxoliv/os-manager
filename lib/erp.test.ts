import assert from "node:assert/strict";
import { test } from "node:test";
import { textoErp } from "./erp.ts";
import type { OrdemServico } from "./types.ts";

const hora = (iso: string) => ({ toDate: () => new Date(iso) }) as OrdemServico["aberta_em"];

test("texto do ERP tem os 8 campos, no horário de Brasília", () => {
  const texto = textoErp({
    id: "x",
    numero: 12,
    placa: "ABC1D23",
    motorista: "Ana",
    problema: "Freio",
    status: "concluida",
    aberta_em: hora("2026-12-08T11:00:00Z"),
    concluida_em: hora("2026-12-08T13:30:00Z"),
    servico_realizado: "Troca de lona",
  });
  assert.equal(texto.split("\n").length, 8);
  assert.match(texto, /OS: 12\nPlaca: ABC1D23\nMotorista: Ana\nSetor: 900 MANUTENÇÃO\nProblema: Freio\nServiço realizado: Troca de lona/);
  assert.match(texto, /Abertura: 08\/12\/(20)?26,? 08:00\nConclusão: 08\/12\/(20)?26,? 10:30/);
});

test("observação do item vira o campo 'Obs. item N' logo após o item", () => {
  const texto = textoErp({
    id: "z", numero: 1, placa: "AAA1A11", motorista: "Ana", problema: "x", status: "aberta",
    aberta_em: hora("2026-12-08T11:00:00Z"), concluida_em: null, servico_realizado: null,
    itens: [{ ordem: 1, descricao: "Freio", setor: "", horas: null, feito: true, feito_em: null, obs: "lona gasta" }],
  });
  assert.match(texto, /Item 1: Freio\nObs. item 1: lona gasta\n/);
});

test("OS nova segue a ordem das abas do ERP", () => {
  const texto = textoErp({
    id: "y",
    numero: 13,
    placa: "AAA1A11",
    motorista: "Ana",
    problema: "x",
    status: "aberta",
    aberta_em: hora("2026-12-08T11:00:00Z"),
    concluida_em: null,
    servico_realizado: null,
    manutencao: "Veículo",
    entrada: hora("2026-12-08T11:00:00Z"),
    carretas: ["BBB2B22"],
    km: 1000,
    classificacao: { codigo: "901", nome: "FROTA" },
    itens: [{ ordem: 1, descricao: "Freio", setor: "MECÂNICA", horas: null, feito: false, feito_em: null }],
  });
  const nomes = texto.split("\n").map((l) => l.split(":")[0]);
  assert.deepEqual(nomes, ["OS", "Manutenção", "Data/Hora Entrada", "Placa", "Placa 2", "KM", "Motorista", "Setor", "Classificação", "Item 1", "Serviço realizado", "Abertura", "Conclusão"]);
  assert.match(texto, /Classificação: 901 FROTA\nItem 1: Freio \(MECÂNICA\)/);
});
