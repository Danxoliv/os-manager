// Publica firestore.rules no projeto do .env.local. O Firebase recusa regras com erro de sintaxe.
// Uso: node scripts/publicar-regras.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import { cert, initializeApp } from "firebase-admin/app";
import { getSecurityRules } from "firebase-admin/security-rules";

nextEnv.loadEnvConfig(fileURLToPath(new URL("..", import.meta.url)), true, { info() {}, error() {} });
const chave = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
initializeApp({ credential: cert(chave) });

const fonte = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
await getSecurityRules().releaseFirestoreRulesetFromSource(fonte);
const publicado = (await getSecurityRules().getFirestoreRuleset()).source[0].content;
if (publicado !== fonte) throw new Error("O que está publicado difere do arquivo");
console.log("Regras publicadas e conferidas no projeto", chave.project_id);
