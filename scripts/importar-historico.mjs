// Carrega um relatório do ERP em /historico e no cadastro. Reimportar não duplica.
// Uso: node scripts/importar-historico.mjs <arquivo.csv> [--gravar] [--limite=N]
// --limite grava só as N ordens mais recentes (a cota gratuita é de 20 mil gravações por dia).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { decodificar, extrairCadastros, extrairHistorico } from "../lib/csv.ts";
import { gravarCadastros } from "../lib/gravar-cadastros.ts";

const texto = decodificar(new Uint8Array(readFileSync(process.argv[2])).buffer);
const { ordens, ignoradas } = extrairHistorico(texto);
ordens.sort((a, b) => b.aberta.localeCompare(a.aberta));
console.log(`${ordens.length} ordens, ${ignoradas} ignoradas, de ${ordens.at(-1)?.aberta} a ${ordens[0]?.aberta}`);
if (!process.argv.includes("--gravar")) process.exit(0);

nextEnv.loadEnvConfig(fileURLToPath(new URL("..", import.meta.url)), true, { info() {}, error() {} });
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
console.log("Pares novos no cadastro:", await gravarCadastros(db, extrairCadastros(texto).cadastros));

const limite = Number(process.argv.find((a) => a.startsWith("--limite="))?.split("=")[1] ?? ordens.length);
const alvo = ordens.slice(0, limite);
for (let i = 0; i < alvo.length; i += 500) {
  const lote = db.batch();
  for (const { id, ...ordem } of alvo.slice(i, i + 500)) lote.set(db.collection("historico").doc(id), ordem);
  await lote.commit();
}
console.log(`Gravadas ${alvo.length}, de ${alvo.at(-1)?.aberta} em diante. Total em /historico:`, (await db.collection("historico").count().get()).data().count);
