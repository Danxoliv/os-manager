import assert from "node:assert/strict";
import { test } from "node:test";
import { lerOsErp } from "./erp-csv.ts";

const csv = `﻿Número da OS,Situação da OS,Abertura,Previsão de entrega,Encerramento da OS,Placa,Placa 2,Placa 3,Placa 4,Motorista,KM,Classificação,Box,Serviços solicitados,Observações,Código do procedimento,Procedimento,Setor do procedimento,Situação do procedimento,Encerramento do procedimento
10|1,Andamento,2026-12-15 06:09:00,2026-12-15 16:00:00,,abc-1d23,def2e34,,,FULANO  TESTE,1000,FROTA,7,Revisar,Urgente,10,TROCAR OLEO,MECANICA,ENCERRADO,
10|1,Andamento,2026-12-15 06:09:00,2026-12-15 16:00:00,,ABC1D23,DEF2E34,,,FULANO TESTE,1000,FROTA,7,Revisar,Urgente,11,CALIBRAR,BORRACHARIA,PROGRAMADO,
10|1,Andamento,2026-12-15 06:09:00,2026-12-15 16:00:00,,ABC1D23,DEF2E34,,,FULANO TESTE,1000,FROTA,7,Revisar,Urgente,12,SOLDA,SOLDA,CANCELADO,
10|1,Andamento,2026-12-15 06:09:00,2026-12-15 16:00:00,,ABC1D23,DEF2E34,,,FULANO TESTE,1000,FROTA,7,Revisar,Urgente,13,LAVAR,OUTROS,VERIFICADO,
10|2,Andamento,2026-12-15 05:57:00,,,XYZ9K99,,,,ANA,,AGREGADO,,,,,,,,
10|3,Concluída,2026-12-10 05:57:00,,2026-12-11 10:00:00,XYZ9K99,,,,ANA,5,,,,,20,X,MECANICA,ENCERRADO,
`;

test("agrupa por OS, ignora CANCELADO e separa as concluídas", () => {
  const { abertas, concluidas } = lerOsErp(csv);
  assert.deepEqual([...concluidas], ["erp10x3"]);
  assert.equal(abertas.length, 2);
  const [a, b] = abertas;
  assert.equal(a.id, "erp10x1");
  assert.equal(a.numero, 1);
  assert.equal(a.placa, "ABC1D23");
  assert.equal(a.motorista, "FULANO TESTE");
  assert.equal(a.aberta_em.toISOString(), "2026-12-15T09:09:00.000Z");
  assert.equal(a.previsao?.toISOString(), "2026-12-15T19:00:00.000Z");
  assert.equal(a.km, 1000);
  assert.deepEqual(a.carretas, ["DEF2E34"]);
  assert.deepEqual(a.classificacao, { codigo: "901", nome: "FROTA" });
  assert.equal(a.box, "7");
  assert.equal(a.observacoes, "Revisar\nUrgente");
  assert.deepEqual(a.itens!.map((i) => [i.ordem, i.codigo, i.setor, i.feito]), [[1, "10", "MECANICA", true], [2, "11", "BORRACHARIA", false], [3, "13", "OUTROS", true]]);
  assert.equal(a.problema, "TROCAR OLEO; CALIBRAR; LAVAR");
  // OS sem procedimento e sem campos opcionais
  assert.equal(b.itens, undefined);
  assert.equal(b.problema, "(sem procedimento no ERP)");
  assert.equal(b.km, null);
  assert.equal(b.previsao, null);
  assert.deepEqual(b.classificacao, { codigo: null, nome: "AGREGADOS" });
  assert.equal(b.carretas, undefined);
});

test("recusa CSV de outro relatório", () => {
  assert.throws(() => lerOsErp("a,b\n1,2\n"), /Coluna não encontrada/);
});

test("lê o relatório simples de OS em aberto", () => {
  const r = lerOsErp("OS,Placa,Motorista,Tipo da OS,Setor da OS,Garagem,Data de abertura,Serviços a fazer,Descrição da OS\n10|1,abc-1d23,FULANO,Mecânica,MANUTENÇÃO,Garagem Central,2026-12-15 05:46:00,VERIFICAR PNEUS,obs x\n10|2,XYZ9A99,ANA,Mecânica,MANUTENÇÃO,Garagem Central,2026-12-15 06:00:00,,\n");
  assert.equal(r.simples, true);
  assert.deepEqual(r.abertas.map((o) => [o.id, o.placa, o.itens?.[0]?.descricao, o.observacoes]), [["erp10x1", "ABC1D23", "VERIFICAR PNEUS", "obs x"], ["erp10x2", "XYZ9A99", undefined, undefined]]);
});
