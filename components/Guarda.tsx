"use client";

import { onAuthStateChanged, signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { lerAcesso } from "@/lib/acesso";
import { auth } from "@/lib/firebase";
import Cabecalho from "./Cabecalho";
import Notificacoes from "./Notificacoes";
import { inicio, podeAcessar, type Papel, type PapelConta } from "@/lib/papel";

// Conveniência de navegação. A proteção real são as regras do Firestore e a checagem nas rotas.
export default function Guarda({ papel, children }: { papel: Papel; children: ReactNode }) {
  const router = useRouter();
  const [estado, setEstado] = useState<"carregando" | "ok" | "negado" | "erro">("carregando");

  const [conta, setConta] = useState<PapelConta | null>(null);

  useEffect(() => {
    let vencimento: ReturnType<typeof setTimeout>;
    const parar = onAuthStateChanged(auth, async (usuario) => {
      clearTimeout(vencimento);
      if (!usuario) return router.replace("/login");
      try {
        const acesso = await lerAcesso(usuario);
        if (!acesso) return;
        if (acesso.trocarSenha) return router.replace("/login");
        if (!acesso.papel) return setEstado("negado");
        if (!podeAcessar(acesso.papel, papel)) return router.replace(inicio(acesso.papel));
        setConta(acesso.papel);
        // A tela da oficina fica aberta o dia todo: sai sozinha quando a sessão vence.
        vencimento = setTimeout(() => signOut(auth), acesso.expiraEm - Date.now());
        setEstado("ok");
      } catch {
        setEstado("erro");
      }
    });
    return () => {
      clearTimeout(vencimento);
      parar();
    };
  }, [papel, router]);

  if (estado === "carregando") return <p className="p-6 text-suave">Carregando…</p>;
  return (
    <>
      <Cabecalho conta={estado === "ok" ? conta : null} />
      {estado === "ok" && conta && podeAcessar(conta, "gestor") && (
        <div className="mx-auto w-full max-w-6xl px-3 pt-3 sm:px-6">
          <Notificacoes />
        </div>
      )}
      {estado === "ok" && children}
      {estado === "negado" && <p className="pagina">Esta conta não tem acesso liberado.</p>}
      {estado === "erro" && <p className="pagina">Não foi possível verificar o acesso. Confira a internet e recarregue.</p>}
    </>
  );
}
