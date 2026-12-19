import "server-only";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { adminApp } from "./firebase-admin";
import { podeAcessar, type Papel } from "./papel";
import { SESSAO_MS } from "./sessao";

const recusa = (erro: string, status: number) => Response.json({ erro }, { status });

// As mesmas exigências de firestore.rules, porque o Admin SDK ignora as regras.
export async function recusarSemPapel(request: Request, papel: Papel) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return recusa("Entre na sua conta.", 401);
  try {
    const dados = await getAuth(adminApp()).verifyIdToken(token, true);
    const vencida = Date.now() >= dados.auth_time * 1000 + SESSAO_MS;
    if (!dados.email || !dados.email_verified || vencida) return recusa("Sessão inválida. Entre de novo.", 401);
    const acl = await getFirestore(adminApp()).doc(`acl/${dados.email.toLowerCase()}`).get();
    if (!podeAcessar(acl.get("role"), papel)) return recusa("Sua conta não pode fazer isso.", 403);
    return null;
  } catch (e) {
    console.error("Acesso recusado:", (e as { code?: string }).code ?? (e as Error).message);
    return recusa("Sessão inválida. Entre de novo.", 401);
  }
}
