// Sincroniza o relatório "OS andamento + encerradas" do ERP (uma linha por procedimento) com o app.
// Uso: node scripts/importar-abertas.mjs <csv> [--apagar-ordens] [--gravar]
//   sem --gravar só mostra o que faria (lê o banco, não escreve). --apagar-ordens apaga TODAS as
//   ordens_servico e contadores/os antes.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import { cert, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { lerOsErp } from "../lib/erp-csv.ts";
import { planoSincronizacao } from "../lib/sincronizar.ts";

const [arquivo, ...flags] = process.argv.slice(2);
if (!arquivo) throw new Error("Informe o CSV.");
const gravar = flags.includes("--gravar");
const apagar = flags.includes("--apagar-ordens");

const erp = lerOsErp(readFileSync(arquivo, "utf8"));

nextEnv.loadEnvConfig(fileURLToPath(new URL("..", import.meta.url)), true, { info() {}, error() {} });
const db = getFirestore(initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) }));
const colecao = db.collection("ordens_servico");

if (apagar && gravar) {
  const docs = (await colecao.get()).docs;
  for (let i = 0; i < docs.length; i += 400) {
    const b = db.batch();
    docs.slice(i, i + 400).forEach((d) => b.delete(d.ref));
    await b.commit();
  }
  await db.doc("contadores/os").delete();
  console.log(`Apagadas ${docs.length} OS e o contador.`);
}

// Abertas daqui + as que o ERP lista como Andamento (para não recriar nem reabrir OS concluída na oficina).
const docs = new Map((apagar && gravar ? [] : (await colecao.where("status", "==", "aberta").get()).docs).map((d) => [d.id, d]));
const faltam = erp.abertas.filter((o) => !docs.has(o.id)).map((o) => colecao.doc(o.id));
if (faltam.length && !(apagar && gravar)) (await db.getAll(...faltam, { fieldMask: ["status"] })).forEach((d) => d.exists && docs.set(d.id, d));
const plano = planoSincronizacao(erp, [...docs.values()].map((d) => ({ id: d.id, status: d.get("status"), itens: d.get("itens") })));
if (plano.erro) throw new Error(plano.erro);

console.log({ novas: plano.criar.length, fechadas: plano.fechar.length, atualizadas: plano.atualizar.length, sem_info: plano.sem_info });
if (!gravar) {
  console.log("Nada gravado (use --gravar).");
  process.exit(0);
}

const escritas = [
  ...plano.criar.map(({ id, ...os }) => (b) => b.create(colecao.doc(id), os)),
  // Só marca como encerrada: itens e serviço feitos pela oficina ficam como estão.
  ...plano.fechar.map((id) => (b) => b.update(colecao.doc(id), { status: "concluida", concluida_em: FieldValue.serverTimestamp(), encerrada_no_erp: true })),
  ...plano.atualizar.map(({ id, dados }) => (b) => b.update(colecao.doc(id), dados)),
];
for (let i = 0; i < escritas.length; i += 400) {
  const b = db.batch();
  escritas.slice(i, i + 400).forEach((escrever) => escrever(b));
  await b.commit();
}
console.log(`Gravado: ${escritas.length} escritas.`);
