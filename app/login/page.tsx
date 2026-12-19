"use client";

import { onAuthStateChanged, signInWithEmailAndPassword, signOut, updatePassword } from "firebase/auth";
import { updateDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import Icone from "@/components/Icone";
import { aclRef, lerAcesso } from "@/lib/acesso";
import { auth } from "@/lib/firebase";
import { inicio } from "@/lib/papel";

export default function Login() {
  const router = useRouter();
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [trocar, setTrocar] = useState(false);

  useEffect(
    () =>
      onAuthStateChanged(auth, async (usuario) => {
        setEnviando(false);
        if (!usuario) return setTrocar(false);
        try {
          const acesso = await lerAcesso(usuario);
          if (!acesso) return;
          if (!acesso.papel) {
            await signOut(auth);
            return setErro("Esta conta não tem acesso liberado.");
          }
          if (acesso.trocarSenha) return setTrocar(true);
          router.replace(inicio(acesso.papel));
        } catch {
          setErro("Não foi possível verificar o acesso. Confira a internet.");
        }
      }),
    [router],
  );

  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    setErro("");
    setEnviando(true);
    try {
      await signInWithEmailAndPassword(auth, String(dados.get("email")), String(dados.get("senha")));
    } catch {
      setErro("Não foi possível entrar. Confira e-mail, senha e internet.");
      setEnviando(false);
    }
  }

  async function trocarSenha(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const nova = String(dados.get("nova"));
    if (nova !== dados.get("repetida")) return setErro("As senhas não são iguais.");
    setErro("");
    setEnviando(true);
    try {
      const usuario = auth.currentUser!;
      await updatePassword(usuario, nova);
      await updateDoc(aclRef(usuario), { mustChangePassword: false });
      const acesso = await lerAcesso(usuario);
      if (acesso?.papel) router.replace(inicio(acesso.papel));
    } catch {
      setErro("Não foi possível trocar a senha. Entre de novo e tente outra.");
      await signOut(auth);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-fundo p-4">
      <div className="cartao w-full max-w-sm p-6 sm:p-8">
        <div className="mb-5 flex flex-col items-center text-center">
          <span className="mb-3 rounded-full bg-lima p-3 text-tinta">
            <Icone nome="caminhao" className="size-10" />
          </span>
          <p className="text-xs font-medium tracking-widest text-suave">TRANSPORTADORA EXEMPLO</p>
          <h1 className="titulo">{trocar ? "Crie a sua senha" : "OS Manager"}</h1>
        </div>
        {trocar ? (
          <form key="trocar" onSubmit={trocarSenha} className="space-y-4">
            <label className="rotulo">
              Nova senha (mínimo de 8 caracteres)
              <input name="nova" type="password" autoComplete="new-password" minLength={8} required className="campo" />
            </label>
            <label className="rotulo">
              Repita a nova senha
              <input name="repetida" type="password" autoComplete="new-password" minLength={8} required className="campo" />
            </label>
            <button className="botao botao-primario w-full" disabled={enviando}>
              Salvar senha
            </button>
          </form>
        ) : (
          <form key="entrar" onSubmit={entrar} className="space-y-4">
            <label className="rotulo">
              E-mail
              <input name="email" type="email" autoComplete="username" required className="campo" />
            </label>
            <label className="rotulo">
              Senha
              <input name="senha" type="password" autoComplete="current-password" required className="campo" />
            </label>
            <button className="botao botao-primario w-full" disabled={enviando}>
              {enviando ? "Entrando…" : "Entrar"}
            </button>
          </form>
        )}
        <p role="alert" className="mt-4 text-center font-semibold text-red-400">{erro}</p>
      </div>
    </main>
  );
}
