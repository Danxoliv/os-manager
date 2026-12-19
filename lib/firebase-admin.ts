import "server-only";
import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";

// Função (e não constante) para o build não exigir a credencial.
export function adminApp() {
  if (getApps().length) return getApp();
  const json = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!json) throw new Error("FIREBASE_SERVICE_ACCOUNT não configurada");
  let chave;
  try {
    chave = JSON.parse(json);
  } catch {
    // sem repassar o erro original: ele cita trechos da chave
    throw new Error("FIREBASE_SERVICE_ACCOUNT não é um JSON válido");
  }
  return initializeApp({ credential: cert(chave) });
}
