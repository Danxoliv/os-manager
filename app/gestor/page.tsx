"use client";

import { collection, limit, orderBy, query, where } from "firebase/firestore";
import { useState } from "react";
import Icone from "@/components/Icone";
import ImportCsv from "@/components/ImportCsv";
import LinhaOS, { atrasada, limpar } from "@/components/LinhaOS";
import OSCard from "@/components/OSCard";
import { db } from "@/lib/firebase";
import { useOrdens } from "@/lib/ordens";
import { resumir } from "@/lib/resumo";

// Todas as abertas, e as 100 concluídas por último (OS aberta há meses não pode sumir ao ser concluída).
// shortcut: só 100 concluídas; paginar quando fizer falta.
const consultaAbertas = query(collection(db, "ordens_servico"), where("status", "==", "aberta"));
const consultaConcluidas = query(collection(db, "ordens_servico"), orderBy("concluida_em", "desc"), limit(100));

function Indicador({ nome, valor, parte }: { nome: string; valor: string | number; parte?: number }) {
  return (
    <div className="cartao space-y-3">
      <p className="text-sm text-suave">{nome}</p>
      <p className="text-4xl font-light tabular-nums tracking-tight">{valor}</p>
      {parte !== undefined && (
        <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-elevado">
          <div className="h-full rounded-full bg-lima" style={{ width: `${Math.round(Math.min(1, parte) * 100)}%` }} />
        </div>
      )}
    </div>
  );
}

const filtros = ["Todas", "Abertas", "Atrasadas", "Concluídas"] as const;

export default function Gestor() {
  const emAberto = useOrdens(consultaAbertas);
  const feitas = useOrdens(consultaConcluidas);
  const [agora] = useState(Date.now);
  const [filtro, setFiltro] = useState<(typeof filtros)[number]>("Todas");
  const [busca, setBusca] = useState("");
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [detalheAberto, setDetalheAberto] = useState(false); // só no celular
  const erro = emAberto.erro || feitas.erro;
  const abertas = [...(emAberto.ordens ?? [])].sort((a, b) => b.aberta_em.toMillis() - a.aberta_em.toMillis());
  // A consulta por data de conclusão também traz abertas (conclusão vazia) quando há poucas concluídas.
  const concluidas = (feitas.ordens ?? []).filter((o) => o.status === "concluida");
  const ordens = emAberto.ordens && feitas.ordens ? [...abertas, ...concluidas] : null;
  const resumo = resumir(ordens ?? []);
  const atrasadas = abertas.filter((o) => atrasada(o, agora));
  const grupos = { Todas: ordens ?? [], Abertas: abertas, Atrasadas: atrasadas, Concluídas: concluidas };
  const termo = limpar(busca);
  const visiveis = grupos[filtro].filter((o) => [o.placa, String(o.numero), o.motorista].some((v) => limpar(v).includes(termo)));
  const selecionada = visiveis.find((o) => o.id === escolhida) ?? visiveis[0];

  return (
    <main className="pagina">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="titulo">Ordens de serviço</h1>
        <ImportCsv />
        {/* Nova OS escondida: por enquanto as OS vêm do ERP. */}
      </div>
      <p role="alert" className="font-semibold text-red-400 empty:hidden">{erro}</p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador nome="Abertas" valor={ordens ? resumo.abertas : "…"} parte={ordens?.length ? resumo.abertas / ordens.length : 0} />
        <Indicador nome="Atrasadas" valor={ordens ? atrasadas.length : "…"} parte={abertas.length ? atrasadas.length / abertas.length : 0} />
        <Indicador nome="Concluídas hoje" valor={ordens ? resumo.hoje : "…"} parte={resumo.hoje + resumo.abertas ? resumo.hoje / (resumo.hoje + resumo.abertas) : 0} />
        <Indicador nome="Tempo médio de conclusão" valor={ordens ? resumo.tempoMedio : "…"} />
      </div>
      {!ordens && !erro && <p className="text-suave">Carregando…</p>}
      {ordens && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div role="group" aria-label="Filtrar" className="flex max-w-full gap-1 overflow-x-auto rounded-full border border-borda bg-superficie p-1">
              {filtros.map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={filtro === f}
                  onClick={() => setFiltro(f)}
                  className={`flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors ${filtro === f ? "bg-elevado text-texto" : "text-suave hover:text-texto"}`}
                >
                  {f}
                  <span className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${filtro === f ? "bg-lima text-tinta" : "bg-elevado text-suave"}`}>{grupos[f].length}</span>
                </button>
              ))}
            </div>
            <label className="relative min-w-56 flex-1">
              <span className="sr-only">Buscar por placa, número da OS ou motorista</span>
              <Icone nome="busca" className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-suave" />
              <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Placa, número ou motorista" autoComplete="off" className="campo mt-0 rounded-full pl-11" />
            </label>
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
            <section aria-label="Lista de OS" className={`cartao p-2 sm:p-2 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto lg:overscroll-contain ${detalheAberto ? "hidden lg:block" : ""}`}>
              <p role="status" className="px-3 py-2 text-sm text-suave">{visiveis.length === 0 ? "Nada encontrado." : `${visiveis.length} ordens`}</p>
              <ul className="space-y-1">
                {visiveis.map((os) => (
                  <li key={os.id}>
                    <LinhaOS
                      os={os}
                      agora={agora}
                      selecionada={os.id === selecionada?.id}
                      onClick={() => {
                        setEscolhida(os.id);
                        setDetalheAberto(true);
                      }}
                    />
                  </li>
                ))}
              </ul>
            </section>
            {selecionada && (
              <section aria-label="Detalhe da OS" className={`space-y-3 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto lg:overscroll-contain ${detalheAberto ? "" : "hidden lg:block"}`}>
                <button type="button" className="botao lg:hidden" onClick={() => setDetalheAberto(false)}>
                  ← Voltar
                </button>
                {atrasada(selecionada, agora) && <p className="rounded-2xl bg-red-500/15 px-4 py-3 text-sm font-semibold text-red-300">Atrasada: passou da previsão de entrega.</p>}
                <OSCard key={selecionada.id} os={selecionada} copiavel />
              </section>
            )}
          </div>
        </>
      )}
    </main>
  );
}
