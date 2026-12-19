// Cria (ou atualiza) uma conta e a libera em /acl.
// Uso: node scripts/criar-usuario.mjs <email> <gestor|oficina|admin>
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const email = process.argv[2]?.trim().toLowerCase();
const papel = process.argv[3];
if (!email?.includes("@") || !["gestor", "oficina", "admin"].includes(papel)) {
  console.error("Uso: node scripts/criar-usuario.mjs <email> <gestor|oficina|admin>");
  process.exit(1);
}
nextEnv.loadEnvConfig(fileURLToPath(new URL("..", import.meta.url)), true, { info() {}, error() {} });
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });

const existente = await getAuth()
  .getUserByEmail(email)
  .catch((e) => {
    if (e.code === "auth/user-not-found") return null;
    throw e;
  });
const acl = getFirestore().doc(`acl/${email}`);

if (existente) {
  await getAuth().updateUser(existente.uid, { emailVerified: true });
  await acl.set({ role: papel }, { merge: true });
  console.log(`${email} já existia: papel agora é "${papel}", senha mantida.`);
} else {
  const senha = randomBytes(9).toString("base64url");
  await getAuth().createUser({ email, password: senha, emailVerified: true });
  await acl.set({ role: papel, mustChangePassword: true });
  console.log(`Conta criada: ${email} (${papel})`);
  console.log(`Senha temporária: ${senha}`);
  console.log("Ela será trocada no primeiro acesso.");
}
