"use client";

import { signOut } from "firebase/auth";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { auth } from "@/lib/firebase";
import { podeAcessar, type PapelConta } from "@/lib/papel";
import Icone from "./Icone";

const abas = [
  { href: "/gestor", nome: "Painel", area: "gestor" },
  // Nova OS escondida: por enquanto as OS vêm do ERP.
  { href: "/gestor/historico", nome: "Histórico", area: "gestor" },
  { href: "/oficina", nome: "Oficina", area: "oficina" },
] as const;

export default function Cabecalho({ conta }: { conta: PapelConta | null }) {
  const caminho = usePathname();
  const visiveis = conta ? abas.filter((a) => podeAcessar(conta, a.area)) : [];

  return (
    <header className="border-b border-borda bg-fundo">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-6 lg:flex-nowrap">
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-lima p-2 text-tinta">
            <Icone nome="caminhao" className="size-6" />
          </span>
          <p className="leading-tight">
            <span className="block text-base font-semibold tracking-tight">OS Manager</span>
            <span className="block text-[11px] font-medium tracking-widest text-suave">TRANSPORTADORA EXEMPLO</span>
          </p>
        </div>
        {visiveis.length > 0 && (
          <nav aria-label="Principal" className="order-last -mx-3 w-[calc(100%+1.5rem)] overflow-x-auto px-3 lg:order-none lg:mx-0 lg:w-auto lg:px-0">
            <div className="mx-auto flex w-max gap-1 rounded-full border border-borda bg-superficie p-1">
              {visiveis.map((a) => {
                const ativa = a.href === "/gestor" ? caminho === a.href : caminho.startsWith(a.href);
                return (
                  <Link
                    key={a.href}
                    href={a.href}
                    aria-current={ativa ? "page" : undefined}
                    className={`flex min-h-11 items-center whitespace-nowrap rounded-full px-5 text-sm font-semibold transition-colors ${ativa ? "bg-lima text-tinta" : "text-suave hover:bg-elevado hover:text-texto"}`}
                  >
                    {a.nome}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
        <button className="botao" onClick={() => signOut(auth)}>
          <Icone nome="sair" />
          Sair
        </button>
      </div>
    </header>
  );
}
