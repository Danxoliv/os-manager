// Abre no app as OS "Andamento" de um relatório do ERP. Rodar de novo não duplica nem reabre.
// Uso: node scripts/abrir-andamento.mjs <arquivo.csv> [--gravar]
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { paraOsAberta } from "../lib/andamento.ts";
import { decodificar, extrairHistorico } from "../lib/csv.ts";

const texto = decodificar(new Uint8Array(readFileSync(process.argv[2])).buffer);
const ordens = extrairHistorico(texto).ordens.filter((o) => o.status === "Andamento").map(paraOsAberta);
const porMes = {};
for (const o of ordens) {
  const mes = o.aberta_em.toISOString().slice(0, 7);
  porMes[mes] = (porMes[mes] ?? 0) + 1;
}
console.log(`${ordens.length} em andamento, por mês:`, JSON.stringify(porMes), "| sem placa:", ordens.filter((o) => !o.placa).length);
if (!process.argv.includes("--gravar")) process.exit(0);

nextEnv.loadEnvConfig(fileURLToPath(new URL("..", import.meta.url)), true, { info() {}, error() {} });
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
let criadas = 0;
let existentes = 0;
for (const { id, ...os } of ordens) {
  try {
    // create() falha se já existe: uma OS concluída no app nunca volta a ficar aberta.
    await db.collection("ordens_servico").doc(id).create({ ...os, status: "aberta", concluida_em: null, servico_realizado: null });
    criadas++;
  } catch (e) {
    if (e.code !== 6) throw e;
    existentes++;
  }
}
console.log(`Criadas: ${criadas} | já existiam: ${existentes}`);
