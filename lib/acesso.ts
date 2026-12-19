import { signOut, type User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase";
import { ehPapel } from "./papel";
import { SESSAO_MS } from "./sessao";

export const aclRef = (usuario: User) => doc(db, "acl", usuario.email!.toLowerCase());

// O papel vem de /acl/{email} e a sessão vale 12 h.
// Devolve null (e já desconecta) se a sessão venceu.
export async function lerAcesso(usuario: User) {
  const { authTime } = await usuario.getIdTokenResult();
  const expiraEm = Date.parse(authTime) + SESSAO_MS;
  if (Date.now() >= expiraEm) {
    await signOut(auth);
    return null;
  }
  // Conta fora da lista (ou sem e-mail verificado) recebe "permissão negada".
  const dados = (await getDoc(aclRef(usuario)).catch((e) => {
    if (e.code === "permission-denied") return null;
    throw e;
  }))?.data();
  const papel = ehPapel(dados?.role) ? dados.role : null;
  return { papel, trocarSenha: dados?.mustChangePassword === true, expiraEm };
}
